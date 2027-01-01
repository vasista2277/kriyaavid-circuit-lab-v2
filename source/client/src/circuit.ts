// KRIYAAVID Circuit Lab — circuit model, netlist solver, examples and
// the local AI Co-Pilot generator. All original code.

export type CompType =
  | "arduino_uno"
  | "breadboard"
  | "led"
  | "resistor"
  | "pushbutton"
  | "potentiometer"
  | "ultrasonic_hcsr04"
  | "oled_ssd1306"
  | "buzzer"
  | "servo"
  | "battery"
  | "esp32"
  | "rgb_led"
  | "capacitor"
  | "switch"
  | "speaker"
  | "dc_motor"
  | "motor_driver"
  | "relay"
  | "pir_sensor"
  | "ir_sensor"
  | "ldr"
  | "temp_humidity"
  | "soil_moisture"
  | "water_level"
  | "rain_sensor"
  | "flame_smoke"
  | "sound_sensor"
  | "touch_sensor"
  | "joystick"
  | "keypad"
  | "lcd"
  | "seven_segment"
  | "solar_panel"
  | "water_pump"
  | "fan"
  | "gps_module"
  | "lora_module"
  | "bluetooth_module"
  | "gsm_module"
  | "smartphone"
  | "imu"
  | "lidar"
  | "current_sensor"
  // +50 realistic school-STEM components (polish pass). Suggested parts
  // that already existed above (PIR, soil, rain, DC motor, relay, pump,
  // fan, LCD, 7-segment, speaker, slide switch, capacitor, solar, GPS,
  // LoRa, GSM, joystick, keypad…) were substituted with distinct parts
  // below so the palette genuinely grows by 50 (44 → 94).
  | "dht11"
  | "lm35"
  | "ntc_thermistor"
  | "mq2_gas"
  | "vibration_sensor_sw420"
  | "tilt_switch"
  | "reed_switch"
  | "hall_sensor"
  | "rotary_encoder"
  | "keypad_4x4"
  | "rfid_rc522"
  | "rtc_ds3231"
  | "mpu6050"
  | "bmp280"
  | "tcs3200"
  | "pulse_sensor"
  | "stepper_motor"
  | "solenoid"
  | "neopixel_strip"
  | "vibration_motor"
  | "toggle_switch"
  | "dip_switch"
  | "ttp223_touch"
  | "ir_receiver"
  | "ir_transmitter_ky005"
  | "hc05_bluetooth"
  | "esp8266_wifi"
  | "diode_1n4007"
  | "transistor_2n2222"
  | "mosfet_irf540n"
  | "ds18b20"
  | "mq135_air"
  | "dust_sensor"
  | "load_cell_hx711"
  | "flex_sensor"
  | "force_sensor_fsr"
  | "uv_sensor"
  | "co2_sensor"
  | "fingerprint_sensor"
  | "camera_module"
  | "sd_card_module"
  | "shift_register_74hc595"
  | "timer_ne555"
  | "opamp_lm358"
  | "voltage_regulator_7805"
  | "led_bar_graph"
  | "led_matrix_8x8"
  | "tft_display"
  | "peltier_module"
  | "electromagnet"
  | "tcrt5000_line"
  // +6 more to reach exactly 100 unique types (94 → 100)
  | "water_flow_yfs201"
  | "motor_driver_l298n"
  | "max30102_spo2"
  | "apds9960_gesture"
  | "ina219_current"
  | "tsl2561_lux"
  // +100 more realistic parts (200 total, serial-truth pass)
  | "arduino_nano"
  | "arduino_mega"
  | "arduino_micro"
  | "attiny85_board"
  | "raspberry_pi_pico"
  | "raspberry_pi_4"
  | "raspberry_pi_5"
  | "stm32_bluepill"
  | "teensy_board"
  | "esp32_s3_board"
  | "sht31_temp_humidity"
  | "bme280_env"
  | "vl53l0x_tof"
  | "tcs34725_color"
  | "sgp30_air"
  | "veml7700_lux"
  | "as7341_spectral"
  | "tmp36_temp"
  | "thermocouple_max6675"
  | "ads1115_adc"
  | "mcp3008_adc"
  | "ultrasonic_us100"
  | "ultrasonic_jsnsr04t"
  | "pir_hcsr505"
  | "microwave_rcwl0516"
  | "sound_ky038"
  | "knock_sensor"
  | "ecg_ad8232"
  | "gsr_sensor"
  | "alcohol_mq3"
  | "methane_mq4"
  | "pm25_pms5003"
  | "wind_speed_sensor"
  | "compass_hmc5883l"
  | "accel_adxl345"
  | "capacitive_soil_v2"
  | "photodiode_sensor"
  | "break_beam_sensor"
  | "traffic_light_module"
  | "led_ring_12"
  | "led_ring_16"
  | "led_strip_sk6812"
  | "oled_sh1106"
  | "lcd_20x4"
  | "epaper_29"
  | "tft_st7735"
  | "seven_seg_4digit"
  | "dot_matrix_4x"
  | "dc_gear_motor"
  | "stepper_nema17"
  | "servo_mg996r"
  | "servo_fs90r"
  | "brushless_motor"
  | "esc_30a"
  | "water_pump_12v"
  | "air_pump"
  | "peristaltic_pump"
  | "relay_2channel"
  | "relay_4channel"
  | "mosfet_module_irf520"
  | "motor_driver_tb6612"
  | "motor_driver_a4988"
  | "arcade_button"
  | "limit_switch"
  | "microswitch"
  | "float_switch"
  | "magnetic_door_sensor"
  | "slide_potentiometer"
  | "trimmer_potentiometer"
  | "rotary_switch"
  | "membrane_keypad_4x3"
  | "capacitive_button"
  | "capacitor_ceramic_104"
  | "capacitor_electrolytic_100uf"
  | "inductor_10uh"
  | "fuse_glass"
  | "diode_1n4148"
  | "diode_zener_5v1"
  | "transistor_bc547"
  | "transistor_tip120"
  | "mosfet_2n7000"
  | "optocoupler_pc817"
  | "regulator_ams1117_33"
  | "buck_lm2596"
  | "boost_mt3608"
  | "tp4056_charger"
  | "lipo_battery_37v"
  | "aa_battery_pack"
  | "nine_volt_battery"
  | "usb_c_power_module"
  | "ic_74hc165"
  | "ic_74hc08_and"
  | "ic_74hc04_not"
  | "ic_cd4017_counter"
  | "eeprom_at24c32"
  | "wifi_esp01"
  | "bluetooth_hm10"
  | "nrf24l01_radio"
  | "can_mcp2515"
  | "rs485_max485"
  | "dac_mcp4725"
  | "gps_neo6m"
  // +4 net-new useful parts (206 total with Pi 4/5)
  | "mlx90614_ir_thermometer"
  | "pca9685_servo_driver"
  | "laser_module_ky008"
  | "dfplayer_mini_mp3";

export interface Comp {
  id: string;
  type: CompType;
  x: number;
  z: number;
  props: {
    color?: string;
    resistance?: number;
    label?: string;
    value?: number; // potentiometer 0..1023
    distance?: number; // ultrasonic cm
    rotation?: number; // degrees, multiple of 90
    angle?: number; // servo 0..180
    value2?: number; // second virtual channel (joystick Y, humidity...)
    unit?: string; // virtual sensor display unit
    vmin?: number; // virtual sensor mapped minimum
    vmax?: number; // virtual sensor mapped maximum
    variant?: string; // chosen real-world variant (value/colour/voltage/interface/count)
  };
}

export interface WireEnd {
  comp: string;
  pin: string;
}

export interface Wire {
  id: string;
  from: WireEnd;
  to: WireEnd;
  color: string;
}

export interface Project {
  name: string;
  components: Comp[];
  wires: Wire[];
  code: string;
  explanation: string[];
}

export type CompKind = "board" | "passive" | "input" | "sensor" | "actuator" | "display" | "power" | "module";
export const COMP_META: Record<CompType, { name: string; spec: string; w: number; d: number; cat: string; kind: CompKind; glyph: string }> = {
  arduino_uno: { name: "Arduino Uno R3 Board", spec: "Arduino Uno R3 order · SCL/SDA/AREF/GND/D13–D0 top · NC/IOREF/RESET/3.3V/5V/GND/GND/VIN/A0–A5 bottom · 5V logic", w: 4.9, d: 3.0, cat: "Boards", kind: "board", glyph: "▦" },
  breadboard: { name: "Breadboard", spec: "Full/half/mini breadboard · perfboard 5×7cm has isolated pads", w: 5.6, d: 2.2, cat: "Boards", kind: "passive", glyph: "▤" },
  led: { name: "LED · 5 mm", spec: "Colour = lens colour · anode (+) long leg, cathode (−) flat side · needs 220Ω resistor", w: 0.85, d: 0.95, cat: "Outputs", kind: "actuator", glyph: "●" },
  resistor: { name: "Resistor", spec: "Choose value · colour bands show the value", w: 1.35, d: 0.5, cat: "Basics", kind: "passive", glyph: "⌁" },
  pushbutton: { name: "Pushbutton", spec: "Momentary · tap to press, tap again to release", w: 0.95, d: 0.95, cat: "Inputs", kind: "input", glyph: "◉" },
  potentiometer: { name: "Potentiometer 10kΩ", spec: "Real pot: end A · WIPER · end B (no VCC/GND silk) · A=5V, B=GND, WIPER=analog 0-1023", w: 1.05, d: 1.05, cat: "Inputs", kind: "sensor", glyph: "◐" },
  ultrasonic_hcsr04: { name: "Ultrasonic HC-SR04", spec: "Distance 2–200 cm · starts at 100 cm · VCC/TRIG/ECHO/GND", w: 1.75, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "◎" },
  oled_ssd1306: { name: "OLED SSD1306", spec: "128×64 · I2C · pins GND · VCC · SCL · SDA (power-swapped batches exist — read silkscreen)", w: 1.65, d: 1.15, cat: "Displays", kind: "display", glyph: "▭" },
  buzzer: { name: "Buzzer", spec: "Piezo · tone() / digital", w: 0.95, d: 0.95, cat: "Outputs", kind: "actuator", glyph: "♪" },
  servo: { name: "Servo SG90", spec: "0–180° · SIG/VCC/GND · starts centred at 90°", w: 1.3, d: 1.0, cat: "Motors & Motion", kind: "actuator", glyph: "↻" },
  battery: { name: "Battery Pack", spec: "5V supply · + / −", w: 1.45, d: 0.9, cat: "Power", kind: "power", glyph: "▬" },
  esp32: { name: "ESP32 Board (virtual)", spec: "ESP32 DevKit V1 30-pin (DOIT) order · EN · GPIO36/39/34/35 input-only · VIN · 3V3 · GND×2 · 3.3V logic · ADC 12-bit · Wi-Fi model, no real network", w: 4.3, d: 2.3, cat: "Boards", kind: "board", glyph: "▦" },
  rgb_led: { name: "RGB LED · 5 mm", spec: "Common cathode or common anode · pins R · common leg · G · B · one 220Ω resistor per channel · not addressable", w: 1.0, d: 1.0, cat: "Outputs", kind: "actuator", glyph: "◍" },
  capacitor: { name: "Capacitor", spec: "Charge storage · A/B legs", w: 0.9, d: 0.95, cat: "Basics", kind: "passive", glyph: "⊣⊢" },
  switch: { name: "Slide Switch", spec: "On/off · tap to toggle", w: 1.1, d: 0.7, cat: "Inputs", kind: "input", glyph: "⇄" },
  speaker: { name: "Speaker", spec: "tone() sound output", w: 1.0, d: 1.0, cat: "Outputs", kind: "actuator", glyph: "♫" },
  dc_motor: { name: "DC Motor + Wheel", spec: "PWM speed · chassis wheel", w: 1.35, d: 1.0, cat: "Motors & Motion", kind: "actuator", glyph: "⚙" },
  motor_driver: { name: "Motor Driver (dual H-bridge)", spec: "Dual H-bridge module model (L298N family, ENA/ENB jumpered on) · IN1-IN4 logic · OUT1-OUT4 motors · VCC/GND supply — exact board silk varies", w: 1.5, d: 1.05, cat: "Motors & Motion", kind: "actuator", glyph: "▦" },
  relay: { name: "Relay Module", spec: "SIG/VCC/GND logic · COM–NC closed while OFF · COM–NO closes when ON · JD-VCC jumper / active-LOW-HIGH board variants not modelled", w: 1.25, d: 0.95, cat: "Outputs", kind: "actuator", glyph: "⎓" },
  pir_sensor: { name: "PIR Motion HC-SR501", spec: "HC-SR501 · VCC/OUT/GND · 4.5-20V supply (not 3.3V) · OUT HIGH on motion, warm-up first · clone VCC/GND order varies, read silk", w: 1.15, d: 1.05, cat: "Sensors", kind: "sensor", glyph: "≋" },
  ir_sensor: { name: "IR Obstacle FC-51", spec: "FC-51/HW-201 · VCC/GND/OUT · OUT LOW = obstacle, HIGH = clear · range pot on board", w: 1.15, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "◑" },
  ldr: { name: "LDR Light Module", spec: "LDR comparator module · VCC/GND/DO/AO · AO rises with light (bare LDR is just 2 legs, no VCC/GND)", w: 1.0, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "☀" },
  temp_humidity: { name: "Temp+Humidity DHT22", spec: "DHT22/AM2302 module · VCC/DATA/GND · digital DATA protocol · starts 25°C · 50% RH", w: 1.25, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  soil_moisture: { name: "Soil Moisture FC-28", spec: "FC-28/YL-69 kit · VCC/GND/DO/AO · AO high dry, falls wet · probe is passive, corrodes over time", w: 1.1, d: 1.15, cat: "Sensors", kind: "sensor", glyph: "♧" },
  water_level: { name: "Water Level HW-038", spec: "HW-038 · S/+/− · analog S rises with immersed depth · resistive traces corrode, not for drinking water", w: 1.1, d: 1.1, cat: "Sensors", kind: "sensor", glyph: "≋" },
  rain_sensor: { name: "Rain Sensor FC-37", spec: "FC-37/YL-83 kit · VCC/GND/DO/AO · AO high dry, falls wet · silk order varies by maker", w: 1.15, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "☂" },
  flame_smoke: { name: "Flame Sensor KY-026", spec: "KY-026 · AO/GND/+/DO (silk AO G + DO) · AO near VCC in dark, falls with flame IR · smoke/gas is MQ-2's job", w: 1.25, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "△" },
  sound_sensor: { name: "Microphone MAX9814", spec: "MAX9814 breakout · VCC/GND/GAIN/OUT/AR · OUT is biased analog audio · GAIN/AR float = defined defaults", w: 1.6, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "🎙" },
  touch_sensor: { name: "Touch MPR121", spec: "MPR121 capacitive breakout · VIN/GND/SCL/SDA/IRQ/ADDR · I2C 0x5A · header order is silk-dependent, verify labels", w: 1.7, d: 0.95, cat: "Inputs", kind: "sensor", glyph: "☝" },
  joystick: { name: "Joystick", spec: "X/Y analog + button", w: 1.15, d: 1.15, cat: "Inputs", kind: "sensor", glyph: "✜" },
  keypad: { name: "Keypad TTP229 16-Key", spec: "TTP229 capacitive keypad · VCC/GND/SCL/SDO · 2-wire serial, NOT I2C · slider picks the key in simulation", w: 1.4, d: 1.25, cat: "Inputs", kind: "sensor", glyph: "⌗" },
  lcd: { name: "LCD Display", spec: "16×2 LCD with I2C backpack GND/VCC/SDA/SCL model · parallel 16-pin header form named in Checks, not modelled", w: 1.9, d: 1.0, cat: "Displays", kind: "display", glyph: "▭" },
  seven_segment: { name: "7-Segment Digit (bare)", spec: "Bare digit DIP-10 · e/d/COM/c/dp/b/a/COM/f/g pin order 1-10 · each segment via 220Ω · COM to GND (cathode) or 5V (anode)", w: 1.7, d: 1.25, cat: "Displays", kind: "display", glyph: "8" },
  solar_panel: { name: "Solar Panel", spec: "Sunlight slider → voltage", w: 1.6, d: 1.1, cat: "Power", kind: "power", glyph: "☀" },
  water_pump: { name: "Water Pump + Reservoir", spec: "Low-voltage pump model", w: 1.35, d: 1.1, cat: "Motors & Motion", kind: "actuator", glyph: "💧" },
  fan: { name: "Fan", spec: "DC fan · PWM speed", w: 1.15, d: 1.15, cat: "Motors & Motion", kind: "actuator", glyph: "✿" },
  gps_module: { name: "GPS NEO-M8N (virtual)", spec: "NEO-M8N breakout · VCC/GND/TX/RX/PPS (orders vary, silk governs) · PPS 1Hz after fix · no fix = UNKNOWN, never fake location", w: 1.6, d: 0.95, cat: "Wireless (virtual)", kind: "module", glyph: "⌖" },
  lora_module: { name: "LoRa E32 UART (virtual)", spec: "EBYTE E32 LoRa · M0/M1/RXD/TXD/AUX/VCC/GND · UART transparent mode M0=M1=LOW · never transmit without antenna · no real network", w: 1.9, d: 0.95, cat: "Wireless (virtual)", kind: "module", glyph: "📡" },
  bluetooth_module: { name: "Bluetooth HC-06 (virtual)", spec: "HC-06 slave breakout · GND/VCC/RXD/TXD silk (carrier order varies) · Classic SPP, no STATE/EN · 3.3V logic, divide 5V TX into RXD", w: 1.5, d: 0.95, cat: "Wireless (virtual)", kind: "module", glyph: "ᛒ" },
  gsm_module: { name: "GSM SIM800L (virtual)", spec: "SIM800L breakout · NET/VCC/RST/RXD/TXD/GND · VCC 3.4-4.4V battery class 2A bursts, NEVER Arduino 5V/3.3V pin · SMS model, nothing sent", w: 1.8, d: 0.95, cat: "Wireless (virtual)", kind: "module", glyph: "✉" },
  smartphone: { name: "Smartphone App (virtual)", spec: "Virtual app panel · command slider · no real phone connector/pairing exists to model", w: 1.05, d: 1.7, cat: "Wireless (virtual)", kind: "module", glyph: "▯" },
  imu: { name: "IMU BNO055 9-DOF", spec: "BNO055 breakout · VIN/3VO/GND/SCL/SDA/RST/INT/ADR/PS0/PS1 · I2C 0x28 · 3VO is regulator OUT, never feed it", w: 2.3, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "🧭" },
  lidar: { name: "LiDAR TFmini-S", spec: "Benewake TFmini-S · GND/+5V/RXD/TXD · UART 115200, 3.3V logic · TFmini/S/Plus cable orders differ, wire by colour+variant", w: 1.5, d: 1.1, cat: "Sensors", kind: "sensor", glyph: "◎" },
  current_sensor: { name: "Current ACS712", spec: "ACS712 module · VCC/OUT/GND header + IP+/IP− screw terminals in series with load · 5V only, OUT=2.5V at 0A", w: 1.7, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "⚡" },
  // --- +50 realistic components ---
  dht11: { name: "DHT11 Temp + Humidity", spec: "DHT11 blue vented block · 0–50°C · DATA pin · starts 25°C · 50% RH (DHT22 is the white one)", w: 1.05, d: 1.15, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  lm35: { name: "Temperature LM35", spec: "LM35 TO-92 · VS/VOUT/GND · 10mV/°C analog", w: 0.95, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  ntc_thermistor: { name: "NTC Thermistor 10k", spec: "10kΩ NTC bead · A/B legs · °C slider", w: 0.95, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "●" },
  mq2_gas: { name: "MQ-2 Gas Sensor (sim)", spec: "MQ-2 smoke/LPG model · AO/DO · simulation only", w: 1.15, d: 1.05, cat: "Sensors", kind: "sensor", glyph: "≋" },
  vibration_sensor_sw420: { name: "Vibration SW-420", spec: "SW-420 module · VCC/GND/DO · DO pulses on shake, sensitivity pot on board", w: 1.1, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "〰" },
  tilt_switch: { name: "Tilt Switch", spec: "Ball tilt switch · A/B · toggle below bench", w: 1.2, d: 0.8, cat: "Inputs", kind: "input", glyph: "◐" },
  reed_switch: { name: "Reed Switch", spec: "Magnet reed switch · A/B · toggle below bench", w: 1.3, d: 0.8, cat: "Inputs", kind: "input", glyph: "🧲" },
  hall_sensor: { name: "Hall Sensor A3144", spec: "A3144 TO-92 · VCC/GND/OUT (GND middle) · OUT open-collector LOW near south pole · needs 4.5V+ supply", w: 0.95, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🧲" },
  rotary_encoder: { name: "Rotary Encoder KY-040", spec: "KY-040 · CLK/DT/SW · position slider", w: 1.15, d: 1.15, cat: "Inputs", kind: "sensor", glyph: "◉" },
  keypad_4x4: { name: "Keypad 4×4 Matrix", spec: "Passive matrix, no power pin · rows R1–R4 · cols C1–C4 · scan rows, read cols", w: 1.5, d: 1.5, cat: "Inputs", kind: "sensor", glyph: "⌗" },
  rfid_rc522: { name: "RFID RC522 (sim)", spec: "RC522 RFID · SPI, SDA pin is chip-select (CS) · 3.3V only · model, no real cards", w: 1.7, d: 1.15, cat: "ICs & Modules", kind: "module", glyph: "📶" },
  rtc_ds3231: { name: "RTC DS3231 Clock", spec: "DS3231 real-time clock · I2C SDA/SCL · hour slider", w: 1.25, d: 1.0, cat: "ICs & Modules", kind: "module", glyph: "🕐" },
  mpu6050: { name: "MPU6050 Gyro + Accel", spec: "MPU6050 · I2C · tilt slider −90°…90°", w: 1.25, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "🧭" },
  bmp280: { name: "BMP280 Pressure Sensor", spec: "BMP280 · air pressure hPa · I2C", w: 1.15, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "◍" },
  tcs3200: { name: "TCS3200 Colour Sensor", spec: "TCS3200 · hue slider · OUT", w: 1.25, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🎨" },
  pulse_sensor: { name: "Pulse Heart Sensor", spec: "Heart-rate BPM slider · SIG", w: 1.1, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "♥" },
  stepper_motor: { name: "Stepper Motor 28BYJ-48", spec: "28BYJ-48 + ULN2003 driver model · IN1 blue · IN2 pink · IN3 yellow · IN4 orange · VCC red common", w: 1.5, d: 1.25, cat: "Motors & Motion", kind: "actuator", glyph: "⚙" },
  solenoid: { name: "Solenoid Lock / Valve", spec: "5V solenoid model · plunger pulls in when powered", w: 1.35, d: 0.95, cat: "Outputs", kind: "actuator", glyph: "⎓" },
  neopixel_strip: { name: "LED Stick · 8 RGB Pixels", spec: "WS2812 · 51×10 mm · 5V · GND · DIN → DOUT (data one way)", w: 1.95, d: 0.8, cat: "Outputs", kind: "actuator", glyph: "✦" },
  vibration_motor: { name: "Vibration Motor", spec: "Coin vibration motor · PWM strength", w: 1.05, d: 0.95, cat: "Outputs", kind: "actuator", glyph: "〰" },
  toggle_switch: { name: "Toggle Switch SPDT", spec: "SPDT · COM/NO/NC · toggle below bench", w: 1.1, d: 1.0, cat: "Inputs", kind: "input", glyph: "⇄" },
  dip_switch: { name: "DIP Switch 8-Way", spec: "8-way DIP-16 · legs 1-8 pair with 16-9 across the package · slider sets first-4 mask", w: 2.4, d: 0.95, cat: "Inputs", kind: "input", glyph: "▤" },
  ttp223_touch: { name: "TTP223 Touch Pad", spec: "TTP223 capacitive touch · IO · touch slider", w: 1.1, d: 1.0, cat: "Inputs", kind: "sensor", glyph: "☝" },
  ir_receiver: { name: "IR Receiver TSOP1838", spec: "TSOP1838 · remote-code slider · OUT", w: 1.0, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◉" },
  ir_transmitter_ky005: { name: "IR Transmitter KY-005", spec: "KY-005 infrared transmitter · pins GND · VCC · S (signal)", w: 1.0, d: 1.0, cat: "Communication", kind: "actuator", glyph: "◉" },
  hc05_bluetooth: { name: "Bluetooth HC-05 (sim)", spec: "HC-05 Classic Bluetooth 6-pin · EN/VCC/GND/TXD/RXD/STATE · model, no real pairing", w: 1.4, d: 1.0, cat: "Wireless (virtual)", kind: "module", glyph: "ᛒ" },
  esp8266_wifi: { name: "ESP8266 Wi-Fi (virtual)", spec: "ESP8266 NodeMCU V1.0/V2 (Amica) 30-pin order · D0–D8 · A0 · 3V3 · 3.3V logic · no real network", w: 3.4, d: 2.2, cat: "Boards", kind: "module", glyph: "▦" },
  diode_1n4007: { name: "Diode 1N4007", spec: "1N4007 · one-way anode→cathode · band = cathode", w: 1.35, d: 0.55, cat: "Basics", kind: "passive", glyph: "▷|" },
  transistor_2n2222: { name: "Transistor 2N2222 NPN", spec: "PN2222A · E/B/C order (not BC547 C/B/E) · base HIGH switches C–E on", w: 1.0, d: 1.05, cat: "Basics", kind: "passive", glyph: "⊣" },
  mosfet_irf540n: { name: "MOSFET IRF540N", spec: "IRF540N · G/D/S · gate HIGH switches D–S on", w: 1.1, d: 1.15, cat: "Basics", kind: "passive", glyph: "⊢" },
  ds18b20: { name: "DS18B20 Temp Probe", spec: "DS18B20 waterproof probe cable GND/DATA/VCC · °C slider · bare TO-92 / module-header orders not separate forms", w: 1.4, d: 0.9, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  mq135_air: { name: "MQ-135 Air Quality (sim)", spec: "MQ-135 · AQI model · AO/DO · simulation only", w: 1.15, d: 1.05, cat: "Sensors", kind: "sensor", glyph: "≋" },
  dust_sensor: { name: "Dust GP2Y1010AU0F", spec: "Sharp GP2Y1010 · V-LED/LED-GND/LED/S-GND/Vo/VCC · pulsed IR LED needs 150Ω+220µF network · Vo analog", w: 1.9, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "∴" },
  load_cell_hx711: { name: "Load Cell + HX711", spec: "HX711 amplifier · weight grams slider · DT/SCK", w: 1.75, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "⚖" },
  flex_sensor: { name: "Flex Bend Sensor", spec: "Bend-angle slider · A/B legs", w: 1.55, d: 0.8, cat: "Sensors", kind: "sensor", glyph: "⌒" },
  force_sensor_fsr: { name: "FSR Force Sensor", spec: "Force-sensitive resistor · A/B · newtons slider", w: 1.1, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◎" },
  uv_sensor: { name: "UV GUVA-S12SD", spec: "GUVA-S12SD module · SIG/GND/VCC · analog SIG rises with UV · clone order varies, match silk", w: 1.1, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "☀" },
  co2_sensor: { name: "CO2 MH-Z19B (sim)", spec: "MH-Z19B · NC/TX/RX/VIN/GND/NC/Vo connector · VIN 4.5-5.5V, UART 9600 3.3V TTL · warm-up before trusting ppm", w: 1.9, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◍" },
  fingerprint_sensor: { name: "Fingerprint R307 (sim)", spec: "R307 module · VCC/GND/TXD/RXD/TOUCH/3V3 cable · UART 57600 crossed · finger-ID model, nothing scanned/stored", w: 1.8, d: 1.1, cat: "ICs & Modules", kind: "module", glyph: "◎" },
  camera_module: { name: "Camera OV7670 (sim)", spec: "OV7670 18-pin · 3V3/GND/SIOC/SIOD/VSYNC/HREF/PCLK/XCLK/D7-D0/RESET/PWDN · 3.3V only, SCCB control + parallel DVP data, host supplies XCLK · object-count model, no real images", w: 3.5, d: 1.1, cat: "ICs & Modules", kind: "module", glyph: "◉" },
  sd_card_module: { name: "microSD Module (sim)", spec: "Storage model · no real files written", w: 1.3, d: 1.0, cat: "ICs & Modules", kind: "module", glyph: "▭" },
  shift_register_74hc595: { name: "74HC595 Shift Register", spec: "74HC595 DIP-16 · Q0–Q7 outputs · DS(DATA)/SHCP(CLOCK)/STCP(LATCH) · OE#/MR# active-low · output byte slider", w: 1.55, d: 1.0, cat: "ICs & Modules", kind: "module", glyph: "▦" },
  timer_ne555: { name: "NE555 Timer IC", spec: "NE555 DIP-8 · GND TRIG OUT RESET CTRL THRESH DIS VCC · astable: powered + RESET HIGH blinks OUT at Hz slider (stands in for timing R/C); RESET to GND stops it", w: 1.15, d: 0.95, cat: "ICs & Modules", kind: "module", glyph: "⏱" },
  opamp_lm358: { name: "Op-Amp LM358 DIP-8", spec: "LM358 dual op-amp DIP-8 · OUT1/IN1-/IN1+/GND/IN2+/IN2-/OUT2/VCC", w: 1.8, d: 0.95, cat: "ICs & Modules", kind: "module", glyph: "▷" },
  voltage_regulator_7805: { name: "Regulator LM7805", spec: "LM7805 · IN→OUT regulated 5V model", w: 1.05, d: 1.1, cat: "Power", kind: "passive", glyph: "⎓" },
  led_bar_graph: { name: "LED Bar Graph 10-Seg", spec: "10-seg bar DIP-20 · A1-A10 anodes, K10-K1 cathodes · each segment own 220Ω · not addressable, no SIG pin", w: 2.7, d: 0.85, cat: "Outputs", kind: "actuator", glyph: "▂▄▆" },
  led_matrix_8x8: { name: "LED Matrix · 8×8 · MAX7219", spec: "64 dots · VCC · GND · DIN · CS · CLK · driver sets current, no per-LED resistors", w: 1.45, d: 1.45, cat: "Displays", kind: "actuator", glyph: "▦" },
  tft_display: { name: "TFT ILI9341 2.4in (sim)", spec: "ILI9341 red module 14-pin · VCC/GND/CS/RESET/DC/SDI/SCK/LED/SDO + touch T_CLK/T_CS/T_DIN/T_DO/T_IRQ · SPI, SDI/SCK are not I2C · 3.3V logic", w: 2.9, d: 1.25, cat: "Displays", kind: "display", glyph: "▭" },
  peltier_module: { name: "Peltier TEC1-12706", spec: "Peltier plate · hot/cold sides when powered", w: 1.25, d: 1.1, cat: "Outputs", kind: "actuator", glyph: "❄" },
  electromagnet: { name: "Electromagnet Coil", spec: "Coil electromagnet · attracts metal when powered", w: 1.25, d: 1.0, cat: "Outputs", kind: "actuator", glyph: "🧲" },
  tcrt5000_line: { name: "Line Sensor TCRT5000", spec: "TCRT5000 module · VCC/GND/DO/AO · DO LOW over white, HIGH over black · bare sensor legs are A/K/C/E", w: 1.1, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "◑" },
  water_flow_yfs201: { name: "Water Flow YF-S201", spec: "YF-S201 · VCC/OUT/GND by wire colour red/yellow/black · OUT is pulse train, count edges", w: 1.45, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "💧" },
  motor_driver_l298n: { name: "Motor Driver L298N", spec: "L298N dual H-bridge · IN1–IN4 · ENA/ENB speed · OUT1–OUT4 to motors", w: 1.65, d: 1.15, cat: "Motors & Motion", kind: "actuator", glyph: "▦" },
  max30102_spo2: { name: "Pulse MAX30102 (sim)", spec: "MH-ET MAX30102 · VIN/SDA/SCL/GND/GND/RD/IRD/INT · I2C 0x57 · RD/IRD unconnected pads · educational only, no medical SpO2", w: 1.9, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "♥" },
  apds9960_gesture: { name: "APDS-9960 Gesture Sensor", spec: "APDS-9960 · gesture code slider · I2C", w: 1.2, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "✋" },
  ina219_current: { name: "INA219 Current Monitor", spec: "INA219 · current mA slider · I2C", w: 1.25, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "⚡" },
  tsl2561_lux: { name: "Lux TSL2561", spec: "TSL2561 breakout · VIN/3Vo/GND/ADDR/INT/SDA/SCL · ADDR float=0x39 · 3Vo is regulator OUT · verify printed labels", w: 1.8, d: 0.95, cat: "Sensors", kind: "sensor", glyph: "☀" },
  // --- +100 parts to reach exactly 200 ---
  arduino_nano: { name: "Arduino Nano Board", spec: "Nano classic V3 order · D13·3V3·AREF·A0–A7·5V·RESET·GND·VIN / D12–D2·GND·RESET·D0·D1 · A6/A7 analog-only · 5V logic", w: 3.6, d: 1.9, cat: "Boards", kind: "board", glyph: "▦" },
  arduino_mega: { name: "Arduino Mega Board", spec: "Mega 2560 Rev3 order · D0–D21 top · D22–D53 end header · A0–A15 · SCL/SDA · RESET · AREF · IOREF · VIN · 5V logic", w: 6.4, d: 3.0, cat: "Boards", kind: "board", glyph: "▦" },
  arduino_micro: { name: "Arduino Micro Board", spec: "Arduino Micro A000053 exact 34 holes · left D13·3V3·AREF·A0–A5·NC·NC·5V·RESET·GND·VIN·MISO(D14)·SCK(D15) / right D12–D4·D3/SCL·D2/SDA·GND·RESET·D0/RX·D1/TX·SS(D17)·MOSI(D16) · I2C D2/D3 not A4/A5 · PWM 3,5,6,9,10,11,13 · 5V logic", w: 4.6, d: 1.7, cat: "Boards", kind: "board", glyph: "▦" },
  attiny85_board: { name: "ATtiny85 Board (virtual)", spec: "Digispark ATtiny85 · header P0–P5 (PB0–PB5; P3/P4 USB D−/D+, P5 RESET/ADC0) · power 5V·GND·VIN · DIP-8 chip 1 PB5/RESET 2 PB3 3 PB4 4 GND 5 PB0 6 PB1 7 PB2 8 VCC · 5V logic · no real flashing", w: 2.7, d: 1.8, cat: "Boards", kind: "board", glyph: "▦" },
  raspberry_pi_pico: { name: "Raspberry Pi Pico (virtual)", spec: "Pico 40-pin order · GP0–GP22 + GP26–GP28 · GND every 5th hole · ADC 12-bit · VBUS · VSYS · 3V3 · RUN · ADC_VREF · BOOTSEL · 3.3V logic", w: 4.6, d: 2.0, cat: "Boards", kind: "board", glyph: "▦" },
  raspberry_pi_4: { name: "Raspberry Pi 4 Model B", spec: "85×56mm · BCM2711 quad Cortex-A72 1.8GHz · 40-pin GPIO 3.3V · NO analog input · 2×micro-HDMI · USB-C 5V/3A · Gigabit Ethernet · CSI+DSI · microSD · Linux/Python", w: 5.6, d: 3.7, cat: "Boards", kind: "board", glyph: "▦" },
  raspberry_pi_5: { name: "Raspberry Pi 5", spec: "85×56mm · BCM2712 quad Cortex-A76 2.4GHz · 40-pin GPIO 3.3V · NO analog input · USB-C PD 5V/5A · power button · RTC connector · PCIe FPC · dual camera/display · Linux/Python", w: 5.6, d: 3.7, cat: "Boards", kind: "board", glyph: "▦" },
  stm32_bluepill: { name: "STM32 Blue Pill (virtual)", spec: "Blue Pill F103C8 order · VBAT · PC13–15 · PA0–PA12/PA15 · PB0–PB15 · NRST · ADC 12-bit · 3.3V logic · yellow jumpers", w: 4.0, d: 1.95, cat: "Boards", kind: "board", glyph: "▦" },
  teensy_board: { name: "Teensy Board (virtual)", spec: "Teensy 4.0 edge order · GND · 0–12 · VIN · AGND · 3.3V · 23–13 · 3.3V logic · fast board model", w: 3.3, d: 1.85, cat: "Boards", kind: "board", glyph: "▦" },
  esp32_s3_board: { name: "ESP32-S3 Board (virtual)", spec: "ESP32-S3-DevKitC-1 exact 44 holes · J1 3V3·3V3·RST·GPIO4,5,6,7,15,16,17,18,8,3,46,9,10,11,12,13,14·5V·GND / J3 GND·TX(43)·RX(44)·GPIO1,2,42,41,40,39,38,37,36,35,0,45,48,47,21,20,19·GND·GND · GPIO35–37 octal-PSRAM trap · 19/20 USB · 3.3V logic · Wi-Fi/BT model, no real network", w: 5.6, d: 2.35, cat: "Boards", kind: "board", glyph: "▦" },
  sht31_temp_humidity: { name: "Temp+Humidity SHT31-D", spec: "SHT31-D breakout · VIN/GND/SCL/SDA/ADR/RST/ALR · I2C 0x44 (ADR high 0x45) · VIN must match host logic", w: 1.8, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  bme280_env: { name: "BME280 Temp/Humidity/Pressure", spec: "BME280 · I2C · 3.3V only (chip 1.71–3.6V, never 5V) · temp/humidity/pressure", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◍" },
  vl53l0x_tof: { name: "VL53L0X ToF Distance", spec: "VL53L0X laser ToF · I2C · mm slider", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◎" },
  tcs34725_color: { name: "Colour TCS34725", spec: "TCS34725 breakout · LED/INT/SDA/SCL/3V3/GND/VIN · I2C 0x29 · 3V3 is regulator OUT, power VIN only", w: 1.8, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🎨" },
  sgp30_air: { name: "Air SGP30 (sim)", spec: "SGP30 breakout · VIN/1V8/GND/SCL/SDA · I2C 0x58 · eCO2/TVOC estimate, not true CO2 · 1V8 is regulator OUT", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "≋" },
  veml7700_lux: { name: "Lux VEML7700", spec: "VEML7700 breakout · VIN/3Vo/GND/SCL/SDA · I2C 0x10 fixed · 3Vo is regulator OUT", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "☀" },
  as7341_spectral: { name: "AS7341 Spectral Sensor", spec: "AS7341 11-channel light · I2C · channel slider", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "☀" },
  tmp36_temp: { name: "Temperature TMP36", spec: "TMP36 TO-92 · VS/VOUT/GND · 10mV/°C, 500mV offset", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  thermocouple_max6675: { name: "MAX6675 Thermocouple", spec: "MAX6675 K-type probe · SPI · °C slider", w: 1.65, d: 1.15, cat: "Sensors", kind: "sensor", glyph: "🌡" },
  ads1115_adc: { name: "ADC ADS1115 16-bit", spec: "ADS1115 breakout · VDD/GND/SCL/SDA/ADDR/ALRT/A0-A3 · I2C 0x48-0x4B by ADDR (never float) · AIN must stay GND-VDD", w: 2.0, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "▦" },
  mcp3008_adc: { name: "MCP3008 10-bit ADC", spec: "MCP3008 · SPI · counts slider", w: 1.87, d: 1.15, cat: "Sensors", kind: "sensor", glyph: "▦" },
  ultrasonic_us100: { name: "Ultrasonic US-100", spec: "US-100 · TRIG/ECHO · distance slider", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◎" },
  ultrasonic_jsnsr04t: { name: "Waterproof Ultrasonic JSN-SR04T", spec: "JSN-SR04T · TRIG/ECHO · distance slider", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◎" },
  pir_hcsr505: { name: "PIR Mini HC-SR505", spec: "HC-SR505 mini PIR · VCC/OUT/GND · fixed timing, no pots/jumpers like HC-SR501", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "≋" },
  microwave_rcwl0516: { name: "Doppler RCWL-0516", spec: "RCWL-0516 · 3V3/GND/OUT/VIN/CDS · VIN 4-28V, 3V3 is regulator OUT · CDS float = enabled", w: 1.6, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "≋" },
  sound_ky038: { name: "Sound Sensor KY-038", spec: "KY-038 microphone · AO/DO · dB slider", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🎙" },
  knock_sensor: { name: "Knock KY-031", spec: "KY-031 · S/+/− · digital knock pulse on S, not analog force", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◉" },
  ecg_ad8232: { name: "ECG AD8232 (sim)", spec: "AD8232 heart model · OUTPUT · BPM slider · simulation only", w: 1.65, d: 1.15, cat: "Sensors", kind: "sensor", glyph: "♥" },
  gsr_sensor: { name: "GSR Skin Sensor (sim)", spec: "Grove GSR · SIG/NC/VCC/GND · skin-resistance model only, no medical claim", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◎" },
  alcohol_mq3: { name: "MQ-3 Alcohol Sensor (sim)", spec: "MQ-3 model · AO/DO · simulation only", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "≋" },
  methane_mq4: { name: "MQ-4 Methane Sensor (sim)", spec: "MQ-4 model · AO/DO · simulation only", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "≋" },
  pm25_pms5003: { name: "PM2.5 PMS5003 (sim)", spec: "PMS5003 · VCC/GND/SET/RX/TX/RST/NC/NC connector · UART crossed · SET/RST control, NC never wire", w: 1.9, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "∴" },
  wind_speed_sensor: { name: "Wind Speed WH-SP-WS01", spec: "Cup anemometer · VCC/OUT/GND · OUT pulse rate rises with wind, count edges", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "≋" },
  compass_hmc5883l: { name: "HMC5883L Compass", spec: "HMC5883L magnetometer · I2C · heading slider", w: 1.43, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🧭" },
  accel_adxl345: { name: "Accelerometer ADXL345", spec: "GY-291 ADXL345 · GND/VCC/CS/INT1/INT2/SDO/SDA/SCL (GND first) · CS high=I2C 0x53/0x1D by SDO · chip 3.3V class", w: 1.9, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "🧭" },
  capacitive_soil_v2: { name: "Capacitive Soil Sensor v1.2", spec: "Corrosion-free soil probe · GND/VCC/AOUT · AOUT high dry, falls wet (invert in code)", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "♧" },
  photodiode_sensor: { name: "Photodiode Light Sensor", spec: "Photodiode · A/B legs · light slider", w: 1.3, d: 0.7, cat: "Sensors", kind: "sensor", glyph: "☀" },
  break_beam_sensor: { name: "IR Break-Beam Receiver", spec: "3mm break-beam receiver · VCC/OUT/GND · emitter is a separate 2-wire IR LED · OUT flips when beam breaks", w: 1.21, d: 1.0, cat: "Sensors", kind: "sensor", glyph: "◑" },
  traffic_light_module: { name: "Traffic Light Module · 3 LEDs (R/Y/G)", spec: "Red top · Yellow · Green · pins GND · R · Y · G · active-HIGH · resistors built in", w: 0.95, d: 1.55, cat: "Outputs", kind: "actuator", glyph: "●" },
  led_ring_12: { name: "LED Ring · 12 RGB Pixels · Ø36.8 mm", spec: "WS2812 · 5V · GND · DIN → DOUT · pixels 30° apart", w: 1.21, d: 1.21, cat: "Outputs", kind: "actuator", glyph: "✦" },
  led_ring_16: { name: "LED Ring · RGB Pixels", spec: "WS2812 · 24-pixel default · 16-pixel variant · 5V · GND · DIN → DOUT", w: 1.46, d: 1.46, cat: "Outputs", kind: "actuator", glyph: "✦" },
  led_strip_sk6812: { name: "LED Strip · SK6812 RGBW", spec: "60 pixels/m · 5V · GND · DIN → DOUT · Pixels selector sets length", w: 1.9, d: 0.7, cat: "Outputs", kind: "actuator", glyph: "✦" },
  oled_sh1106: { name: "OLED 1.3\" SH1106", spec: "SH1106 128×64 · I2C · pins GND · VCC · SCL · SDA", w: 1.43, d: 1.0, cat: "Displays", kind: "display", glyph: "▭" },
  lcd_20x4: { name: "LCD 20×4 I2C Display", spec: "20×4 character display · I2C backpack", w: 1.43, d: 1.0, cat: "Displays", kind: "display", glyph: "▭" },
  epaper_29: { name: "E-Paper 2.9\" Display (sim)", spec: "E-ink bistable model · SPI · image stays after power-off", w: 2.0, d: 1.15, cat: "Displays", kind: "display", glyph: "▭" },
  tft_st7735: { name: "TFT 1.8\" ST7735 Display (sim)", spec: "ST7735 colour TFT model · SPI pins", w: 2.0, d: 1.15, cat: "Displays", kind: "display", glyph: "▭" },
  seven_seg_4digit: { name: "7-Segment 4-Digit TM1637", spec: "TM1637 4-digit display · CLK/DIO two-wire (not I2C)", w: 1.43, d: 1.0, cat: "Displays", kind: "display", glyph: "8" },
  dot_matrix_4x: { name: "Dot Matrix 4× MAX7219", spec: "4-in-1 MAX7219 matrix · DIN/CS/CLK", w: 1.65, d: 1.15, cat: "Displays", kind: "display", glyph: "▦" },
  dc_gear_motor: { name: "DC Gear Motor + Wheel", spec: "Geared DC motor · PWM speed", w: 1.35, d: 0.95, cat: "Motors & Motion", kind: "actuator", glyph: "⚙" },
  stepper_nema17: { name: "Stepper NEMA17", spec: "NEMA17 bipolar stepper · A+ black · A− green · B+ red · B− blue (check your motor label; colours vary)", w: 1.43, d: 1.0, cat: "Motors & Motion", kind: "actuator", glyph: "⚙" },
  servo_mg996r: { name: "Servo MG996R Metal Gear", spec: "MG996R high-torque servo · SIG PWM 0–180°", w: 1.21, d: 1.0, cat: "Motors & Motion", kind: "actuator", glyph: "↻" },
  servo_fs90r: { name: "Continuous Servo FS90R", spec: "FS90R continuous rotation · plug GND · VCC · SIG · 90° = stop, lower/higher = spin", w: 1.21, d: 1.0, cat: "Motors & Motion", kind: "actuator", glyph: "↻" },
  brushless_motor: { name: "Brushless Motor + Prop", spec: "Brushless motor · 3 phase wires U/V/W from an ESC · no +/−/GND · swap any two phases to reverse", w: 1.21, d: 1.0, cat: "Motors & Motion", kind: "actuator", glyph: "✿" },
  esc_30a: { name: "ESC 30A Controller", spec: "ESC · servo lead GND/BEC 5V out/SIG pulse · BAT+/BAT− battery · U/V/W phases to brushless motor", w: 1.65, d: 1.15, cat: "Motors & Motion", kind: "actuator", glyph: "▦" },
  water_pump_12v: { name: "Water Pump 12V", spec: "12V pump model · +/− (use relay/driver in real life)", w: 1.35, d: 0.95, cat: "Motors & Motion", kind: "actuator", glyph: "💧" },
  air_pump: { name: "Air Pump / Inflator", spec: "DC air pump model · +/−", w: 1.35, d: 0.95, cat: "Motors & Motion", kind: "actuator", glyph: "≋" },
  peristaltic_pump: { name: "Peristaltic Pump", spec: "Dosing pump model · +/− PWM flow", w: 1.35, d: 0.95, cat: "Motors & Motion", kind: "actuator", glyph: "💧" },
  relay_2channel: { name: "Relay Module 2-Channel", spec: "2 relays · IN1/IN2 logic · COM/NO/NC contacts switch separate loads · JD-VCC / active-level variants not modelled", w: 1.43, d: 1.0, cat: "Outputs", kind: "actuator", glyph: "⎓" },
  relay_4channel: { name: "Relay Module 4-Channel", spec: "4 relays · IN1–IN4 logic · COM/NO/NC contacts switch separate loads · JD-VCC / active-level variants not modelled", w: 1.87, d: 1.15, cat: "Outputs", kind: "actuator", glyph: "⎓" },
  mosfet_module_irf520: { name: "MOSFET Driver Module IRF520", spec: "IRF520 module · SIG logic · OUT+/OUT− switch a heavy load", w: 1.21, d: 1.0, cat: "Outputs", kind: "actuator", glyph: "⊢" },
  motor_driver_tb6612: { name: "Motor Driver TB6612FNG", spec: "TB6612 dual driver · AIN/BIN/PWM/STBY · AO/BO to motors", w: 2.0, d: 1.15, cat: "Motors & Motion", kind: "actuator", glyph: "▦" },
  motor_driver_a4988: { name: "Stepper Driver A4988", spec: "A4988 · STEP/DIR/EN logic · 1A/1B/2A/2B to stepper coils", w: 1.65, d: 1.15, cat: "Motors & Motion", kind: "actuator", glyph: "▦" },
  arcade_button: { name: "Arcade Button 30mm", spec: "Big arcade pushbutton · A/B · tap to press", w: 1.3, d: 0.7, cat: "Inputs", kind: "input", glyph: "◉" },
  limit_switch: { name: "Limit Switch", spec: "Lever limit switch · A/B · toggle below bench", w: 1.3, d: 0.7, cat: "Inputs", kind: "input", glyph: "⇄" },
  microswitch: { name: "Microswitch SPDT", spec: "COM/NO/NC microswitch · toggle below bench", w: 1.21, d: 1.0, cat: "Inputs", kind: "input", glyph: "⇄" },
  float_switch: { name: "Float Switch", spec: "Water-level float switch · A/B · toggle below bench", w: 1.3, d: 0.7, cat: "Inputs", kind: "input", glyph: "💧" },
  magnetic_door_sensor: { name: "Magnetic Door Sensor", spec: "Reed door/window sensor · A/B · toggle below bench", w: 1.3, d: 0.7, cat: "Inputs", kind: "input", glyph: "🧲" },
  slide_potentiometer: { name: "Slide Potentiometer", spec: "Slide pot · end A · WIPER · end B · A=5V, B=GND, WIPER=analog", w: 1.21, d: 1.0, cat: "Inputs", kind: "sensor", glyph: "◐" },
  trimmer_potentiometer: { name: "Trimmer Potentiometer 10k", spec: "PCB trim pot · end A · WIPER · end B · A=5V, B=GND, WIPER=analog", w: 1.21, d: 1.0, cat: "Inputs", kind: "sensor", glyph: "◐" },
  rotary_switch: { name: "Rotary Switch 4-Position", spec: "COM + 1–4 positions · position slider", w: 1.65, d: 1.15, cat: "Inputs", kind: "sensor", glyph: "◉" },
  membrane_keypad_4x3: { name: "Membrane Keypad 4×3", spec: "12-key membrane keypad · rows/cols · key slider", w: 2.0, d: 1.15, cat: "Inputs", kind: "sensor", glyph: "⌗" },
  capacitive_button: { name: "Touch Button TTP223 Ring", spec: "TTP223 LED-ring button · SIG/VCC/GND · SIG HIGH while touched (form factor differs from TTP223 pad module)", w: 1.21, d: 1.0, cat: "Inputs", kind: "sensor", glyph: "☝" },
  capacitor_ceramic_104: { name: "Ceramic Capacitor 104 (100nF)", spec: "104 ceramic disc · A/B · blocks DC, decoupling", w: 1.3, d: 0.7, cat: "Basics", kind: "passive", glyph: "⊣⊢" },
  capacitor_electrolytic_100uf: { name: "Electrolytic Capacitor 100µF", spec: "100µF polarized · +/− legs · blocks DC", w: 1.35, d: 0.95, cat: "Basics", kind: "passive", glyph: "⊣⊢" },
  inductor_10uh: { name: "Inductor 10µH", spec: "10µH inductor · A/B · conducts DC", w: 1.3, d: 0.7, cat: "Basics", kind: "passive", glyph: "⌁" },
  fuse_glass: { name: "Glass Fuse 1A", spec: "1A glass fuse · A/B · conducts until it blows", w: 1.3, d: 0.7, cat: "Basics", kind: "passive", glyph: "⌁" },
  diode_1n4148: { name: "Diode 1N4148 Signal", spec: "1N4148 · one-way anode→cathode", w: 1.3, d: 0.7, cat: "Basics", kind: "passive", glyph: "▷|" },
  diode_zener_5v1: { name: "Zener Diode 5.1V", spec: "5.1V zener · one-way model anode→cathode", w: 1.3, d: 0.7, cat: "Basics", kind: "passive", glyph: "▷|" },
  transistor_bc547: { name: "Transistor BC547 NPN", spec: "BC547 · C/B/E flat-face order · base HIGH switches C–E on", w: 1.21, d: 1.0, cat: "Basics", kind: "passive", glyph: "⊣" },
  transistor_tip120: { name: "Transistor TIP120 Darlington", spec: "TIP120 · B/C/E · base HIGH switches C–E on", w: 1.21, d: 1.0, cat: "Basics", kind: "passive", glyph: "⊣" },
  mosfet_2n7000: { name: "MOSFET 2N7000", spec: "2N7000 · G/D/S · gate HIGH switches D–S on", w: 1.21, d: 1.0, cat: "Basics", kind: "passive", glyph: "⊢" },
  optocoupler_pc817: { name: "Optocoupler PC817", spec: "PC817 isolation · A/K input · C/E output model", w: 1.43, d: 1.0, cat: "Basics", kind: "passive", glyph: "◍" },
  regulator_ams1117_33: { name: "Regulator AMS1117-3.3", spec: "AMS1117 SOT-223 · pins GND · OUT · IN (tab = OUT) · regulated 3.3V model", w: 1.21, d: 1.0, cat: "Power", kind: "passive", glyph: "⎓" },
  buck_lm2596: { name: "Buck Converter LM2596", spec: "LM2596 step-down module · 5V fixed default · IN+/IN- → OUT+/OUT-", w: 1.43, d: 1.0, cat: "Power", kind: "passive", glyph: "⎓" },
  boost_mt3608: { name: "Boost Converter MT3608", spec: "MT3608 step-up module · 5V output default · IN+/IN- → OUT+/OUT-", w: 1.43, d: 1.0, cat: "Power", kind: "passive", glyph: "⎓" },
  tp4056_charger: { name: "TP4056 Charger Module (sim)", spec: "Li-ion charger model · IN/BAT/OUT · simulation only", w: 1.87, d: 1.15, cat: "Power", kind: "power", glyph: "▬" },
  lipo_battery_37v: { name: "LiPo Battery 3.7V (sim)", spec: "3.7V LiPo model · +/− supply", w: 1.35, d: 0.95, cat: "Power", kind: "power", glyph: "▬" },
  aa_battery_pack: { name: "AA Battery Pack 6V", spec: "4×AA pack model · +/− supply", w: 1.35, d: 0.95, cat: "Power", kind: "power", glyph: "▬" },
  nine_volt_battery: { name: "9V Battery", spec: "9V battery model · +/− supply", w: 1.35, d: 0.95, cat: "Power", kind: "power", glyph: "▬" },
  usb_c_power_module: { name: "USB-C Power Module", spec: "USB-C 5V input module · +/− supply", w: 1.35, d: 0.95, cat: "Power", kind: "power", glyph: "▬" },
  ic_74hc165: { name: "Shift-In 74HC165 DIP-16", spec: "74HC165 DIP-16 · SH/LD/CLK/E-H/QH'/GND/QH/SER/CLK INH/A-D/VCC · parallel-in serial-out", w: 2.3, d: 1.15, cat: "ICs & Modules", kind: "module", glyph: "▦" },
  ic_74hc08_and: { name: "AND Gates 74HC08 DIP-14", spec: "74HC08 quad AND DIP-14 · 1A/1B/1Y/2A/2B/2Y/GND/3Y/3A/3B/4Y/4A/4B/VCC", w: 2.0, d: 1.15, cat: "ICs & Modules", kind: "module", glyph: "▷" },
  ic_74hc04_not: { name: "NOT Gates 74HC04 DIP-14", spec: "74HC04 hex NOT DIP-14 · 1A/1Y/2A/2Y/3A/3Y/GND/4Y/4A/5Y/5A/6Y/6A/VCC", w: 2.0, d: 1.0, cat: "ICs & Modules", kind: "module", glyph: "▷" },
  ic_cd4017_counter: { name: "Counter CD4017 DIP-16", spec: "CD4017 decade counter DIP-16 · Q5/Q1/Q0/Q2/Q6/Q7/Q3/GND/Q8/Q4/Q9/CO/CLK EN/CLK/RST/VCC", w: 2.3, d: 1.15, cat: "ICs & Modules", kind: "module", glyph: "▦" },
  eeprom_at24c32: { name: "EEPROM AT24C32 (sim)", spec: "AT24C32 DIP-8 · A0/A1/A2/GND/SDA/SCL/WP/VCC · I2C 0x50-0x57 · WP to VCC write-protects · nothing stored", w: 1.8, d: 1.0, cat: "ICs & Modules", kind: "module", glyph: "▭" },
  wifi_esp01: { name: "ESP-01 Wi-Fi (virtual)", spec: "ESP-01 model · 3V3 only · no real network", w: 1.65, d: 1.15, cat: "Wireless (virtual)", kind: "module", glyph: "📡" },
  bluetooth_hm10: { name: "Bluetooth HM-10 BLE (sim)", spec: "HM-10 BLE breakout · STATE/RXD/TXD/GND/VCC/BRK · BLE/GATT not Classic SPP, cannot pair HC-05/06 · BRK is not EN/KEY", w: 1.8, d: 1.0, cat: "Wireless (virtual)", kind: "module", glyph: "ᛒ" },
  nrf24l01_radio: { name: "nRF24L01 Radio (virtual)", spec: "2.4GHz radio model · SPI · pins GND · VCC · CE · CSN · SCK · MOSI · MISO · IRQ · VCC 3.3V only · no real network", w: 2.0, d: 1.15, cat: "Wireless (virtual)", kind: "module", glyph: "📡" },
  can_mcp2515: { name: "CAN Bus MCP2515 (sim)", spec: "MCP2515 CAN model · SPI · simulation only", w: 2.0, d: 1.15, cat: "ICs & Modules", kind: "module", glyph: "▦" },
  rs485_max485: { name: "RS485 MAX485 (sim)", spec: "MAX485 module · VCC/GND/DI/RO/DE/RE + A/B bus terminals · DE/RE direction control · differential pair A/B", w: 1.87, d: 1.15, cat: "ICs & Modules", kind: "module", glyph: "▦" },
  dac_mcp4725: { name: "DAC MCP4725", spec: "GY-4725 module · VCC/GND/SCL/SDA/OUT · I2C address is board-variant (0x60-0x63) · OUT cannot exceed VCC", w: 1.43, d: 1.0, cat: "ICs & Modules", kind: "module", glyph: "▦" },
  gps_neo6m: { name: "GPS NEO-6M (virtual)", spec: "NEO-6M GPS model · TX/RX · no fix = invalid, no real location", w: 1.43, d: 1.0, cat: "Wireless (virtual)", kind: "module", glyph: "⌖" },
  // --- +4 parts (204 at the time; Pi 4/5 later made 206) ---
  mlx90614_ir_thermometer: { name: "IR Thermometer MLX90614", spec: "GY-906 MLX90614 · VIN/GND/SCL/SDA · SMBus 0x5A · Axx=5V vs Bxx=3.3V variant trap, check chip marking", w: 1.35, d: 1.05, cat: "Sensors", kind: "sensor", glyph: "◎" },
  pca9685_servo_driver: { name: "PCA9685 Servo Driver 16-Ch", spec: "PCA9685 16-ch PWM · header V+ (servo rail 5–6V, separate) VCC (logic) SDA SCL OE GND · I2C 0x40 · CH0–CH15 servo signals", w: 3.15, d: 1.15, cat: "Motors & Motion", kind: "module", glyph: "▦" },
  laser_module_ky008: { name: "Laser Module KY-008", spec: "KY-008 red laser dot module · SIG/VCC/GND · simulation only, never aim at eyes", w: 1.35, d: 0.95, cat: "Outputs", kind: "actuator", glyph: "●" },
  dfplayer_mini_mp3: { name: "DFPlayer Mini MP3 (sim)", spec: "DFPlayer Mini 16-pin · VCC RX TX DAC_R/L SPK_1 GND SPK_2 … BUSY · speaker across SPK_1/SPK_2, never to GND · track slider · no real files", w: 1.55, d: 1.05, cat: "Outputs", kind: "module", glyph: "♪" },
};

/** Default props when a component is added from the palette (slider value,
 *  display unit and mapped range for virtual sensors/modules). */
export const COMP_DEFAULTS: Partial<Record<CompType, Comp["props"]>> = {
  // Lane B classroom defaults: physical, labelled starting points.
  // Percent-style sensors start at 50%; temperature at 25°C; humidity
  // is an independent second channel at 50% RH. Unwired parts still
  // read UNKNOWN/0 — these values only appear once correctly wired.
  pir_sensor: { value: 512, unit: "% motion", vmin: 0, vmax: 100 },
  ir_sensor: { value: 512, unit: "% obstacle", vmin: 0, vmax: 100 },
  ldr: { value: 512, unit: "% light", vmin: 0, vmax: 100 },
  temp_humidity: { value: 512, value2: 512, unit: "°C", vmin: 0, vmax: 50 },
  soil_moisture: { value: 512, unit: "% moisture", vmin: 0, vmax: 100 },
  water_level: { value: 512, unit: "% level", vmin: 0, vmax: 100 },
  rain_sensor: { value: 512, unit: "% wetness", vmin: 0, vmax: 100 },
  flame_smoke: { value: 512, unit: "% flame/smoke", vmin: 0, vmax: 100 },
  sound_sensor: { value: 292, unit: "dB", vmin: 30, vmax: 100 },
  touch_sensor: { value: 100, unit: "% touch", vmin: 0, vmax: 100 },
  imu: { value: 512, unit: "° tilt", vmin: -90, vmax: 90 },
  lidar: { value: 256, unit: "m", vmin: 0, vmax: 4 },
  current_sensor: { value: 205, unit: "mA", vmin: 0, vmax: 5000 },
  servo: { angle: 90 },
  servo_mg996r: { angle: 90 },
  servo_fs90r: { angle: 90 },
  dht11: { value: 512, value2: 512, unit: "°C", vmin: 0, vmax: 50 },
  lm35: { value: 256, unit: "°C", vmin: 0, vmax: 100 },
  ntc_thermistor: { value: 320, unit: "°C", vmin: 0, vmax: 80 },
  mq2_gas: { value: 200, unit: "% gas", vmin: 0, vmax: 100 },
  vibration_sensor_sw420: { value: 100, unit: "% shake", vmin: 0, vmax: 100 },
  hall_sensor: { value: 800, unit: "% magnet", vmin: 0, vmax: 100 },
  rotary_encoder: { value: 512, unit: "steps", vmin: 0, vmax: 20 },
  keypad_4x4: { value: 341, unit: "key", vmin: 0, vmax: 15 },
  rfid_rc522: { value: 512, unit: "card ID", vmin: 0, vmax: 999 },
  rtc_ds3231: { value: 384, unit: "hour", vmin: 0, vmax: 23 },
  mpu6050: { value: 512, unit: "° tilt", vmin: -90, vmax: 90 },
  bmp280: { value: 578, unit: "hPa", vmin: 900, vmax: 1100 },
  tcs3200: { value: 341, unit: "° hue", vmin: 0, vmax: 360 },
  pulse_sensor: { value: 234, unit: "BPM", vmin: 40, vmax: 180 },
  dip_switch: { value: 341, unit: "mask", vmin: 0, vmax: 15 },
  ttp223_touch: { value: 100, unit: "% touch", vmin: 0, vmax: 100 },
  ir_receiver: { value: 512, unit: "code", vmin: 0, vmax: 255 },
  hc05_bluetooth: { value: 512, unit: "% cmd", vmin: 0, vmax: 100 },
  esp8266_wifi: { value: 700, unit: "% signal", vmin: 0, vmax: 100 },
  ds18b20: { value: 320, unit: "°C", vmin: 0, vmax: 80 },
  mq135_air: { value: 170, unit: "AQI", vmin: 0, vmax: 300 },
  dust_sensor: { value: 119, unit: "µg/m³", vmin: 0, vmax: 300 },
  load_cell_hx711: { value: 205, unit: "g", vmin: 0, vmax: 5000 },
  flex_sensor: { value: 256, unit: "° bend", vmin: 0, vmax: 90 },
  force_sensor_fsr: { value: 205, unit: "N", vmin: 0, vmax: 50 },
  uv_sensor: { value: 279, unit: "UV index", vmin: 0, vmax: 11 },
  co2_sensor: { value: 93, unit: "ppm CO₂", vmin: 400, vmax: 5000 },
  fingerprint_sensor: { value: 64, unit: "finger ID", vmin: 0, vmax: 127 },
  camera_module: { value: 307, unit: "objects", vmin: 0, vmax: 10 },
  sd_card_module: { value: 400, unit: "% stored", vmin: 0, vmax: 100 },
  shift_register_74hc595: { value: 341, unit: "byte", vmin: 0, vmax: 255 },
  timer_ne555: { value: 512, unit: "Hz", vmin: 1, vmax: 1000 },
  opamp_lm358: { value: 512, unit: "% out", vmin: 0, vmax: 100 },
  tcrt5000_line: { value: 800, unit: "% line", vmin: 0, vmax: 100 },
  water_flow_yfs201: { value: 256, unit: "L/min", vmin: 0, vmax: 30 },
  max30102_spo2: { value: 955, unit: "% SpO₂", vmin: 70, vmax: 100 },
  apds9960_gesture: { value: 512, unit: "gesture", vmin: 0, vmax: 4 },
  ina219_current: { value: 170, unit: "mA", vmin: 0, vmax: 3000 },
  tsl2561_lux: { value: 307, unit: "lux", vmin: 0, vmax: 1000 },
  sht31_temp_humidity: { value: 426, value2: 512, unit: "°C", vmin: 0, vmax: 60 },
  bme280_env: { value: 578, value2: 512, unit: "hPa", vmin: 900, vmax: 1100 },
  vl53l0x_tof: { value: 504, unit: "mm", vmin: 30, vmax: 2000 },
  tcs34725_color: { value: 512, unit: "° hue", vmin: 0, vmax: 360 },
  sgp30_air: { value: 512, unit: "ppb", vmin: 0, vmax: 1000 },
  veml7700_lux: { value: 512, unit: "lux", vmin: 0, vmax: 1000 },
  as7341_spectral: { value: 512, unit: "channel", vmin: 0, vmax: 10 },
  tmp36_temp: { value: 403, unit: "°C", vmin: -40, vmax: 125 },
  thermocouple_max6675: { value: 32, unit: "°C", vmin: 0, vmax: 800 },
  ads1115_adc: { value: 512, unit: "counts", vmin: 0, vmax: 32767 },
  mcp3008_adc: { value: 512, unit: "counts", vmin: 0, vmax: 1023 },
  pir_hcsr505: { value: 512, unit: "% motion", vmin: 0, vmax: 100 },
  microwave_rcwl0516: { value: 512, unit: "% motion", vmin: 0, vmax: 100 },
  sound_ky038: { value: 292, unit: "dB", vmin: 30, vmax: 100 },
  knock_sensor: { value: 102, unit: "% knock", vmin: 0, vmax: 100 },
  ecg_ad8232: { value: 234, unit: "BPM", vmin: 40, vmax: 180 },
  gsr_sensor: { value: 512, unit: "µS", vmin: 0, vmax: 20 },
  alcohol_mq3: { value: 205, unit: "% alcohol vapour", vmin: 0, vmax: 100 },
  methane_mq4: { value: 205, unit: "% methane", vmin: 0, vmax: 100 },
  pm25_pms5003: { value: 72, unit: "µg/m³", vmin: 0, vmax: 500 },
  wind_speed_sensor: { value: 128, unit: "km/h", vmin: 0, vmax: 80 },
  compass_hmc5883l: { value: 512, unit: "° heading", vmin: 0, vmax: 359 },
  accel_adxl345: { value: 512, unit: "° tilt", vmin: -90, vmax: 90 },
  capacitive_soil_v2: { value: 512, unit: "% moisture", vmin: 0, vmax: 100 },
  photodiode_sensor: { value: 512, unit: "% light", vmin: 0, vmax: 100 },
  break_beam_sensor: { value: 512, unit: "% beam", vmin: 0, vmax: 100 },
  slide_potentiometer: { value: 512, unit: "% position", vmin: 0, vmax: 100 },
  trimmer_potentiometer: { value: 512, unit: "% setting", vmin: 0, vmax: 100 },
  rotary_switch: { value: 512, unit: "position", vmin: 1, vmax: 4 },
  membrane_keypad_4x3: { value: 512, unit: "key", vmin: 0, vmax: 11 },
  capacitive_button: { value: 512, unit: "% touch", vmin: 0, vmax: 100 },
  ic_74hc165: { value: 512, unit: "byte", vmin: 0, vmax: 255 },
  ic_74hc08_and: { value: 512, unit: "% out", vmin: 0, vmax: 100 },
  ic_74hc04_not: { value: 512, unit: "% out", vmin: 0, vmax: 100 },
  ic_cd4017_counter: { value: 512, unit: "count", vmin: 0, vmax: 9 },
  eeprom_at24c32: { value: 512, unit: "% stored", vmin: 0, vmax: 100 },
  wifi_esp01: { value: 512, unit: "% signal", vmin: 0, vmax: 100 },
  bluetooth_hm10: { value: 512, unit: "% cmd", vmin: 0, vmax: 100 },
  nrf24l01_radio: { value: 512, unit: "% signal", vmin: 0, vmax: 100 },
  can_mcp2515: { value: 512, unit: "% bus", vmin: 0, vmax: 100 },
  rs485_max485: { value: 512, unit: "% bus", vmin: 0, vmax: 100 },
  dac_mcp4725: { value: 512, unit: "% out", vmin: 0, vmax: 100 },
  gps_neo6m: { value: 512, unit: "% fix", vmin: 0, vmax: 100 },
  mlx90614_ir_thermometer: { value: 329, unit: "°C object", vmin: -20, vmax: 120 },
  dfplayer_mini_mp3: { value: 128, unit: "track", vmin: 1, vmax: 30 },
  pca9685_servo_driver: { value: 512, unit: "° ch0", vmin: 0, vmax: 180 },
};

export const LED_COLORS: Record<string, string> = {
  red: "#ff2d20",
  amber: "#ffb300",
  yellow: "#ffd60a",
  green: "#22e06c",
  blue: "#2d7bff",
  cyan: "#19d3e6",
  purple: "#9b5de5",
  pink: "#ff6fb5",
  white: "#f5f7ff",
  orange: "#ff7a1a",
};

export const WIRE_COLORS = ["#e63946", "#f4a261", "#ffd60a", "#2ec46b", "#2d7bff", "#9b5de5", "#111111", "#f1fa8c"];


/** Behaviour sets for the +100 parts (and their older siblings). */
export const BOARD_TYPES = new Set<CompType>(["arduino_uno", "esp32", "arduino_nano", "arduino_mega", "arduino_micro", "attiny85_board", "raspberry_pi_pico", "stm32_bluepill", "teensy_board", "esp32_s3_board", "raspberry_pi_4", "raspberry_pi_5"]);
/** Raspberry Pi single-board computers: Linux + Python GPIO, NOT Arduino
 *  sketches, 3.3V GPIO, no analog input (use an ADC module). */
export const PI_TYPES = new Set<CompType>(["raspberry_pi_4", "raspberry_pi_5"]);
export const BATTERY_TYPES = new Set<CompType>([
  "battery", "lipo_battery_37v", "aa_battery_pack", "nine_volt_battery", "usb_c_power_module",
]);
export const SERVO_TYPES = new Set<CompType>(["servo", "servo_mg996r", "servo_fs90r"]);
export const ULTRASONIC_TYPES = new Set<CompType>(["ultrasonic_hcsr04", "ultrasonic_us100", "ultrasonic_jsnsr04t"]);
const CONDUCT_AB = new Set<CompType>(["inductor_10uh", "fuse_glass"]);
const DIODE_TYPES = new Set<CompType>(["diode_1n4007", "diode_1n4148", "diode_zener_5v1"]);
const TRANSISTOR_TYPES = new Set<CompType>(["transistor_2n2222", "transistor_bc547", "transistor_tip120"]);
const MOSFET_TYPES = new Set<CompType>(["mosfet_irf540n", "mosfet_2n7000"]);
const REGULATOR_TYPES = new Set<CompType>([
  "voltage_regulator_7805", "regulator_ams1117_33", "buck_lm2596", "boost_mt3608", "tp4056_charger",
]);
export const AB_SWITCH_TYPES = new Set<CompType>([
  "pushbutton", "switch", "tilt_switch", "reed_switch",
  "arcade_button", "limit_switch", "float_switch", "magnetic_door_sensor",
]);
const SPDT_TYPES = new Set<CompType>(["toggle_switch", "microswitch"]);


/** True per-board pin layouts. Visible pins are the board's native
 *  silkscreen (ESP32 GPIO, Pico GP, STM32 PA/PB, Uno D/A, ATtiny P…),
 *  with true logic voltage, ADC resolution, PWM set and input-only pins.
 *  Internally every native pin maps to a logical role (D0…, A0…, 5V,
 *  3.3V, GND) so the solver, sketch pin numbers, lessons and saved
 *  projects keep working; migrateProjectPins rewrites old D/A wire
 *  endpoints to native names on load. */
export interface BoardLayout {
  /** Exact physical header sequence along the top edge, left→right.
   *  For portrait boards (Nano/ESP32/Pico/…) this is the board's left
   *  row in its published top→bottom order, laid along the top edge;
   *  bottom is the right row likewise. Sequence is never sorted or
   *  grouped by function (pin-truth law 2026-12-20). Duplicate holes
   *  (GND×n, 5V×n) are real holes with unique ids GND/GND2/… that
   *  display as GND and share one electrical net. */
  top: string[];
  bottom: string[];
  /** End double-header sequence (Mega D22–D53), top→bottom. */
  right?: string[];
  /** Named hardware variant this exact order belongs to. */
  variant: string;
  /** Native pins in sketch-digital order: index = sketch pin number. */
  digital: string[];
  /** Native pins in analog order: index = analogRead channel. */
  analog: string[];
  /** Sketch pin numbers with hardware PWM. */
  pwm: number[];
  logicVolts: 5 | 3.3;
  /** 0 = no ADC on board (Raspberry Pi 4/5 — use an ADC module). */
  adcBits: 0 | 10 | 12;
  inputOnly: string[];
  i2c: { sda: string; scl: string };
}
const seq = (prefix: string, from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);
export const BOARD_LAYOUTS: Partial<Record<CompType, BoardLayout>> = {
  arduino_uno: {
    // Uno R3/R4, USB left: SCL SDA AREF GND D13…D0 top;
    // IOREF RESET 3.3V 5V GND GND VIN A0…A5 bottom (both GND holes).
    variant: "Arduino Uno R3 header order",
    top: ["SCL", "SDA", "AREF", "GND", ...seq("D", 0, 13).reverse()],
    bottom: ["NC", "IOREF", "RESET", "3.3V", "5V", "GND2", "GND3", "VIN", ...seq("A", 0, 5)],
    digital: seq("D", 0, 13), analog: seq("A", 0, 5),
    pwm: [3, 5, 6, 9, 10, 11], logicVolts: 5, adcBits: 10, inputOnly: [],
    i2c: { sda: "A4", scl: "A5" },
  },
  arduino_mega: {
    // Mega 2560 Rev3: Uno edges extended D14–D21 top, A0–A15 bottom;
    // D22–D53 live on the end 2×18 header (right), never on top.
    variant: "Arduino Mega 2560 Rev3 header order",
    top: ["SCL", "SDA", "AREF", "GND", ...seq("D", 0, 13).reverse(), ...seq("D", 14, 21)],
    bottom: ["NC", "IOREF", "RESET", "3.3V", "5V", "GND2", "GND3", "VIN", ...seq("A", 0, 15)],
    right: ["5V2", ...seq("D", 22, 53), "GND4"],
    digital: seq("D", 0, 53), analog: seq("A", 0, 15),
    pwm: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 44, 45, 46], logicVolts: 5, adcBits: 10, inputOnly: [],
    i2c: { sda: "D20", scl: "D21" },
  },
  arduino_nano: {
    // Nano classic V3 rows: left D13 3.3V AREF A0…A7 5V RESET GND VIN;
    // right D12…D2 GND RESET D0 D1.
    variant: "Arduino Nano classic V3 (ATmega328P) header order",
    top: ["D13", "3V3", "AREF", ...seq("A", 0, 7), "5V", "RESET", "GND", "VIN"],
    bottom: [...seq("D", 2, 12).reverse(), "GND2", "RESET2", "D0", "D1"],
    digital: seq("D", 0, 13), analog: seq("A", 0, 7),
    pwm: [3, 5, 6, 9, 10, 11], logicVolts: 5, adcBits: 10, inputOnly: ["A6", "A7"],
    i2c: { sda: "A4", scl: "A5" },
  },
  arduino_micro: {
    // Arduino Micro A000053/A000093 exact 34 holes (2x17), micro-USB
    // end first. Left header along top, right header along bottom:
    // D13 3V3 AREF A0-A5 NC NC 5V RESET GND VIN MISO(D14) SCK(D15) /
    // D12-D4 D3/SCL D2/SDA GND RESET D0/RX D1/TX SS(D17) MOSI(D16).
    // SPI is D14-D17, I2C is D2/D3 (never A4/A5 like Uno).
    variant: "Arduino Micro A000053 exact 34-hole header order",
    top: ["D13", "3V3", "AREF", ...seq("A", 0, 5), "NC", "NC2", "5V", "RESET", "GND", "VIN", "MISO", "SCK"],
    bottom: [...seq("D", 4, 12).reverse(), "D3", "D2", "GND2", "RESET2", "D0", "D1", "SS", "MOSI"],
    digital: [...seq("D", 0, 13), "MISO", "SCK", "MOSI", "SS"], analog: seq("A", 0, 5),
    pwm: [3, 5, 6, 9, 10, 11, 13], logicVolts: 5, adcBits: 10, inputOnly: [],
    i2c: { sda: "D2", scl: "D3" },
  },
  attiny85_board: {
    // Digispark ATtiny85: 6-pin header P0-P5 on one edge, 3-pin power
    // header 5V/GND/VIN on the other. No VCC hole exists on this board.
    variant: "Digispark ATtiny85 header order (P0-P5 + 5V/GND/VIN)",
    top: ["P0", "P1", "P2", "P3", "P4", "P5"], bottom: ["5V", "GND", "VIN"],
    digital: ["P0", "P1", "P2", "P3", "P4", "P5"], analog: ["P5", "P2", "P4", "P3"],
    pwm: [0, 1, 4], logicVolts: 5, adcBits: 10, inputOnly: [],
    i2c: { sda: "P0", scl: "P2" },
  },
  esp32: {
    // ONE named variant, whole: ESP32 DevKit V1 30-pin (DOIT).
    // Left row EN VP/GPIO36 VN/GPIO39 GPIO34 GPIO35 GPIO32 GPIO33
    // GPIO25 GPIO26 GPIO27 GPIO14 GPIO12 GPIO13 GND VIN; right row
    // GPIO23 GPIO22 TX0/GPIO1 RX0/GPIO3 GPIO21 GPIO19 GPIO18 GPIO5
    // TX2/GPIO17 RX2/GPIO16 GPIO4 GPIO2 GPIO15 GND 3V3.
    // No GPIO0/GPIO6–11 holes on this variant — none are shown.
    variant: "ESP32 DevKit V1 30-pin (DOIT) header order",
    top: ["EN", "GPIO36", "GPIO39", "GPIO34", "GPIO35", "GPIO32", "GPIO33", "GPIO25", "GPIO26", "GPIO27", "GPIO14", "GPIO12", "GPIO13", "GND", "VIN"],
    bottom: ["GPIO23", "GPIO22", "GPIO1", "GPIO3", "GPIO21", "GPIO19", "GPIO18", "GPIO5", "GPIO17", "GPIO16", "GPIO4", "GPIO2", "GPIO15", "GND2", "3V3"],
    // Logical D10 = GPIO17, never GPIO12: GPIO12 is a strapping
    // pin (HIGH at reset = wrong flash voltage, board will not
    // boot), so no catalogue lesson may land on it by default.
    // GPIO12 stays a real hole (D18) with its Checks warning if a
    // student wires it deliberately. (Boss/Arena 2026-12-21.)
    digital: ["GPIO4", "GPIO2", "GPIO15", "GPIO5", "GPIO18", "GPIO19", "GPIO21", "GPIO22", "GPIO23", "GPIO13", "GPIO17", "GPIO14", "GPIO27", "GPIO26", "GPIO25", "GPIO33", "GPIO32", "GPIO16", "GPIO12"],
    analog: ["GPIO32", "GPIO33", "GPIO34", "GPIO35", "GPIO36", "GPIO39"],
    pwm: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    logicVolts: 3.3, adcBits: 12, inputOnly: ["GPIO34", "GPIO35", "GPIO36", "GPIO39"],
    i2c: { sda: "GPIO21", scl: "GPIO22" },
  },
  esp32_s3_board: {
    // ESP32-S3-DevKitC-1 v1.1 exact 44 holes (J1/J3, 22+22), antenna
    // end first. J1 along top, J3 along bottom. GPIO22-25 do not
    // exist; GPIO26-32 are flash and never reach the header.
    variant: "ESP32-S3-DevKitC-1 v1.1 exact 44-hole header order",
    top: ["3V3", "3V3_2", "RST", "GPIO4", "GPIO5", "GPIO6", "GPIO7", "GPIO15", "GPIO16", "GPIO17", "GPIO18", "GPIO8", "GPIO3", "GPIO46", "GPIO9", "GPIO10", "GPIO11", "GPIO12", "GPIO13", "GPIO14", "5V", "GND"],
    bottom: ["GND2", "TX", "RX", "GPIO1", "GPIO2", "GPIO42", "GPIO41", "GPIO40", "GPIO39", "GPIO38", "GPIO37", "GPIO36", "GPIO35", "GPIO0", "GPIO45", "GPIO48", "GPIO47", "GPIO21", "GPIO20", "GPIO19", "GND3", "GND4"],
    digital: ["GPIO4", "GPIO5", "GPIO6", "GPIO7", "GPIO15", "GPIO16", "GPIO17", "GPIO18", "GPIO8", "GPIO9", "GPIO10", "GPIO11", "GPIO12", "GPIO13", "GPIO14", "GPIO21"],
    analog: ["GPIO4", "GPIO5", "GPIO6", "GPIO7", "GPIO15", "GPIO16"],
    pwm: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    logicVolts: 3.3, adcBits: 12, inputOnly: [],
    i2c: { sda: "GPIO8", scl: "GPIO9" },
  },
  raspberry_pi_pico: {
    // Pico 40-pin: left GP0 GP1 GND GP2… (GND every 5th hole);
    // right VBUS VSYS GND 3V3_EN 3V3 ADC_VREF GP28 GND GP27 GP26
    // RUN GP22 GND GP21…GP16. No GP23–25/29 holes exist.
    variant: "Raspberry Pi Pico / Pico W 40-pin header order",
    top: ["GP0", "GP1", "GND", "GP2", "GP3", "GP4", "GP5", "GND2", "GP6", "GP7", "GP8", "GP9", "GND3", "GP10", "GP11", "GP12", "GP13", "GND4", "GP14", "GP15"],
    bottom: ["VBUS", "VSYS", "GND5", "3V3_EN", "3V3", "ADC_VREF", "GP28", "GND6", "GP27", "GP26", "RUN", "GP22", "GND7", "GP21", "GP20", "GP19", "GP18", "GND8", "GP17", "GP16"],
    digital: [...seq("GP", 0, 22), "GP26", "GP27", "GP28"],
    analog: ["GP26", "GP27", "GP28"],
    pwm: Array.from({ length: 26 }, (_, i) => i), logicVolts: 3.3, adcBits: 12, inputOnly: [],
    i2c: { sda: "GP4", scl: "GP5" },
  },
  stm32_bluepill: {
    // Blue Pill F103C8: left VBAT PC13 PC14 PC15 PA0…PA7 PB0 PB1
    // PB10 PB11 NRST 3.3V GND GND; right PB12…PB9 5V GND 3.3V.
    // PA13/PA14 are the SWD header, not side holes.
    variant: "STM32 Blue Pill (F103C8T6) header order",
    top: ["VBAT", "PC13", "PC14", "PC15", ...seq("PA", 0, 7), "PB0", "PB1", "PB10", "PB11", "NRST", "3.3V", "GND", "GND2"],
    bottom: ["PB12", "PB13", "PB14", "PB15", "PA8", "PA9", "PA10", "PA11", "PA12", "PA15", "PB3", "PB4", "PB5", "PB6", "PB7", "PB8", "PB9", "5V", "GND3", "3.3V2"],
    digital: ["PA8", "PA9", "PA10", "PA11", "PA12", "PA15", "PB3", "PB4", "PB5", "PB6", "PB7", "PB8", "PB9", "PB12", "PB13", "PB14"],
    analog: ["PA0", "PA1", "PA2", "PA3", "PA4", "PA5", "PA6", "PA7"],
    pwm: [0, 1, 2, 6, 7, 8, 9, 10, 11], logicVolts: 3.3, adcBits: 12, inputOnly: [],
    i2c: { sda: "PB7", scl: "PB6" },
  },
  teensy_board: {
    // Teensy 4.0 edge holes: left GND 0…12; right VIN AGND 3.3V 23…13.
    variant: "Teensy 4.0 edge header order",
    top: ["GND", ...seq("", 0, 12)],
    bottom: ["VIN", "AGND", "3.3V", ...seq("", 13, 23).reverse()],
    digital: seq("", 0, 23), analog: seq("", 14, 23),
    pwm: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 22, 23],
    logicVolts: 3.3, adcBits: 10, inputOnly: [],
    i2c: { sda: "18", scl: "19" },
  },
  // Raspberry Pi 40-pin header (modelled pins): GPIO2–GPIO27 + 3.3V/5V/GND.
  // Sketch/Python index = GPIO number - 2. No analog pins at all.
  raspberry_pi_4: {
    // 40-pin header whole: odd row 3.3V GPIO2 GPIO3 GPIO4 GND GPIO17
    // GPIO27 GPIO22 3.3V GPIO10 GPIO9 GPIO11 GND GPIO0 GPIO5 GPIO6
    // GPIO13 GPIO19 GPIO26 GND; even row 5V 5V GND GPIO14 GPIO15
    // GPIO18 GND GPIO23 GPIO24 GND GPIO25 GPIO8 GPIO7 GPIO1 GND
    // GPIO12 GND GPIO16 GPIO20 GPIO21.
    variant: "Raspberry Pi 40-pin GPIO header order",
    top: ["3.3V", "GPIO2", "GPIO3", "GPIO4", "GND", "GPIO17", "GPIO27", "GPIO22", "3.3V2", "GPIO10", "GPIO9", "GPIO11", "GND2", "GPIO0", "GPIO5", "GPIO6", "GPIO13", "GPIO19", "GPIO26", "GND3"],
    bottom: ["5V", "5V2", "GND4", "GPIO14", "GPIO15", "GPIO18", "GND5", "GPIO23", "GPIO24", "GND6", "GPIO25", "GPIO8", "GPIO7", "GPIO1", "GND7", "GPIO12", "GND8", "GPIO16", "GPIO20", "GPIO21"],
    digital: seq("GPIO", 2, 27), analog: [],
    pwm: [10, 11, 16, 17], logicVolts: 3.3, adcBits: 0, inputOnly: [],
    i2c: { sda: "GPIO2", scl: "GPIO3" },
  },
  raspberry_pi_5: {
    // 40-pin header whole: odd row 3.3V GPIO2 GPIO3 GPIO4 GND GPIO17
    // GPIO27 GPIO22 3.3V GPIO10 GPIO9 GPIO11 GND GPIO0 GPIO5 GPIO6
    // GPIO13 GPIO19 GPIO26 GND; even row 5V 5V GND GPIO14 GPIO15
    // GPIO18 GND GPIO23 GPIO24 GND GPIO25 GPIO8 GPIO7 GPIO1 GND
    // GPIO12 GND GPIO16 GPIO20 GPIO21.
    variant: "Raspberry Pi 40-pin GPIO header order",
    top: ["3.3V", "GPIO2", "GPIO3", "GPIO4", "GND", "GPIO17", "GPIO27", "GPIO22", "3.3V2", "GPIO10", "GPIO9", "GPIO11", "GND2", "GPIO0", "GPIO5", "GPIO6", "GPIO13", "GPIO19", "GPIO26", "GND3"],
    bottom: ["5V", "5V2", "GND4", "GPIO14", "GPIO15", "GPIO18", "GND5", "GPIO23", "GPIO24", "GND6", "GPIO25", "GPIO8", "GPIO7", "GPIO1", "GND7", "GPIO12", "GND8", "GPIO16", "GPIO20", "GPIO21"],
    digital: seq("GPIO", 2, 27), analog: [],
    pwm: [10, 11, 16, 17], logicVolts: 3.3, adcBits: 0, inputOnly: [],
    i2c: { sda: "GPIO2", scl: "GPIO3" },
  },
  esp8266_wifi: {
    // NodeMCU V1.0/V2 (Amica) 30-pin, whole: left A0 RSV RSV SD3 SD2
    // SD1 CMD SD0 CLK GND 3V3 EN RST GND VIN; right D0 D1 D2 D3 D4
    // 3V3 GND D5 D6 D7 D8 RX TX GND 3V3. SD/CMD/CLK are flash wires
    // and RSV is reserved — real holes, never usable GPIO, never
    // required in Checks. D-numbers are the silkscreen (D1=GPIO5,
    // D2=GPIO4, D4=GPIO2 in code constants).
    variant: "ESP8266 NodeMCU V1.0/V2 (Amica) 30-pin header order",
    top: ["A0", "RSV", "RSV2", "SD3", "SD2", "SD1", "CMD", "SD0", "CLK", "GND", "3V3", "EN", "RST", "GND2", "VIN"],
    bottom: ["D0", "D1", "D2", "D3", "D4", "3V3_2", "GND3", "D5", "D6", "D7", "D8", "RX", "TX", "GND4", "3V3_3"],
    digital: ["D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8"],
    analog: ["A0"],
    pwm: [0, 1, 2, 3, 4, 5, 6, 7, 8], logicVolts: 3.3, adcBits: 10, inputOnly: [],
    i2c: { sda: "D2", scl: "D1" },
  },
};
// Orientation truth (boss screenshot 2026-12-20 19:15, compared with
// web pinout photos): portrait boards are drawn USB/antenna-end LEFT,
// which is the published portrait board rotated 90° CCW. A rotation
// is not a mirror: the published RIGHT header becomes the TOP row
// reading right-to-left, and the LEFT header becomes the BOTTOM row
// reading right-to-left. Layouts above list published left/right
// rows top-to-bottom; rotate them here so every hole sits where the
// web photo puts it. Uno/Mega/Pi are landscape-native, unchanged.
// Micro proof (USB left): top L->R MOSI SS D1 D0 RESET GND D2 D3 D4
// D5 D6 D7 D8 D9 D10 D11 D12; bottom L->R SCK MISO VIN GND RESET 5V
// NC NC A5 A4 A3 A2 A1 A0 AREF 3V3 D13. Uno proof (USB left): top
// SCL SDA AREF GND D13..D0; bottom NC IOREF RESET 3.3V 5V GND GND
// VIN A0..A5 (both GND holes present).
for (const t of ["arduino_nano", "arduino_micro", "esp32", "esp32_s3_board",
  "raspberry_pi_pico", "stm32_bluepill", "teensy_board", "esp8266_wifi"] as CompType[]) {
  const layout = BOARD_LAYOUTS[t];
  if (!layout) continue;
  const leftRow = layout.top;
  const rightRow = layout.bottom;
  layout.top = [...rightRow].reverse();
  layout.bottom = [...leftRow].reverse();
}
export function boardLayout(type: CompType): BoardLayout | null {
  return BOARD_LAYOUTS[type] ?? null;
}
/** Every real header hole of a board, in physical edge order. */
export function boardPins(layout: BoardLayout): string[] {
  return [...layout.top, ...layout.bottom, ...(layout.right ?? [])];
}
const POWER_LOGICAL: Record<string, string> = {
  "5V": "5V", "5V2": "5V", VIN: "VIN", VSYS: "5V", VBUS: "5V", VCC: "5V", IOREF: "IOREF",
  "3.3V": "3.3V", "3.3V2": "3.3V", "3V3": "3.3V", "3V3_2": "3.3V", "3V3_3": "3.3V", RST: "RESET",
  GND: "GND", GND2: "GND", GND3: "GND", GND4: "GND", GND5: "GND",
  GND6: "GND", GND7: "GND", GND8: "GND", AGND: "GND",
  RESET2: "RESET",
};
/** Native board pin -> logical role (D9 / A0 / 5V / 3.3V / GND). */
export function logicalBoardPin(type: CompType, pin: string): string {
  const layout = BOARD_LAYOUTS[type];
  if (!layout) return pin;
  // NodeMCU silkscreen ids (D0–D8, RX, TX) are the canonical names
  // lessons/Mentor/BOM use; only duplicate power holes fold to one net.
  if (type === "esp8266_wifi") return POWER_LOGICAL[pin] ?? pin;
  if (POWER_LOGICAL[pin]) return POWER_LOGICAL[pin] ?? pin;
  // Duplicate I2C header holes are the same electrical pins.
  if (pin === "SDA") return logicalBoardPin(type, layout.i2c.sda);
  if (pin === "SCL") return logicalBoardPin(type, layout.i2c.scl);
  const ai = layout.analog.indexOf(pin);
  const di = layout.digital.indexOf(pin);
  // Analog-capable pins keep their A-role when the sketch reads them;
  // digital role wins for pins that are primarily digital (Uno A4/A5 I2C).
  if (ai >= 0 && (di < 0 || type === "esp32" || type === "raspberry_pi_pico" || type === "stm32_bluepill" || type === "attiny85_board" || type === "arduino_micro")) {
    return `A${ai}`;
  }
  if (di >= 0) return `D${di}`;
  if (ai >= 0) return `A${ai}`;
  return pin;
}
/** Logical role -> native board pin (for quick-connect / migration). */
export function nativeBoardPin(type: CompType, logical: string): string {
  const layout = BOARD_LAYOUTS[type];
  if (!layout) return logical;
  if (logical === "5V") return boardPins(layout).find((p) => p === "5V") ?? boardPins(layout).find((p) => POWER_LOGICAL[p] === "5V") ?? "5V";
  if (logical === "3.3V") return boardPins(layout).find((p) => POWER_LOGICAL[p] === "3.3V") ?? "3.3V";
  if (logical === "GND") return "GND";
  if (logical.startsWith("A")) return layout.analog[Number(logical.slice(1))] ?? logical;
  if (logical.startsWith("D")) return layout.digital[Number(logical.slice(1))] ?? logical;
  return logical;
}
export function isBoardSignalPin(type: CompType, pin: string): boolean {
  const layout = BOARD_LAYOUTS[type];
  if (!layout) return pin.startsWith("D") || pin.startsWith("A");
  return layout.digital.includes(pin) || layout.analog.includes(pin);
}
/** Rewrite old shared D/A/5V/3.3V wire endpoints on board comps to the
 *  board's native pin names. Idempotent; non-board pins untouched. */
/** Stable pin identity: known old/alias names for a part type map to
 *  the one canonical pin id. Display names may change; wire endpoints
 *  migrate by this table, never dangle (pin-truth law 2026-12-20). */
export function canonicalPinId(type: CompType, pin: string): string {
  const pins = pinDefs(type);
  if (pins.includes(pin)) return pin;
  const perType = PIN_ALIASES[type]?.[pin];
  if (perType && pins.includes(perType)) return perType;
  const alias: Record<string, string> = {
    "3V3": "3.3V", "3.3V": "3V3", VCC: "3V3", "+": "anode", "-": "cathode",
    "−": "cathode", SI: "MOSI", SO: "MISO", RST: "RESET", RESET: "RST",
  };
  if (type === "breadboard") {
    if (pin === "+") return "+1";
    if (pin === "-" || pin === "−") return "-1";
  }
  if (type === "led" || type.startsWith("diode")) {
    if (pin === "+" || pin === "A") return "anode";
    if (pin === "-" || pin === "−" || pin === "K" || pin === "B") return "cathode";
  }
  if (pin === "GND2" && pins.includes("GND")) return "GND";
  if (type === "brushless_motor") {
    if (pin === "GND") return "U";
    if (pin === "VCC") return "V";
    if (pin === "SIG") return "W";
  }
  if (type === "thermocouple_max6675" && pin === "MISO") return "SO";
  if (type === "esc_30a") {
    if (pin === "OUT+") return "U";
    if (pin === "OUT-") return "V";
  }
  if (pins.includes("A") && pins.includes("B")) {
    if (pin === "1") return "A";
    if (pin === "2") return "B";
  }
  // Board logical names (D9/A0/5V) and ESP32 D-number silkscreen.
  if (BOARD_LAYOUTS[type]) {
    // ESP32 D<n> is the sketch/logical number (digital[n]); the native
    // hole is named GPIO<n> explicitly. Mapping D5->GPIO5 broke code
    // truth (code pin 5 drives digital[5]=GPIO19, not GPIO5).
    if (pin === "VP") return "GPIO36";
    if (pin === "VN") return "GPIO39";
    if (pin === "TX0") return "GPIO1";
    if (pin === "RX0") return "GPIO3";
    if (pin === "TX2") return "GPIO17";
    if (pin === "RX2") return "GPIO16";
    const native = nativeBoardPin(type, pin);
    if (pins.includes(native)) return native;
  }
  const mapped = alias[pin];
  if (mapped && pins.includes(mapped)) return mapped;
  return pin;
}

export function migrateProjectPins<T extends { components: Comp[]; wires: Wire[] }>(project: T): T {
  const byId = new Map(project.components.map((c) => [c.id, c]));
  let changed = false;
  const wires = project.wires.map((w) => {
    const fix = (end: { comp: string; pin: string }) => {
      const comp = byId.get(end.comp);
      if (!comp) return end;
      const mapped = canonicalPinId(comp.type, end.pin);
      if (mapped !== end.pin) changed = true;
      return mapped === end.pin ? end : { ...end, pin: mapped };
    };
    return { ...w, from: fix(w.from), to: fix(w.to) };
  });
  return changed ? { ...project, wires } : project;
}


/** Named real-module pinouts (pin-truth build 2026-12-20 evening):
 *  every former generic VCC/OUT/GND, VCC/GND/SDA/SCL and VCC/TX/RX/GND
 *  model now carries ONE named part's real header pins in physical
 *  order, from the 50-lane masters + Google/web verification files
 *  (~/workspace/kriyaavid/space-pin-truth-all/). Optional real pins
 *  (interrupt/address/regulator-out/NC) are present and labelled;
 *  Checks exempts only pins that may truly float. */
export const NAMED_PINOUTS: Partial<Record<CompType, string[]>> = {
  potentiometer: ["A", "WIPER", "B"], // end-wiper-end, no VCC/GND silk
  slide_potentiometer: ["A", "WIPER", "B"],
  trimmer_potentiometer: ["A", "WIPER", "B"],
  pir_sensor: ["VCC", "OUT", "GND"], // HC-SR501 header silk
  ir_sensor: ["VCC", "GND", "OUT"], // FC-51/HW-201, OUT LOW = obstacle
  ldr: ["VCC", "GND", "DO", "AO"], // LDR comparator module (bare LDR is 2 legs)
  temp_humidity: ["VCC", "DATA", "GND"], // DHT22/AM2302 module
  soil_moisture: ["VCC", "GND", "DO", "AO"], // FC-28/YL-69 LM393 board
  water_level: ["S", "+", "-"], // HW-038 silk S + -
  rain_sensor: ["VCC", "GND", "DO", "AO"], // FC-37/YL-83/MH-RD kit board
  flame_smoke: ["AO", "GND", "+", "DO"], // KY-026 silk AO G + DO
  sound_sensor: ["VCC", "GND", "GAIN", "OUT", "AR"], // MAX9814 breakout
  touch_sensor: ["VIN", "GND", "SCL", "SDA", "IRQ", "ADDR"], // MPR121 breakout
  keypad: ["VCC", "GND", "SCL", "SDO"], // TTP229 16-key, 2-wire serial, NOT I2C
  imu: ["VIN", "3VO", "GND", "SCL", "SDA", "RST", "INT", "ADR", "PS0", "PS1"], // BNO055 breakout, 3VO is regulator OUT
  lidar: ["GND", "+5V", "RXD", "TXD"], // Benewake TFmini-S cable order
  current_sensor: ["VCC", "OUT", "GND", "IP+", "IP-"], // ACS712 header + screw terminals
  lm35: ["VS", "VOUT", "GND"], // LM35 TO-92 flat face
  hall_sensor: ["VCC", "GND", "OUT"], // A3144 TO-92 flat face (GND middle)
  dust_sensor: ["V-LED", "LED-GND", "LED", "S-GND", "Vo", "VCC"], // Sharp GP2Y1010AU0F connector
  uv_sensor: ["SIG", "GND", "VCC"], // GUVA-S12SD CJMCU module
  tcrt5000_line: ["VCC", "GND", "DO", "AO"], // TCRT5000 LM393 module
  water_flow_yfs201: ["VCC", "OUT", "GND"], // YF-S201 red/yellow/black
  tmp36_temp: ["VS", "VOUT", "GND"], // TMP36 TO-92 flat face
  pir_hcsr505: ["VCC", "OUT", "GND"], // HC-SR505 mini PIR
  microwave_rcwl0516: ["3V3", "GND", "OUT", "VIN", "CDS"], // RCWL-0516, 3V3 is regulator OUT
  knock_sensor: ["S", "+", "-"], // KY-031 silk S + -
  gsr_sensor: ["SIG", "NC", "VCC", "GND"], // Grove GSR connector
  wind_speed_sensor: ["VCC", "OUT", "GND"], // WH-SP-WS01 cup anemometer pulse out
  break_beam_sensor: ["VCC", "OUT", "GND"], // 3mm IR break-beam receiver side
  capacitive_button: ["SIG", "VCC", "GND"], // TTP223 LED-ring touch button
  vibration_sensor_sw420: ["VCC", "GND", "DO"], // SW-420 LM393 module order
  camera_module: ["3V3", "GND", "SIOC", "SIOD", "VSYNC", "HREF", "PCLK", "XCLK",
    "D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0", "RESET", "PWDN"], // OV7670 18-pin DVP+SCCB, 3.3V only
  tft_display: ["VCC", "GND", "CS", "RESET", "DC", "SDI", "SCK", "LED", "SDO",
    "T_CLK", "T_CS", "T_DIN", "T_DO", "T_IRQ"], // ILI9341 red 14-pin SPI module + touch
  max30102_spo2: ["VIN", "SDA", "SCL", "GND", "GND2", "RD", "IRD", "INT"], // MH-ET MAX30102, RD/IRD unconnected pads
  tsl2561_lux: ["VIN", "3Vo", "GND", "ADDR", "INT", "SDA", "SCL"], // TSL2561 regulated breakout, 3Vo is OUT
  sht31_temp_humidity: ["VIN", "GND", "SCL", "SDA", "ADR", "RST", "ALR"], // SHT31-D breakout
  tcs34725_color: ["LED", "INT", "SDA", "SCL", "3V3", "GND", "VIN"], // TCS34725 breakout, 3V3 is regulator OUT
  sgp30_air: ["VIN", "1V8", "GND", "SCL", "SDA"], // SGP30 breakout, 1V8 is regulator OUT
  veml7700_lux: ["VIN", "3Vo", "GND", "SCL", "SDA"], // VEML7700 breakout, 3Vo is OUT
  ads1115_adc: ["VDD", "GND", "SCL", "SDA", "ADDR", "ALRT", "A0", "A1", "A2", "A3"], // ADS1115 breakout header
  accel_adxl345: ["GND", "VCC", "CS", "INT1", "INT2", "SDO", "SDA", "SCL"], // GY-291, GND first is real
  eeprom_at24c32: ["A0", "A1", "A2", "GND", "SDA", "SCL", "WP", "VCC"], // AT24C32 DIP-8 pin order
  dac_mcp4725: ["VCC", "GND", "SCL", "SDA", "OUT"], // GY-4725 module header
  mlx90614_ir_thermometer: ["VIN", "GND", "SCL", "SDA"], // GY-906 module
  gps_module: ["VCC", "GND", "TX", "RX", "PPS"], // NEO-M8N 5-pin breakout (orders vary, silk governs)
  lora_module: ["M0", "M1", "RXD", "TXD", "AUX", "VCC", "GND"], // EBYTE E32 UART LoRa header
  bluetooth_module: ["GND", "VCC", "RXD", "TXD"], // HC-06 4-pin slave breakout silk
  gsm_module: ["NET", "VCC", "RST", "RXD", "TXD", "GND"], // SIM800L red breakout, VCC 3.4-4.4V never 5V
  co2_sensor: ["NC", "TX", "RX", "VIN", "GND", "NC2", "Vo"], // MH-Z19B front connector
  fingerprint_sensor: ["VCC", "GND", "TXD", "RXD", "TOUCH", "3V3"], // R307 6-wire cable
  pm25_pms5003: ["VCC", "GND", "SET", "RX", "TX", "RST", "NC", "NC2"], // PMS5003 connector 1-8
  bluetooth_hm10: ["STATE", "RXD", "TXD", "GND", "VCC", "BRK"], // HM-10 BLE 6-pin breakout, BRK not EN
  seven_segment: ["e", "d", "COM", "c", "dp", "b", "a", "COM2", "f", "g"], // bare digit DIP pins 1-10, COM x2 one net
  led_bar_graph: ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10",
    "K10", "K9", "K8", "K7", "K6", "K5", "K4", "K3", "K2", "K1"], // 10-seg bar DIP-20
  opamp_lm358: ["OUT1", "IN1-", "IN1+", "GND", "IN2+", "IN2-", "OUT2", "VCC"], // LM358 DIP-8
  ic_74hc165: ["SH/LD", "CLK", "E", "F", "G", "H", "QH_N", "GND", "QH", "SER", "CLK_INH", "A", "B", "C", "D", "VCC"], // 74HC165 DIP-16
  ic_74hc08_and: ["1A", "1B", "1Y", "2A", "2B", "2Y", "GND", "3Y", "3A", "3B", "4Y", "4A", "4B", "VCC"], // 74HC08 DIP-14
  ic_74hc04_not: ["1A", "1Y", "2A", "2Y", "3A", "3Y", "GND", "4Y", "4A", "5Y", "5A", "6Y", "6A", "VCC"], // 74HC04 DIP-14
  ic_cd4017_counter: ["Q5", "Q1", "Q0", "Q2", "Q6", "Q7", "Q3", "GND", "Q8", "Q4", "Q9", "CO", "CLK_EN", "CLK", "RST", "VCC"], // CD4017 DIP-16
  dip_switch: ["1", "2", "3", "4", "5", "6", "7", "8", "16", "15", "14", "13", "12", "11", "10", "9"], // 8-way DIP, pairs 1-16..8-9
  rs485_max485: ["VCC", "GND", "DI", "RO", "DE", "RE", "A", "B"], // MAX485 module header + A/B bus terminals
  // Arena remaining-17 pass (2026-12-20): silkscreen names, full sets.
  joystick: ["GND", "+5V", "VRx", "VRy", "SW"], // KY-023 silk order
  capacitive_soil_v2: ["GND", "VCC", "AOUT"], // v1.2 PH2.0 silk
  can_mcp2515: ["VCC", "GND", "SCK", "MOSI", "MISO", "CS", "INT", "CANH", "CANL"], // MCP2515+TJA1050 module + CAN bus terminals
  sd_card_module: ["GND", "VCC", "MISO", "MOSI", "SCK", "CS"], // microSD SPI module header order
  tcs3200: ["S0", "S1", "S2", "S3", "OUT", "LED", "VCC", "GND"], // GY-31 header
  motor_driver_l298n: ["ENA", "IN1", "IN2", "IN3", "IN4", "ENB", "OUT1", "OUT2", "12V", "GND", "5V", "OUT3", "OUT4"], // red L298N module, 12V screw terminal silk
  motor_driver_a4988: ["EN", "MS1", "MS2", "MS3", "RST", "SLP", "STEP", "DIR", "VMOT", "GND", "1A", "1B", "2A", "2B", "GND2"], // A4988 carrier, VMOT motor supply
  motor_driver_tb6612: ["VM", "VCC", "GND", "AIN1", "AIN2", "PWMA", "BIN1", "BIN2", "PWMB", "STBY", "AO1", "AO2", "BO1", "BO2", "GND2"], // TB6612FNG breakout, VM motor supply + VCC logic
  mosfet_module_irf520: ["SIG", "VCC", "GND", "VIN+", "VIN-", "OUT+", "OUT-"], // IRF520 module header + load terminals
  mcp3008_adc: ["CH0", "CH1", "CH2", "CH3", "CH4", "CH5", "CH6", "CH7", "DGND", "CS", "DIN", "DOUT", "CLK", "AGND", "VREF", "VDD"], // MCP3008 DIP-16 pin order
};
/** Old generic pin names -> the named part's real pin, per type.
 *  Saved projects and catalogue builders migrate through this table;
 *  a wire never dangles because a fake name was retired. */
export const PIN_ALIASES: Partial<Record<CompType, Record<string, string>>> = {
  potentiometer: { VCC: "A", OUT: "WIPER", GND: "B" },
  slide_potentiometer: { VCC: "A", OUT: "WIPER", GND: "B" },
  trimmer_potentiometer: { VCC: "A", OUT: "WIPER", GND: "B" },
  ldr: { OUT: "AO" }, soil_moisture: { OUT: "AO" }, rain_sensor: { OUT: "AO" },
  tcrt5000_line: { OUT: "AO" }, flame_smoke: { OUT: "AO", VCC: "+" },
  temp_humidity: { OUT: "DATA" },
  water_level: { OUT: "S", VCC: "+", GND: "-" }, knock_sensor: { OUT: "S", VCC: "+", GND: "-" },
  touch_sensor: { VCC: "VIN", OUT: "IRQ" },
  keypad: { OUT: "SDO" },
  imu: { VCC: "VIN", OUT: "INT" },
  lidar: { VCC: "+5V", OUT: "TXD", TX: "TXD", RX: "RXD" },
  lm35: { VCC: "VS", OUT: "VOUT" }, tmp36_temp: { VCC: "VS", OUT: "VOUT" },
  dust_sensor: { OUT: "Vo", GND: "S-GND" },
  uv_sensor: { OUT: "SIG" }, gsr_sensor: { OUT: "SIG" }, capacitive_button: { OUT: "SIG" },
  microwave_rcwl0516: { VCC: "VIN" },
  camera_module: { VCC: "3V3", SCL: "SIOC", SDA: "SIOD" },
  tft_display: { SDA: "SDI", SCL: "SCK" },
  max30102_spo2: { VCC: "VIN" }, tsl2561_lux: { VCC: "VIN" },
  sht31_temp_humidity: { VCC: "VIN" }, tcs34725_color: { VCC: "VIN" },
  sgp30_air: { VCC: "VIN" }, veml7700_lux: { VCC: "VIN" },
  ads1115_adc: { VCC: "VDD" }, mlx90614_ir_thermometer: { VCC: "VIN" },
  lora_module: { TX: "TXD", RX: "RXD" },
  bluetooth_module: { TX: "TXD", RX: "RXD" },
  gsm_module: { TX: "TXD", RX: "RXD" },
  co2_sensor: { VCC: "VIN" },
  fingerprint_sensor: { TX: "TXD", RX: "RXD" },
  bluetooth_hm10: { TX: "TXD", RX: "RXD" },
  seven_segment: { SIG: "a", GND: "COM" },
  led_bar_graph: { SIG: "A1", GND: "K1" },
  opamp_lm358: { "IN+": "IN1+", "IN-": "IN1-", OUT: "OUT1" },
  ic_74hc165: { DATA: "QH", LOAD: "SH/LD" },
  ic_74hc08_and: { A1: "1A", B1: "1B", Y1: "1Y" },
  ic_74hc04_not: { A1: "1A", Y1: "1Y" },
  joystick: { VCC: "+5V", X: "VRx", Y: "VRy" },
  capacitive_soil_v2: { OUT: "AOUT" },
  motor_driver_l298n: { VCC: "12V" },
  motor_driver_a4988: { VCC: "VMOT" },
  mosfet_module_irf520: { GND2: "VIN-" },
  mcp3008_adc: { VCC: "VDD", GND: "DGND" },
};

export function pinDefs(type: CompType): string[] {
  const named = NAMED_PINOUTS[type];
  if (named) return [...named];
  switch (type) {
    case "arduino_uno":
    case "arduino_nano":
    case "arduino_mega":
    case "arduino_micro":
    case "attiny85_board":
    case "raspberry_pi_pico":
    case "stm32_bluepill":
    case "teensy_board":
    case "esp32_s3_board":
    case "raspberry_pi_4":
    case "raspberry_pi_5":
    case "esp8266_wifi":
    case "esp32": {
      const layout = BOARD_LAYOUTS[type];
      return layout ? boardPins(layout) : [];
    }
    case "breadboard": {
      const pins: string[] = [];
      for (let i = 1; i <= 15; i++) pins.push(`+${i}`);
      for (let i = 1; i <= 15; i++) pins.push(`-${i}`);
      for (let r = 1; r <= 15; r++) {
        for (const c of ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]) pins.push(`${r}${c}`);
      }
      return pins;
    }
    case "led":
      return ["anode", "cathode"];
    case "resistor":
      return ["A", "B"];
    case "pushbutton":
      return ["A", "B"];
    case "potentiometer":
      return ["VCC", "OUT", "GND"];
    case "ultrasonic_hcsr04":
      return ["VCC", "TRIG", "ECHO", "GND"];
    case "oled_ssd1306":
      return ["GND", "VCC", "SCL", "SDA"]; // most-common generic header; power-swapped batches exist — read silkscreen
    case "buzzer":
      return ["+", "-"];
    case "servo":
      return ["GND", "VCC", "SIG"];
    case "battery":
    case "solar_panel":
    case "speaker":
    case "dc_motor":
    case "water_pump":
    case "fan":
      return ["+", "-"];
    case "rgb_led":
      return ["R", "GND", "G", "B"]; // common leg second, as drawn
    case "capacitor":
    case "switch":
      return ["A", "B"];
    case "motor_driver":
      return ["IN1", "IN2", "IN3", "IN4", "VCC", "GND", "GND2", "OUT1", "OUT2", "OUT3", "OUT4"];
    case "relay":
      return ["SIG", "VCC", "GND", "COM", "NO", "NC"];
    case "joystick": // KY-023 silk order GND +5V VRx VRy SW (ids VCC/X/Y)
      return ["GND", "VCC", "X", "Y", "SW"];
    case "lcd": // PCF8574 I2C backpack header order GND VCC SDA SCL
      return ["GND", "VCC", "SDA", "SCL"];
    case "seven_segment":
      return ["GND", "VCC", "SIG"];
    case "gps_module":
    case "lora_module":
    case "bluetooth_module":
    case "gsm_module":
    case "smartphone":
      return ["VCC", "TX", "RX", "GND"];
    // --- +50 realistic components: real pin names/order ---
    case "dht11": // bare DHT grille-facing VCC DATA NC GND (3-pin module order varies by maker)
      return ["VCC", "DATA", "NC", "GND"];
    case "ds18b20": // TO-92 flat face 1 GND 2 DQ(DATA id) 3 VDD(VCC id)
      return ["GND", "DATA", "VCC"];
    case "lm35":
    case "hall_sensor":
    case "dust_sensor":
    case "uv_sensor":
    case "tcrt5000_line":
      return ["VCC", "OUT", "GND"];
    case "ntc_thermistor":
    case "flex_sensor":
    case "force_sensor_fsr":
    case "tilt_switch":
    case "reed_switch":
      return ["A", "B"];
    case "mq2_gas":
    case "mq135_air":
      return ["VCC", "GND", "DO", "AO"]; // blue MQ module order VCC GND DO AO
    case "vibration_sensor_sw420":
      return ["VCC", "DO", "GND"];
    case "rotary_encoder":
      return ["CLK", "DT", "SW", "VCC", "GND"];
    case "keypad_4x4":
      return ["R1", "R2", "R3", "R4", "C1", "C2", "C3", "C4"];
    case "rfid_rc522": // printed order SDA(=SPI CS, not I2C) SCK MOSI MISO IRQ GND RST 3.3V; 3.3V only
      return ["SDA", "SCK", "MOSI", "MISO", "IRQ", "GND", "RST", "3V3"];
    case "rtc_ds3231": // ZS-042 header 32K SQW SCL SDA VCC GND
      return ["32K", "SQW", "SCL", "SDA", "VCC", "GND"];
    case "camera_module":
    case "tft_display":
      return ["VCC", "GND", "SDA", "SCL"];
    case "bmp280": // GY-BMP280 6-pin silk: VCC GND SCL SDA CSB SDO
      return ["VCC", "GND", "SCL", "SDA", "CSB", "SDO"];
    case "mpu6050": // GY-521 8-pin silk: VCC GND SCL SDA XDA XCL AD0 INT
      return ["VCC", "GND", "SCL", "SDA", "XDA", "XCL", "AD0", "INT"];
    case "tcs3200": // GY-31 two rows VCC S3 S2 OUT GND / VCC S1 S0 LED GND (one VCC/GND modelled)
      return ["VCC", "S3", "S2", "OUT", "GND", "S1", "S0", "LED"];
    case "pulse_sensor":
      return ["VCC", "SIG", "GND"];
    case "stepper_motor":
      return ["IN1", "IN2", "IN3", "IN4", "VCC", "GND"];
    case "solenoid":
    case "vibration_motor":
    case "peltier_module":
    case "electromagnet":
      return ["+", "-"];
    case "neopixel_strip":
      return ["VCC", "DIN", "GND", "DOUT"];
    case "toggle_switch":
      return ["COM", "NO", "NC"];
    case "dip_switch":
      return ["1", "2", "3", "4", "5", "6", "7", "8"];
    case "ttp223_touch": // TTP223 module SIG(IO id) VCC GND, order varies — silk governs
      return ["IO", "VCC", "GND"];
    case "ir_receiver":
      return ["OUT", "GND", "VCC"];
    case "ir_transmitter_ky005":
      return ["GND", "VCC", "S"]; // KY-005 silkscreen order
    case "hc05_bluetooth":
      return ["EN", "VCC", "GND", "TXD", "RXD", "STATE"]; // HC-05 Classic 6-pin breakout
    case "diode_1n4007":
      return ["anode", "cathode"];
    case "transistor_2n2222":
      return ["E", "B", "C"];
    case "mosfet_irf540n":
      return ["G", "D", "S"];
    case "load_cell_hx711": // HX711 MCU-side VCC DT SCK GND (mirror view GND SCK DT VCC — silk governs); 2-wire, not I2C
      return ["VCC", "DT", "SCK", "GND"];
    case "co2_sensor":
    case "fingerprint_sensor":
      return ["VCC", "GND", "TX", "RX"];
    case "sd_card_module":
      return ["VCC", "GND", "MISO", "MOSI", "SCK", "CS"];
    case "shift_register_74hc595": // DIP-16 order Q1-Q7 GND Q7S MR# SHCP(CLOCK) STCP(LATCH) OE# DS(DATA) Q0 VCC
      return ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "GND", "Q7S", "MR", "CLOCK", "LATCH", "OE", "DATA", "Q0", "VCC"];
    case "timer_ne555": // DIP-8: 1 GND 2 TRIG 3 OUT 4 RESET 5 CTRL 6 THRESH 7 DIS 8 VCC
      return ["GND", "TRIG", "OUT", "RESET", "CTRL", "THRESH", "DIS", "VCC"];
    case "opamp_lm358":
      return ["VCC", "GND", "IN+", "IN-", "OUT"];
    case "voltage_regulator_7805":
      return ["IN", "GND", "OUT"];
    case "led_bar_graph":
      return ["GND", "VCC", "SIG"];
    case "led_matrix_8x8": // MAX7219 module IN header VCC GND DIN CS CLK (+ DOUT chain-out); chip SEG pins A=14 F=15 B=16 G=17 C=20 E=21 DP=22 D=23
      return ["VCC", "GND", "DIN", "CS", "CLK", "DOUT"];
    case "water_flow_yfs201":
      return ["VCC", "OUT", "GND"];
    case "motor_driver_l298n": // red module: ENA IN1 IN2 IN3 IN4 ENB control; OUT1/OUT2, 12V(VCC id) GND 5V screw, OUT3/OUT4; ONE GND hole
      return ["ENA", "IN1", "IN2", "IN3", "IN4", "ENB", "OUT1", "OUT2", "VCC", "GND", "5V", "OUT3", "OUT4"];
    case "max30102_spo2":
    case "tsl2561_lux":
      return ["VCC", "GND", "SCL", "SDA"];
    case "ina219_current": // GY-219 header VCC GND SCL SDA VIN- VIN+ (not isolated)
      return ["VCC", "GND", "SCL", "SDA", "VIN-", "VIN+"];
    case "apds9960_gesture": // VL GND VCC SDA SCL INT, 3.3V only unregulated
      return ["VL", "GND", "VCC", "SDA", "SCL", "INT"];
    case "sht31_temp_humidity": return ["VCC", "GND", "SDA", "SCL"];
    case "bme280_env": return ["VCC", "GND", "SCL", "SDA", "CSB", "SDO"]; // GY-BME280 6-pin silk
    case "vl53l0x_tof": return ["VCC", "GND", "SCL", "SDA", "GPIO1", "XSHUT"]; // GY-530 header
    case "tcs34725_color": return ["VCC", "GND", "SDA", "SCL"];
    case "sgp30_air": return ["VCC", "GND", "SDA", "SCL"];
    case "veml7700_lux": return ["VCC", "GND", "SDA", "SCL"];
    case "as7341_spectral": return ["VCC", "GND", "SCL", "SDA", "INT"]; // Adafruit VIN GND SCL SDA INT GPIO
    case "tmp36_temp": return ["VCC", "OUT", "GND"];
    case "thermocouple_max6675": return ["GND", "VCC", "SCK", "CS", "SO"]; // MAX6675 header GND VCC SCK CS SO; SPI read-only, no MOSI
    case "ads1115_adc": return ["VCC", "GND", "SDA", "SCL"];
    case "mcp3008_adc": return ["VCC", "GND", "CLK", "DOUT", "DIN", "CS"];
    case "ultrasonic_us100": return ["VCC", "TRIG", "ECHO", "GND"];
    case "ultrasonic_jsnsr04t": return ["VCC", "TRIG", "ECHO", "GND"];
    case "pir_hcsr505": return ["VCC", "OUT", "GND"];
    case "microwave_rcwl0516": return ["VCC", "OUT", "GND"];
    case "sound_ky038": return ["AO", "GND", "VCC", "DO"]; // KY-038 silk AO G + DO
    case "knock_sensor": return ["VCC", "OUT", "GND"];
    case "ecg_ad8232": return ["GND", "3V3", "OUTPUT", "LO+", "LO-"];
    case "gsr_sensor": return ["VCC", "OUT", "GND"];
    case "alcohol_mq3": return ["VCC", "GND", "DO", "AO"]; // blue MQ module order VCC GND DO AO
    case "methane_mq4": return ["VCC", "GND", "DO", "AO"]; // blue MQ module order VCC GND DO AO
    case "pm25_pms5003": return ["VCC", "GND", "TX", "RX"];
    case "wind_speed_sensor": return ["VCC", "OUT", "GND"];
    case "compass_hmc5883l": return ["VCC", "GND", "SCL", "SDA", "DRDY"]; // GY-271 header; QMC clone is 0x0D not HMC 0x1E
    case "accel_adxl345": return ["VCC", "GND", "SDA", "SCL"];
    case "capacitive_soil_v2": return ["GND", "VCC", "OUT"]; // v1.2 PH2.0 order GND VCC AOUT (OUT id)
    case "photodiode_sensor": return ["A", "B"];
    case "break_beam_sensor": return ["VCC", "OUT", "GND"];
    case "traffic_light_module": return ["GND", "R", "Y", "G"];
    case "led_ring_12": return ["VCC", "DIN", "GND", "DOUT"];
    case "led_ring_16": return ["VCC", "DIN", "GND", "DOUT"];
    case "led_strip_sk6812": return ["VCC", "DIN", "GND", "DOUT"];
    case "oled_sh1106": return ["GND", "VCC", "SCL", "SDA"];
    case "lcd_20x4": return ["GND", "VCC", "SDA", "SCL"]; // PCF8574 backpack order
    case "epaper_29": return ["VCC", "GND", "DIN", "CLK", "CS", "DC", "RST", "BUSY"]; // Waveshare 8-pin SPI order (9-pin adds PWR)
    case "tft_st7735": return ["GND", "VCC", "SCK", "SDA", "RST", "DC", "CS", "BLK"]; // generic ST7735 GND VCC SCL SDA RES DC CS BLK; SDA/SCL are SPI, never I2C
    case "seven_seg_4digit": return ["CLK", "DIO", "VCC", "GND"]; // TM1637 common header CLK DIO VCC GND; custom 2-wire, not I2C
    case "dot_matrix_4x": return ["VCC", "GND", "DIN", "CS", "CLK", "DOUT"]; // MAX7219 module header + chain-out
    case "dc_gear_motor": return ["+", "-"];
    case "stepper_nema17": return ["A+", "A-", "B+", "B-"];
    case "servo_mg996r": return ["GND", "VCC", "SIG"];
    case "servo_fs90r": return ["GND", "VCC", "SIG"];
    case "brushless_motor": return ["U", "V", "W"]; // 3 phase wires, no +/−/GND/SIG — ESC drives all three
    case "esc_30a": return ["GND", "VCC", "SIG", "BAT+", "BAT-", "U", "V", "W"]; // servo lead GND/BEC-5V/SIG, battery leads, 3 phase out
    case "water_pump_12v": return ["+", "-"];
    case "air_pump": return ["+", "-"];
    case "peristaltic_pump": return ["+", "-"];
    case "relay_2channel": return ["VCC", "GND", "IN1", "IN2", "COM1", "NO1", "NC1", "COM2", "NO2", "NC2"];
    case "relay_4channel": return ["VCC", "GND", "IN1", "IN2", "IN3", "IN4", "COM1", "NO1", "NC1", "COM2", "NO2", "NC2", "COM3", "NO3", "NC3", "COM4", "NO4", "NC4"];
    case "mosfet_module_irf520": return ["SIG", "VCC", "GND", "GND2", "OUT+", "OUT-"];
    case "motor_driver_tb6612": return ["VCC", "GND", "AIN1", "AIN2", "PWMA", "BIN1", "BIN2", "PWMB", "STBY", "GND2", "AO1", "AO2", "BO1", "BO2"];
    case "motor_driver_a4988": return ["EN", "MS1", "MS2", "MS3", "RST", "SLP", "STEP", "DIR", "VCC", "GND", "1A", "1B", "2A", "2B", "GND2"]; // carrier logic EN MS1-3 RST SLP STEP DIR; VMOT(VCC id)/VDD grounds; no FLT (that is DRV8825)
    case "arcade_button": return ["A", "B"];
    case "limit_switch": return ["A", "B"];
    case "microswitch": return ["COM", "NO", "NC"];
    case "float_switch": return ["A", "B"];
    case "magnetic_door_sensor": return ["A", "B"];
    case "slide_potentiometer": return ["VCC", "OUT", "GND"];
    case "trimmer_potentiometer": return ["VCC", "OUT", "GND"];
    case "rotary_switch": return ["COM", "1", "2", "3", "4"];
    case "membrane_keypad_4x3": return ["R1", "R2", "R3", "R4", "C1", "C2", "C3"];
    case "capacitive_button": return ["VCC", "OUT", "GND"];
    case "capacitor_ceramic_104": return ["A", "B"];
    case "capacitor_electrolytic_100uf": return ["+", "-"];
    case "inductor_10uh": return ["A", "B"];
    case "fuse_glass": return ["A", "B"];
    case "diode_1n4148": return ["anode", "cathode"];
    case "diode_zener_5v1": return ["anode", "cathode"];
    case "transistor_bc547": return ["C", "B", "E"]; // BC547 flat-face order C-B-E (PN2222A is E-B-C)
    case "transistor_tip120": return ["B", "C", "E"];
    case "mosfet_2n7000": return ["S", "G", "D"]; // TO-92 flat face L-R: S-G-D (BS170 is D-G-S)
    case "optocoupler_pc817": return ["A", "K", "C", "E"];
    case "regulator_ams1117_33": return ["GND", "OUT", "IN"]; // SOT-223: 1 GND, 2 OUT (tab=OUT), 3 IN — opposite of 7805
    case "buck_lm2596": return ["IN+", "IN-", "OUT+", "OUT-"];
    case "boost_mt3608": return ["IN+", "IN-", "OUT+", "OUT-"];
    case "tp4056_charger": return ["IN+", "IN-", "BAT+", "BAT-", "OUT+", "OUT-"];
    case "lipo_battery_37v": return ["+", "-"];
    case "aa_battery_pack": return ["+", "-"];
    case "nine_volt_battery": return ["+", "-"];
    case "usb_c_power_module": return ["+", "-"];
    case "ic_74hc165": return ["VCC", "GND", "CLK", "DATA", "LOAD"];
    case "ic_74hc08_and": return ["VCC", "GND", "A1", "B1", "Y1"];
    case "ic_74hc04_not": return ["VCC", "GND", "A1", "Y1"];
    case "ic_cd4017_counter": return ["VCC", "GND", "CLK", "RST", "Q0"];
    case "eeprom_at24c32": return ["VCC", "GND", "SDA", "SCL"];
    case "wifi_esp01": return ["GND", "GPIO2", "GPIO0", "RX", "TX", "CH_PD", "RST", "3V3"]; // ESP-01/01S 2x4 header, 3.3V only
    case "bluetooth_hm10": return ["VCC", "GND", "TX", "RX"];
    case "nrf24l01_radio": return ["GND", "VCC", "CE", "CSN", "SCK", "MOSI", "MISO", "IRQ"]; // 2x4 header pairs GND|VCC CE|CSN SCK|MOSI MISO|IRQ; VCC 3.3V only
    case "can_mcp2515": return ["VCC", "GND", "SCK", "MOSI", "MISO", "CS", "INT"];
    case "rs485_max485": return ["VCC", "GND", "DI", "RO", "DE", "RE"];
    case "dac_mcp4725": return ["VCC", "GND", "SDA", "SCL"];
    case "gps_neo6m": return ["VCC", "RX", "TX", "GND"]; // GY-NEO6M header VCC RX TX GND, cross TX/RX to host
    case "mlx90614_ir_thermometer": return ["VCC", "GND", "SDA", "SCL"];
    case "pca9685_servo_driver": return ["V+", "VCC", "SDA", "SCL", "OE", "GND", ...seq("CH", 0, 15)]; // header V+(servo rail, separate) VCC(logic) SDA SCL OE GND
    case "laser_module_ky008": return ["GND", "VCC", "SIG"];
    case "dfplayer_mini_mp3": return ["VCC", "RX", "TX", "DAC_R", "DAC_L", "SPK_1", "GND", "SPK_2", "GND2", "IO2", "IO1", "ADKEY2", "ADKEY1", "USB-", "USB+", "BUSY"]; // 16-pin DIP order; SPK_1/SPK_2 bridged amp, never GND
    default:
      // Unreachable for the 207 registry types (every type has a
      // named case/override above); kept as a safe fallback only.
      return ["VCC", "OUT", "GND"];
  }
}

/** Local pin offset [x, z] from the component centre, in bench units. */
/** Student-facing pin silk. Duplicate ground holes keep unique
 *  internal ids (GND/GND2) for wiring, but both read simply "GND"
 *  beside the pin — tiny, colourful, no background, no fake GND2
 *  silkscreen. Accessible names keep GND2 so the two holes remain
 *  distinguishable to assistive tech. */
export function displayPinName(pin: string): string {
  // Duplicate-hole ids read as the silkscreen name everywhere:
  // pill = tooltip = Mentor = Checks = BOM (one canonical name).
  if (/^GND\d$/.test(pin)) return "GND";
  if (pin === "5V2") return "5V";
  if (pin === "3.3V2") return "3.3V";
  if (/^3V3_\d$/.test(pin)) return "3V3";
  if (pin === "RESET2") return "RESET";
  if (pin === "NC2") return "NC";
  if (pin === "RSV2") return "RSV";
  if (pin === "COM2") return "COM";
  if (pin === "QH_N") return "QH'";
  if (pin === "CLK_INH") return "CLK INH";
  if (pin === "CLK_EN") return "CLK EN";
  return pin;
}

/** Stepper lead colours taught in the part card / Quick connect.
 *  28BYJ-48 colours are the common kit convention; NEMA17 colours
 *  vary by maker, so the spec tells students to check the label. */
export const STEPPER_WIRE_COLOURS: Partial<Record<CompType, Record<string, string>>> = {
  stepper_motor: { IN1: "blue", IN2: "pink", IN3: "yellow", IN4: "orange", VCC: "red common" },
  stepper_nema17: { "A+": "black", "A-": "green", "B+": "red", "B-": "blue" },
};

export function pinLocal(type: CompType, pinIn: string): [number, number] {
  // Wire-drawing truth: alias endpoints (VCC/VIN, +/-) draw on the
  // canonical pin hole, never the first pin in the list.
  const pin = canonicalPinId(type, pinIn);
  const layout = BOARD_LAYOUTS[type];
  if (layout) {
    // Native header rows: top row along the top edge, bottom row along
    // the bottom edge, spread across the board's true width — visual
    // pin centre is always the wire snap centre (2D and 3D agree).
    const meta = COMP_META[type];
    const x0 = -meta.w / 2 + 0.3;
    const x1 = meta.w / 2 - 0.3;
    const ti = layout.top.indexOf(pin);
    const bi = layout.bottom.indexOf(pin);
    // Pi header truth: the 40-pin header is ONE 2x20 block along the
    // top edge — odd/even rows adjacent, pin pairs aligned in x.
    // Drawing rows on opposite board edges split the header and
    // wires landed on visually wrong pins.
    if (type === "raspberry_pi_4" || type === "raspberry_pi_5") {
      if (ti >= 0) return [x0 + (ti / 19) * (x1 - x0), -meta.d / 2 + 0.24];
      if (bi >= 0) return [x0 + (bi / 19) * (x1 - x0), -meta.d / 2 + 0.5];
    }
    if (ti >= 0) {
      const f = layout.top.length <= 1 ? 0.5 : ti / (layout.top.length - 1);
      return [x0 + f * (x1 - x0), -meta.d / 2 + 0.24];
    }
    if (bi >= 0) {
      const f = layout.bottom.length <= 1 ? 0.5 : bi / (layout.bottom.length - 1);
      return [x0 + f * (x1 - x0), meta.d / 2 - 0.24];
    }
    const ri = (layout.right ?? []).indexOf(pin);
    if (ri >= 0 && layout.right) {
      const f = layout.right.length <= 1 ? 0.5 : ri / (layout.right.length - 1);
      return [meta.w / 2 - 0.24, -meta.d / 2 + 0.24 + f * (meta.d - 0.48)];
    }
    return [0, 0];
  }
  switch (type) {
    case "breadboard": {
      if (pin.startsWith("+") || pin.startsWith("-")) {
        const i = Number(pin.slice(1));
        return [-2.55 + (i - 1) * (5.1 / 14), pin.startsWith("+") ? -0.9 : 0.9];
      }
      const m = /^(\d+)([a-j])$/.exec(pin);
      if (m) {
        const row = Number(m[1]);
        const col = "abcdefghij".indexOf(m[2] ?? "a");
        const x = -2.55 + (row - 1) * (5.1 / 14);
        const z = col < 5 ? -0.6 + col * 0.15 : 0.15 + (col - 5) * 0.15;
        return [x, z];
      }
      return [0, 0];
    }
    case "led":
      return pin === "anode" ? [-0.2, 0.45] : [0.2, 0.45];
    case "resistor":
      return pin === "A" ? [-0.68, 0] : [0.68, 0];
    case "pushbutton":
      return pin === "A" ? [-0.32, 0.38] : [0.32, 0.38];
    case "potentiometer":
      return pin === "A" ? [-0.38, 0.5] : pin === "WIPER" ? [0, 0.56] : [0.38, 0.5];
    case "ultrasonic_hcsr04": {
      const order = ["VCC", "TRIG", "ECHO", "GND"];
      const i = Math.max(0, order.indexOf(pin));
      return [-0.6 + i * 0.4, 0.55];
    }
    case "oled_ssd1306": {
      const order = ["GND", "VCC", "SCL", "SDA"];
      const i = Math.max(0, order.indexOf(pin));
      return [-0.6 + i * 0.4, -0.68];
    }
    case "buzzer":
      return pin === "+" ? [-0.26, 0.55] : [0.26, 0.55];
    case "servo": {
      const order = ["GND", "VCC", "SIG"];
      const i = Math.max(0, order.indexOf(pin));
      return [-0.42 + i * 0.42, 0.62];
    }
    case "battery":
    case "solar_panel":
      return pin === "+" ? [0.8, -0.24] : [0.8, 0.24];
    case "esp32": {
      const meta = COMP_META[type];
      const x0 = -meta.w / 2 + 0.34;
      const x1 = meta.w / 2 - 0.34;
      const topZ = -meta.d / 2 + 0.24;
      const botZ = meta.d / 2 - 0.24;
      if (pin.startsWith("D")) {
        const i = Number(pin.slice(1));
        return [x0 + (i / 13) * (x1 - x0), topZ];
      }
      if (pin.startsWith("A")) {
        const i = Number(pin.slice(1));
        return [x0 + (i / 5) * (x1 - x0) * 0.52, botZ];
      }
      if (pin === "5V") return [x0 + (x1 - x0) * 0.68, botZ];
      if (pin === "3.3V") return [x0 + (x1 - x0) * 0.84, botZ];
      return [x1, botZ];
    }
    case "rgb_led": {
      const order = ["R", "GND", "G", "B"];
      return [-0.45 + Math.max(0, order.indexOf(pin)) * 0.3, 0.58];
    }
    case "capacitor":
    case "switch":
      return pin === "A" ? [-0.45, 0.35] : [0.45, 0.35];
    case "motor_driver":
    case "motor_driver_l298n":
    case "motor_driver_tb6612":
    case "motor_driver_a4988":
    case "relay_2channel":
    case "relay_4channel":
    case "mosfet_module_irf520":
    case "pca9685_servo_driver": {
      // Logic/power pins along the bottom edge, load/output pins along
      // the top edge — like the real modules' terminal blocks.
      const all = pinDefs(type);
      const isLoad = /^(OUT[1-4]|OUT\+|OUT-|AO[12]|BO[12]|1[AB]|2[AB]|COM\d|NO\d|NC\d|CH(?:[0-9]|1[0-5]))$/.test(pin);
      const row = all.filter((p) =>
        /^(OUT[1-4]|OUT\+|OUT-|AO[12]|BO[12]|1[AB]|2[AB]|COM\d|NO\d|NC\d|CH(?:[0-9]|1[0-5]))$/.test(p) === isLoad);
      const meta = COMP_META[type];
      const i = Math.max(0, row.indexOf(pin));
      const spacing = row.length > 1 ? Math.min(0.34, (meta.w - 0.1) / (row.length - 1)) : 0;
      return [-((row.length - 1) * spacing) / 2 + i * spacing,
        isLoad ? -(meta.d / 2 + 0.12) : meta.d / 2 + 0.12];
    }
    case "relay": {
      const order = ["SIG", "VCC", "GND", "COM", "NO", "NC"];
      return [-0.65 + Math.max(0, order.indexOf(pin)) * 0.26, 0.58];
    }
    case "joystick": {
      const order = ["GND", "+5V", "VRx", "VRy", "SW"];
      return [-0.52 + Math.max(0, order.indexOf(pin)) * 0.26, 0.68];
    }
    case "lcd": {
      const order = ["GND", "VCC", "SDA", "SCL"];
      return [-0.6 + Math.max(0, order.indexOf(pin)) * 0.4, 0.6];
    }
    case "speaker":
    case "dc_motor":
    case "water_pump":
    case "fan":
      return pin === "+" ? [-0.3, 0.6] : [0.3, 0.6];
    case "diode_1n4007":
      return pin === "anode" ? [-0.68, 0] : [0.68, 0];
    case "tilt_switch":
    case "reed_switch":
      return pin === "A" ? [-0.62, 0.28] : [0.62, 0.28];
    default: {
      // Spread the part's real pins evenly along its bottom edge.
      const order = pinDefs(type);
      const i = Math.max(0, order.indexOf(pin));
      const meta = COMP_META[type];
      const spacing = order.length > 1 ? Math.min(0.4, (meta.w - 0.16) / (order.length - 1)) : 0;
      return [-((order.length - 1) * spacing) / 2 + i * spacing, meta.d / 2 + 0.12];
    }
  }
}

/** Pin offset honouring component rotation (multiples of 90°). */
export function pinLocalRotated(c: Comp, pin: string): [number, number] {
  const [x, z] = pinLocal(c.type, pin);
  const r = ((c.props.rotation ?? 0) % 360 + 360) % 360;
  if (r === 90) return [-z, x];
  if (r === 180) return [-x, -z];
  if (r === 270) return [z, -x];
  return [x, z];
}

export type PinEdge = "top" | "bottom" | "left" | "right";
/** Which physical edge a pin belongs to — from the registry row for
 *  boards (corner pins SCL/D0 are TOP-row pins, never left/right),
 *  else the body edge the pin dot is nearest to. Rotation rotates
 *  the edge with the part. Pill placement keys off this, so a name
 *  always sits outside its own row (pin-truth law 2026-12-20). */
export function pinEdge(c: Comp, pin: string): PinEdge {
  const layout = BOARD_LAYOUTS[c.type];
  let edge: PinEdge;
  if (layout && layout.top.includes(pin)) edge = "top";
  else if (layout && layout.bottom.includes(pin)) edge = "bottom";
  else if (layout && (layout.right ?? []).includes(pin)) edge = "right";
  else {
    const [lx, lz] = pinLocal(c.type, pin);
    const meta = COMP_META[c.type];
    const dist: Array<[PinEdge, number]> = [
      ["top", Math.abs(lz + meta.d / 2)],
      ["bottom", Math.abs(lz - meta.d / 2)],
      ["left", Math.abs(lx + meta.w / 2)],
      ["right", Math.abs(lx - meta.w / 2)],
    ];
    dist.sort((x, y) => x[1] - y[1]);
    edge = dist[0]?.[0] ?? "bottom";
  }
  const r = (((c.props.rotation ?? 0) % 360) + 360) % 360;
  const order: PinEdge[] = ["top", "right", "bottom", "left"];
  const steps = Math.round(r / 90) % 4;
  return order[(order.indexOf(edge) + steps) % 4] ?? edge;
}

export function compLabel(c: Comp): string {
  if (c.props.label) return c.props.label;
  if (!COMP_META[c.type]) return `Unknown part (${String(c.type)})`;
  if (c.type === "led") return `LED · ${cap(c.props.color ?? "red")} · 5 mm`;
  // Count is identity for these families — a legacy saved variant
  // ("12 LEDs", "3-LED module", "common anode") must never rename
  // the part or disguise one family as another.
  if (c.type === "rgb_led" || c.type === "neopixel_strip" ||
      c.type === "led_ring_12" || c.type === "traffic_light_module")
    return COMP_META[c.type].name;
  if (c.type === "led_ring_16")
    return `LED Ring · ${c.props.variant ?? "24 pixels"} · RGB`;
  if (c.type === "breadboard" && (c.props.variant ?? "").includes("perfboard"))
    return "Perfboard · 5×7cm · isolated pads";
  if (c.type === "dip_switch")
    return `DIP Switch · ${c.props.variant ?? "8-way"}`;
  if (c.type === "resistor") return `${c.props.resistance ?? 220}Ω Resistor`;
  return c.props.variant ? `${COMP_META[c.type].name} · ${c.props.variant}` : COMP_META[c.type].name;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

let uidCounter = 1;
export function uid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

// ---------------------------------------------------------------------------
// Netlist graph + solver
// ---------------------------------------------------------------------------

type Via =
  | "wire" | "breadboard" | "resistor" | "button" | "capacitor"
  | "diode" | "switch" | "regulator" | "transistor";

interface Edge {
  to: string;
  via: Via;
  /** Current-flow direction for one-way parts (diode): "fwd" = anode→cathode
   *  traversal, "rev" = cathode→anode. Undirected edges omit this. */
  dir?: "fwd" | "rev";
}

const nodeKey = (comp: string, pin: string) => `${comp}:${pin}`;

export function buildGraph(
  project: Project,
  pressed: ReadonlySet<string>,
  pinValues: Record<string, number> = {},
  nowMs = 0,
): Map<string, Edge[]> {
  const g = new Map<string, Edge[]>();
  const add = (a: string, b: string, via: Via) => {
    const la = g.get(a) ?? [];
    la.push({ to: b, via });
    g.set(a, la);
    const lb = g.get(b) ?? [];
    lb.push({ to: a, via });
    g.set(b, lb);
  };
  const addDirected = (from: string, to: string, via: Via) => {
    const lf = g.get(from) ?? [];
    lf.push({ to, via, dir: "fwd" });
    g.set(from, lf);
    const lt = g.get(to) ?? [];
    lt.push({ to: from, via, dir: "rev" });
    g.set(to, lt);
  };
  const compById = new Map(project.components.map((c) => [c.id, c]));
  const endNode = (end: WireEnd): string => {
    const comp = compById.get(end.comp);
    // Board endpoints enter the graph under their logical role
    // (GPIO13 -> D9, GP26 -> A0, VIN -> 5V) so solver/checks/sketch
    // pin numbers agree while visible pins stay native.
    return nodeKey(end.comp, comp ? logicalBoardPin(comp.type, end.pin) : end.pin);
  };
  for (const w of project.wires) {
    add(endNode(w.from), endNode(w.to), "wire");
  }
  for (const c of project.components) {
    // Duplicate ground holes on driver modules are one electrical
    // ground: wiring either GND hole grounds the module; wiring the
    // second is optional, never required.
    const pinsHere = pinDefs(c.type);
    if (pinsHere.includes("GND") && pinsHere.includes("GND2")) {
      add(nodeKey(c.id, "GND"), nodeKey(c.id, "GND2"), "wire");
    }
    // Seven-segment COM holes are one common net; GP2Y1010 LED-GND and
    // S-GND join at the supply ground in real wiring.
    if (pinsHere.includes("COM") && pinsHere.includes("COM2")) {
      add(nodeKey(c.id, "COM"), nodeKey(c.id, "COM2"), "wire");
    }
    if (c.type === "dust_sensor") {
      add(nodeKey(c.id, "LED-GND"), nodeKey(c.id, "S-GND"), "wire");
    }
    if (c.type === "breadboard" && !(c.props.variant ?? "").includes("perfboard")) {
      // Perfboard pads are isolated: only explicit wires connect them.
      // Breadboard power rails are continuous; each row bank a–e and f–j is continuous,
      // with the centre gap separating the two banks.
      for (let i = 1; i < 15; i++) {
        add(nodeKey(c.id, `+${i}`), nodeKey(c.id, `+${i + 1}`), "breadboard");
        add(nodeKey(c.id, `-${i}`), nodeKey(c.id, `-${i + 1}`), "breadboard");
      }
      for (let r = 1; r <= 15; r++) {
        const left = ["a", "b", "c", "d", "e"];
        const right = ["f", "g", "h", "i", "j"];
        for (let i = 0; i < 4; i++) {
          add(nodeKey(c.id, `${r}${left[i]}`), nodeKey(c.id, `${r}${left[i + 1]}`), "breadboard");
          add(nodeKey(c.id, `${r}${right[i]}`), nodeKey(c.id, `${r}${right[i + 1]}`), "breadboard");
        }
      }
    } else if (c.type === "resistor") {
      add(nodeKey(c.id, "A"), nodeKey(c.id, "B"), "resistor");
    } else if (
      (c.type === "potentiometer" || c.type === "slide_potentiometer" || c.type === "trimmer_potentiometer")
      && !project.components.some((x) => BOARD_TYPES.has(x.type))
    ) {
      // No-microcontroller dimmer: battery + -> pot A, WIPER -> load,
      // B -> battery -. The wiper really divides the supply (level
      // scaling in solveLeds/solveActuators reads the knob position).
      // Board projects keep the old graph exactly (wiper = analog in).
      add(nodeKey(c.id, "A"), nodeKey(c.id, "WIPER"), "resistor");
      add(nodeKey(c.id, "WIPER"), nodeKey(c.id, "B"), "resistor");
    } else if (CONDUCT_AB.has(c.type)) {
      // Inductor / fuse: conducts DC between A and B.
      add(nodeKey(c.id, "A"), nodeKey(c.id, "B"), "wire");
    } else if (c.type === "ina219_current") {
      // The 0.1Ω shunt conducts load current VIN+ -> VIN-; without
      // this edge a correctly series-wired load looked unwired.
      addDirected(nodeKey(c.id, "VIN+"), nodeKey(c.id, "VIN-"), "wire");
    } else if (c.type === "current_sensor") {
      // ACS712 IP+/IP- is the series current path (mΩ), same truth.
      addDirected(nodeKey(c.id, "IP+"), nodeKey(c.id, "IP-"), "wire");
    } else if (
      c.type === "capacitor" || c.type === "capacitor_ceramic_104" ||
      c.type === "capacitor_electrolytic_100uf"
    ) {
      // A capacitor blocks DC: no conduction edge. (Modelling it as a
      // wire shorted the rails together and pulled button pins to 5V.)
    } else if (AB_SWITCH_TYPES.has(c.type) && pressed.has(c.id)) {
      add(nodeKey(c.id, "A"), nodeKey(c.id, "B"), "button");
    } else if (SPDT_TYPES.has(c.type)) {
      // SPDT: COM connects to NO when ON (pressed), to NC when OFF.
      add(nodeKey(c.id, "COM"), nodeKey(c.id, pressed.has(c.id) ? "NO" : "NC"), "switch");
    } else if (c.type === "dip_switch") {
      // Slider value maps to a 0-15 bit mask; DIP pairs are 1-16, 2-15,
      // 3-14, 4-13 (first four switches modelled by the mask).
      const mask = Math.round(((c.props.value ?? 0) / 1023) * 15);
      const pairs: Array<[string, string]> = [["1", "16"], ["2", "15"], ["3", "14"], ["4", "13"]];
      pairs.forEach(([a, b], i) => {
        if (mask & (1 << i)) add(nodeKey(c.id, a), nodeKey(c.id, b), "switch");
      });
    } else if (DIODE_TYPES.has(c.type)) {
      // One-way: current flows anode → cathode only.
      addDirected(nodeKey(c.id, "anode"), nodeKey(c.id, "cathode"), "diode");
    } else if (REGULATOR_TYPES.has(c.type)) {
      // Regulated pass-through is ONE-WAY: whatever powers IN appears at
      // OUT, never the reverse. A swapped regulator (5V into OUT, load
      // on IN) must not power the load — 1000-mistake lab, 2026-12-19.
      const pins = pinDefs(c.type);
      if (pins.includes("IN") && pins.includes("OUT")) {
        addDirected(nodeKey(c.id, "IN"), nodeKey(c.id, "OUT"), "regulator");
      }
      if (pins.includes("IN+") && pins.includes("OUT+")) {
        addDirected(nodeKey(c.id, "IN+"), nodeKey(c.id, "OUT+"), "regulator");
        // Return current flows OUT- back to IN-.
        addDirected(nodeKey(c.id, "OUT-"), nodeKey(c.id, "IN-"), "regulator");
      }
    }
  }
  // Transistors/MOSFETs switch their main path when base/gate is driven
  // HIGH (wired to a HIGH digital pin, 5V/3.3V, or battery +).
  const board = boardOf(project);
  const drivenHigh = (compId: string, pin: string): boolean => {
    for (const node of reachable(g, nodeKey(compId, pin), "upstream").keys()) {
      const [comp, p] = splitNode(node);
      const src = project.components.find((x) => x.id === comp);
      if (src && BATTERY_TYPES.has(src.type) && p === "+") return true;
      if (src?.type === "solar_panel" && p === "+" && clampAdc(src.props.value, 700) > 200) return true;
      // No-microcontroller logic: a powered sensor/module signal pin
      // (PIR OUT, LDR DO, FC-51 OUT...) really drives a transistor
      // base / MOSFET gate / relay SIG. signalValue is polarity-true
      // (active-low parts read LOW when triggered), so >512 = HIGH.
      if (src && p && comp !== compId) {
        const v = signalValue(project, src, p, pressed);
        if (v !== null && v > 512) return true;
      }
      if (board && comp === board.id && p) {
        if (p === "5V" || p === "3.3V") return true;
        if ((p.startsWith("D") || p.startsWith("GPIO")) && (pinValues[p] ?? 0) > 30) return true;
      }
    }
    return false;
  };
  const logicLevel = (compId: string, pin: string): boolean | null => {
    // Direct-net level: supply = HIGH, ground = LOW, board pin driven
    // by code = its pinValue, sensor output = signalValue. Floating
    // (no net to any of those) = null, never a guessed level.
    for (const node of reachable(g, nodeKey(compId, pin)).keys()) {
      const [comp, pp] = splitNode(node);
      if (!pp || comp === compId) continue;
      const src = project.components.find((x) => x.id === comp);
      if (!src) continue;
      if (board && comp === board.id) {
        if (pp === "5V" || pp === "3.3V") return true;
        if (pp === "GND") return false;
        if (/^D\d+$/.test(pp) && pinValues[pp] !== undefined) return (pinValues[pp] ?? 0) > 30;
      }
      if ((BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pp === "+") return true;
      if ((BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pp === "-") return false;
    }
    return null;
  };
  const icPowered = (c: Comp): boolean => {
    const supply = pinDefs(c.type).includes("VCC") ? "VCC" : "VDD";
    return logicLevel(c.id, supply) === true && logicLevel(c.id, "GND") === false;
  };
  for (const c of project.components) {
    if (c.type === "ic_74hc08_and" || c.type === "ic_74hc04_not") {
      // Truth-table conduction (lane09 B1): Y sources from VCC only
      // when the gate equation is true. Floating input = no output.
      if (icPowered(c)) {
        const gates = c.type === "ic_74hc08_and" ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6];
        for (const n of gates) {
          const a = logicLevel(c.id, `${n}A`);
          const out = c.type === "ic_74hc08_and"
            ? (a === true && logicLevel(c.id, `${n}B`) === true)
            : a === false;
          if (out) addDirected(nodeKey(c.id, "VCC"), nodeKey(c.id, `${n}Y`), "transistor");
          else if (a !== null) addDirected(nodeKey(c.id, `${n}Y`), nodeKey(c.id, "GND"), "transistor");
        }
      }
    } else if (c.type === "shift_register_74hc595") {
      // Byte state: code shiftOut (pinValues SHIFT<dataPin>) wins,
      // else the byte slider. OE HIGH = outputs off, MR LOW = clear.
      if (icPowered(c) && logicLevel(c.id, "OE") !== true) {
        let byte: number | null = null;
        for (const w of project.wires) {
          const ends = [w.from, w.to];
          const dataEnd = ends.find((e) => e.comp === c.id && (e.pin === "DATA" || e.pin === "DS"));
          const boardEnd = ends.find((e) => board && e.comp === board.id);
          if (dataEnd && boardEnd) {
            const m = /^D(\d+)$/.exec(logicalBoardPin(board?.type ?? "arduino_uno", boardEnd.pin));
            if (m && pinValues[`SHIFT${m[1]}`] !== undefined) byte = pinValues[`SHIFT${m[1]}`] ?? null;
          }
        }
        if (byte === null) byte = Math.max(0, Math.min(255, Math.round(c.props.value ?? 0)));
        if (logicLevel(c.id, "MR") === false) byte = 0;
        for (let i = 0; i < 8; i++) {
          if ((byte >> i) & 1) addDirected(nodeKey(c.id, "VCC"), nodeKey(c.id, `Q${i}`), "transistor");
          else addDirected(nodeKey(c.id, `Q${i}`), nodeKey(c.id, "GND"), "transistor");
        }
      }
    } else if (c.type === "ic_cd4017_counter") {
      if (icPowered(c)) {
        const count = Math.max(0, Math.min(9, Math.round(c.props.value ?? 0)));
        addDirected(nodeKey(c.id, "VCC"), nodeKey(c.id, `Q${count}`), "transistor");
        if (count < 5) addDirected(nodeKey(c.id, "VCC"), nodeKey(c.id, "CO"), "transistor");
      }
    } else if (c.type === "timer_ne555") {
      // NE555 astable truth (2026-12-23 fix-all): a powered 555 with
      // RESET not held LOW drives OUT as a square wave at the slider
      // frequency (1-1000 Hz) — OUT sources current in the HIGH half
      // cycle, so an LED/buzzer/motor wired from OUT really runs and
      // visibly blinks on the bench tick. Unpowered, or RESET wired
      // to GND, OUT stays LOW and the load stays OFF. The timing
      // network (TRIG/THRESH/DIS resistors + capacitor) sets the
      // frequency on a real bench; here the Hz slider stands in for
      // it and is labelled as such on the part.
      const reaches = (pin: string, mode: "upstream" | "downstream", test: (src: Comp | undefined, p: string) => boolean) => {
        for (const [node, viaR] of reachable(g, nodeKey(c.id, pin), mode)) {
          if (viaR) continue;
          const [comp, pp] = splitNode(node);
          if (pp && comp !== c.id && test(project.components.find((x) => x.id === comp), pp)) return true;
        }
        return false;
      };
      const powered = reaches("VCC", "upstream", (src, pp) =>
        (board !== undefined && src?.id === board.id && (pp === "5V" || pp === "3.3V")) ||
        (src !== undefined && BATTERY_TYPES.has(src.type) && pp === "+") ||
        (src?.type === "solar_panel" && pp === "+" && clampAdc(src.props.value, 700) > 200))
        && reaches("GND", "downstream", (src, pp) =>
          (board !== undefined && src?.id === board.id && pp === "GND") ||
          (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pp === "-"));
      const resetHeldLow = reaches("RESET", "downstream", (src, pp) =>
        (board !== undefined && src?.id === board.id && pp === "GND") ||
        (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pp === "-"));
      if (powered && !resetHeldLow) {
        const freqHz = 1 + (clampAdc(c.props.value, 512) / 1023) * 999;
        const periodMs = 1000 / freqHz;
        if (nowMs % periodMs < periodMs / 2) {
          addDirected(nodeKey(c.id, "VCC"), nodeKey(c.id, "OUT"), "transistor");
        }
      }
    } else if (TRANSISTOR_TYPES.has(c.type) && drivenHigh(c.id, "B")) {
      add(nodeKey(c.id, "C"), nodeKey(c.id, "E"), "transistor");
    } else if (MOSFET_TYPES.has(c.type) && drivenHigh(c.id, "G")) {
      add(nodeKey(c.id, "D"), nodeKey(c.id, "S"), "transistor");
    } else if (
      c.type === "relay" || c.type === "relay_2channel" || c.type === "relay_4channel" ||
      c.type === "motor_driver" || c.type === "motor_driver_l298n" ||
      c.type === "motor_driver_tb6612" || c.type === "motor_driver_a4988" ||
      c.type === "mosfet_module_irf520" || c.type === "esc_30a"
    ) {
      // Load-side switching: relay contacts and driver outputs conduct
      // only when the module is powered (VCC supply + GND) AND its
      // logic input is driven HIGH. Unpowered/miswired driver = load
      // stays OFF, truthfully. Driver output current flows VCC -> OUTx
      // and back OUTy -> GND (directed, like a regulator pass-through).
      const reaches = (pin: string, mode: "upstream" | "downstream", test: (src: Comp | undefined, p: string) => boolean) => {
        for (const node of reachable(g, nodeKey(c.id, pin), mode).keys()) {
          const [comp, pp] = splitNode(node);
          if (pp && comp !== c.id && test(project.components.find((x) => x.id === comp), pp)) return true;
        }
        return false;
      };
      // Supply pin is per-driver (lane08 B1): L298N 12V, TB6612 VM,
      // A4988 VMOT, ESC battery — hardcoding VCC left correct builds
      // dead and TB6612 running with VM missing.
      const supplyPin = c.type === "motor_driver_l298n" ? "12V"
        : c.type === "motor_driver_tb6612" ? "VM"
        : c.type === "motor_driver_a4988" ? "VMOT"
        : c.type === "esc_30a" ? "VCC" : "VCC";
      const powered = reaches(supplyPin, "upstream", (src, pp) =>
        (board !== undefined && src?.id === board.id && (pp === "5V" || pp === "3.3V" || pp === "VIN")) ||
        (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pp === "+"))
        && reaches("GND", "downstream", (src, pp) =>
          (board !== undefined && src?.id === board.id && pp === "GND") ||
          (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pp === "-"))
        // TB6612 STBY LOW = standby, outputs off. Unwired STBY is a
        // Checks warning; wired LOW really stops the motors.
        && !(c.type === "motor_driver_tb6612" && logicLevel(c.id, "STBY") === false);
      // Relay NC contacts rest closed: COM-NC conducts whenever the
      // coil is NOT energised — including an unpowered module, exactly
      // like a real relay. NO closes only when powered + driven HIGH.
      if (c.type === "relay") {
        if (powered && drivenHigh(c.id, "SIG")) add(nodeKey(c.id, "COM"), nodeKey(c.id, "NO"), "switch");
        else add(nodeKey(c.id, "COM"), nodeKey(c.id, "NC"), "switch");
        continue;
      }
      if (c.type === "relay_2channel" || c.type === "relay_4channel") {
        const channels = c.type === "relay_2channel" ? 2 : 4;
        for (let i = 1; i <= channels; i++) {
          if (powered && drivenHigh(c.id, `IN${i}`)) add(nodeKey(c.id, `COM${i}`), nodeKey(c.id, `NO${i}`), "switch");
          else add(nodeKey(c.id, `COM${i}`), nodeKey(c.id, `NC${i}`), "switch");
        }
        continue;
      }
      if (!powered) continue;
      const drivePair = (inA: string, inB: string, outA: string, outB: string) => {
        const hiA = drivenHigh(c.id, inA), hiB = drivenHigh(c.id, inB);
        if (hiA && hiB) {
          // H-bridge brake: both outputs HIGH, motor sees 0V across
          // it and stops — it must not spin (lane08 B2).
          addDirected(nodeKey(c.id, supplyPin), nodeKey(c.id, outA), "transistor");
          addDirected(nodeKey(c.id, supplyPin), nodeKey(c.id, outB), "transistor");
        } else if (hiA) {
          addDirected(nodeKey(c.id, supplyPin), nodeKey(c.id, outA), "transistor");
          addDirected(nodeKey(c.id, outB), nodeKey(c.id, "GND"), "transistor");
        } else if (hiB) {
          addDirected(nodeKey(c.id, supplyPin), nodeKey(c.id, outB), "transistor");
          addDirected(nodeKey(c.id, outA), nodeKey(c.id, "GND"), "transistor");
        }
      };
      if (c.type === "motor_driver" || c.type === "motor_driver_l298n") {
        drivePair("IN1", "IN2", "OUT1", "OUT2");
        drivePair("IN3", "IN4", "OUT3", "OUT4");
      } else if (c.type === "motor_driver_tb6612") {
        drivePair("AIN1", "AIN2", "AO1", "AO2");
        drivePair("BIN1", "BIN2", "BO1", "BO2");
      } else if (c.type === "motor_driver_a4988") {
        if (drivenHigh(c.id, "STEP")) {
          addDirected(nodeKey(c.id, supplyPin), nodeKey(c.id, "1A"), "transistor");
          addDirected(nodeKey(c.id, "1B"), nodeKey(c.id, "GND"), "transistor");
          addDirected(nodeKey(c.id, supplyPin), nodeKey(c.id, "2A"), "transistor");
          addDirected(nodeKey(c.id, "2B"), nodeKey(c.id, "GND"), "transistor");
        }
      } else if (c.type === "mosfet_module_irf520") {
        // IRF520 truth: SIG/VCC/GND are logic; load current enters
        // VIN+ and returns VIN- (separate load supply, common GND).
        if (drivenHigh(c.id, "SIG")) {
          addDirected(nodeKey(c.id, "VIN+"), nodeKey(c.id, "OUT+"), "transistor");
          addDirected(nodeKey(c.id, "OUT-"), nodeKey(c.id, "VIN-"), "transistor");
        }
      } else if (c.type === "esc_30a") {
        if (drivenHigh(c.id, "SIG")) {
          addDirected(nodeKey(c.id, "VCC"), nodeKey(c.id, "OUT+"), "transistor");
          addDirected(nodeKey(c.id, "OUT-"), nodeKey(c.id, "GND"), "transistor");
        }
      }
    }
  }
  return g;
}

/**
 * All nodes reachable from start, noting whether some path used a resistor.
 * Direction matters for one-way parts (diode): "upstream" searches from a
 * load back toward its source (against current flow), "downstream" follows
 * current flow toward ground, "any" ignores direction (signal paths).
 */
function reachable(
  g: Map<string, Edge[]>,
  start: string,
  mode: "upstream" | "downstream" | "any" = "any",
): Map<string, boolean> {
  const seen = new Map<string, boolean>();
  const queue: Array<{ node: string; viaResistor: boolean }> = [{ node: start, viaResistor: false }];
  while (queue.length) {
    const cur = queue.shift();
    if (!cur) break;
    const prev = seen.get(cur.node);
    // Keep the BEST path: a direct (non-resistor) path beats a resistor
    // path, so viaResistor=true only when every path used a resistor.
    if (prev !== undefined && (prev === false || cur.viaResistor)) continue;
    seen.set(cur.node, cur.viaResistor);
    for (const e of g.get(cur.node) ?? []) {
      if (e.dir && mode !== "any") {
        if (mode === "upstream" && e.dir !== "rev") continue;
        if (mode === "downstream" && e.dir !== "fwd") continue;
      }
      queue.push({ node: e.to, viaResistor: cur.viaResistor || e.via === "resistor" });
    }
  }
  return seen;
}

/** The controller board on the bench (any board-kind part). */
export function boardOf(project: Project): Comp | undefined {
  return project.components.find((c) => BOARD_TYPES.has(c.type));
}

/** Nodes reachable from a pin through wires/breadboard/passive paths. */
export function pinReach(project: Project, compId: string, pin: string): Set<string> {
  const g = buildGraph(project, new Set());
  return new Set(reachable(g, nodeKey(compId, pin)).keys());
}

/** Display truth gate: powered AND signal pins reach a board.
 *  I2C needs SDA+SCL; SPI/matrix DIN+CLK; TM1637 CLK+DIO; parallel
 *  LCD RS+E+data. VCC/GND-only display shows nothing, never LIVE. */
export function displaySignalWired(project: Project, c: Comp): boolean {
  if (!componentPower(project, c).ok) return false;
  const pins = pinDefs(c.type);
  const need: string[][] = c.type === "tft_display" ? [["SDI"], ["SCK"], ["CS"]]
    : c.type === "seven_segment" ? [["a", "b", "c", "d", "e", "f", "g", "dp"]]
    : pins.includes("SDA") ? [["SDA"], ["SCL"]]
    : pins.includes("DIN") ? [["DIN"], ["CLK"]]
    : pins.includes("DIO") ? [["CLK"], ["DIO"]]
    : pins.includes("RS") ? [["RS"], ["E"], ["D4", "DB4", "D0"]]
    : pins.filter((p) => !/^(VCC|VDD|GND|3V3|5V|BL|LED|K|A|NC)$/.test(p)).map((p) => [p]);
  if (!need.length) return false;
  const boardIds = new Set(project.components
    .filter((x) => BOARD_TYPES.has(x.type) || x.type === "esp8266_wifi").map((x) => x.id));
  if (!boardIds.size) return false;
  const reaches = (pin: string) => {
    for (const node of pinReach(project, c.id, pin)) {
      const cid = node.slice(0, node.lastIndexOf(":"));
      if (cid !== c.id && boardIds.has(cid)) return true;
    }
    return false;
  };
  return need.every((alts) => alts.some(reaches));
}

export interface PowerState {
  /** True when every power pin the part has is correctly supplied. */
  ok: boolean;
  /** Human-readable problems, e.g. "VCC is not wired to 5V/3.3V". */
  problems: string[];
}

/**
 * Is this part actually powered by the current netlist?
 * VCC/3V3 must reach a real supply (board 5V/3.3V, battery +, solar +,
 * regulator OUT) and GND must reach board GND / battery −. A part with
 * no power pins (LED, resistor, A/B sensor…) is trivially "powered".
 * This is the serial-truth gate: an unpowered sensor must read
 * UNKNOWN/0, never its slider value.
 */
export function componentPower(
  project: Project,
  c: Comp,
  pressed: ReadonlySet<string> = new Set(),
): PowerState {
  const pins = pinDefs(c.type);
  const problems: string[] = [];
  if (BOARD_TYPES.has(c.type) || c.type === "esp8266_wifi" || c.type === "breadboard") return { ok: true, problems };
  // Default (empty pressed) is the LIVE truth for solvers/Serial: a
  // part fed through an open switch is unpowered right now. Checks
  // passes every switch closed to judge the WIRING — a correctly
  // wired 555 behind its power switch must not warn forever.
  const g = buildGraph(project, pressed);
  // Direction matters (1000-mistake lab): power flows supply -> VCC, so
  // search UPSTREAM from VCC; return current flows GND -> board GND, so
  // search DOWNSTREAM from GND. A reversed diode or swapped regulator
  // in either leg therefore does NOT power the part. A resistor in a
  // power leg also does not count: VCC through 10kΩ is a classic
  // mistake, not a supply (the part starves), so supply/ground must be
  // reached without a resistor in the path.
  const reachHas = (
    pin: string,
    mode: "upstream" | "downstream",
    test: (comp: Comp | undefined, p: string) => boolean,
  ) => {
    for (const [node, viaResistor] of reachable(g, nodeKey(c.id, pin), mode)) {
      if (viaResistor) continue;
      const [comp, p] = splitNode(node);
      if (!p || comp === c.id) continue;
      if (test(project.components.find((x) => x.id === comp), p)) return true;
    }
    return false;
  };
  // Any controller board's supply holes are a real supply (a second
  // board's 5V still powers a module even though one sketch drives
  // only the first board), and so are the ESP8266 NodeMCU 3V3 holes —
  // displaySignalWired already counts it as a signal source, so power
  // must agree or a correctly wired NodeMCU+OLED reads unpowered.
  const isBoardLike = (comp: Comp | undefined) =>
    comp !== undefined && (BOARD_TYPES.has(comp.type) || comp.type === "esp8266_wifi");
  const isSupply = (comp: Comp | undefined, p: string) =>
    (isBoardLike(comp) && (p === "5V" || p === "3.3V" || p === "3V3")) ||
    (comp !== undefined && BATTERY_TYPES.has(comp.type) && p === "+") ||
    (comp?.type === "solar_panel" && p === "+");
  // Note: a regulator OUT pin is not itself a supply — upstream search
  // passes through the (directed) regulator to whatever feeds its IN,
  // so an unpowered or swapped regulator supplies nothing.
  const isGround = (comp: Comp | undefined, p: string) =>
    (isBoardLike(comp) && p === "GND") ||
    (comp !== undefined && BATTERY_TYPES.has(comp.type) && p === "-") ||
    (comp?.type === "solar_panel" && p === "-");
  // Common-anode RGB LED: the common pin (labelled GND in the palette)
  // must go to 5V, and R/G/B sink current to PWM pins. Treating it as
  // a ground made the anode variant impossible to light.
  const rgbAnode = c.type === "rgb_led" && (c.props.variant ?? "").includes("anode");
  // Named-module power truth: VIN/VDD/VS/+5V are real supply silk;
  // regulator OUTPUTS (3Vo, 1V8, RCWL/TCS34725 3V3, fingerprint touch
  // 3V3) are never required inputs. Pot ends A/B and seven-segment
  // COM are checked against supply/ground by variant.
  const POWER_IN = new Set(["VCC", "VIN", "VDD", "VS", "+5V", "VM", "VMOT", "12V", "VIN+"]);
  // INA219 VIN+/VIN- are the shunt in SERIES with the load, not the
  // module supply (VCC is). Treating VIN+ as a logic supply made the
  // one catalogue INA219 project warn forever (proof v3 electrical
  // table, new-68). IRF520 VIN+ stays a load-supply terminal.
  if (c.type === "ina219_current") POWER_IN.delete("VIN+");
  const REG_OUT_3V3 = new Set<CompType>(["microwave_rcwl0516", "tcs34725_color", "fingerprint_sensor"]);
  const PLUS_POWER = new Set<CompType>(["water_level", "knock_sensor", "flame_smoke"]);
  const POT_TYPES = new Set<CompType>(["potentiometer", "slide_potentiometer", "trimmer_potentiometer"]);
  if (POT_TYPES.has(c.type)) {
    if (!reachHas("A", "upstream", isSupply)) problems.push("A is not wired to 5V/3.3V power (pot end A takes the supply, WIPER reads, B grounds)");
    if (!reachHas("B", "downstream", isGround)) problems.push("B is not wired to board GND (pot end B grounds the divider)");
    return { ok: problems.length === 0, problems };
  }
  if (c.type === "seven_segment") {
    const anode = (c.props.variant ?? "").includes("anode");
    const okCom = anode ? reachHas("COM", "upstream", isSupply) : reachHas("COM", "downstream", isGround);
    if (!okCom) problems.push(anode
      ? "COM is not wired to 5V/3.3V power (common-anode COM takes the supply)"
      : "COM is not wired to board GND (common-cathode COM grounds the digit)");
    return { ok: problems.length === 0, problems };
  }
  for (const pin of pins) {
    if (POWER_IN.has(pin) || (pin === "+" && PLUS_POWER.has(c.type))) {
      if (reachHas(pin, "upstream", isGround)) {
        problems.push(`${pin} is wired to GND (wrong — ${pin} needs 5V/3.3V power)`);
      } else if (!reachHas(pin, "upstream", isSupply)) {
        problems.push(`${pin} is not wired to 5V/3.3V power`);
      }
      continue;
    }
    if (pin === "3V3" && !REG_OUT_3V3.has(c.type)) {
      if (reachHas(pin, "upstream", isGround)) {
        problems.push(`${pin} is wired to GND (wrong — ${pin} needs ${pin === "3V3" ? "3.3V" : "5V/3.3V"} power)`);
      } else if (!reachHas(pin, "upstream", isSupply)) {
        problems.push(`${pin} is not wired to ${pin === "3V3" ? "3.3V" : "5V/3.3V"} power`);
      } else if (pin === "3V3" && reachHas(pin, "upstream", (comp, p) => isBoardLike(comp) && p === "5V")) {
        problems.push("3V3 pin is wired to 5V (this part needs 3.3V — 5V can damage it)");
      }
    }
    if (pin === "GND" && rgbAnode) {
      if (!reachHas(pin, "upstream", isSupply)) {
        problems.push("common pin is not wired to 5V (common-anode RGB LED needs 5V on its common pin; R/G/B go to PWM pins)");
      }
    } else if (pin === "GND" || pin === "S-GND" || (pin === "-" && PLUS_POWER.has(c.type))) {
      if (reachHas(pin, "downstream", isSupply)) {
        problems.push(`${pin} is wired to a power pin (wrong — ${pin} must go to board GND)`);
      } else if (!reachHas(pin, "downstream", isGround)) {
        problems.push(`${pin} is not wired to board GND`);
      }
    }
  }
  return { ok: problems.length === 0, problems };
}

export interface LedState {
  brightness: number; // 0..1
  hasResistor: boolean;
  connected: boolean;
}

/** pinValues: Arduino pin name ("D8") -> 0..255 PWM/digital level. */
export function solveLeds(
  project: Project,
  pinValues: Record<string, number>,
  pressed: ReadonlySet<string>,
  nowMs = 0,
): Map<string, LedState> {
  const g = buildGraph(project, pressed, pinValues, nowMs);
  const arduino = boardOf(project);
  const result = new Map<string, LedState>();
  for (const led of project.components.filter((c) => c.type === "led")) {
    const anodeReach = reachable(g, nodeKey(led.id, "anode"), "upstream");
    const cathodeReach = reachable(g, nodeKey(led.id, "cathode"), "downstream");
    let source = 0;
    let resistorInPath = false;
    let groundOk = false;
    // "Connected" means the anode net actually reaches a source/signal
    // and the cathode net actually reaches ground/sink — a leg on a
    // floating breadboard rail is wired but NOT connected.
    let anodeOk = false;
    let cathodeOk = false;
    for (const [node, viaR] of anodeReach) {
      const [comp, pin] = splitNode(node);
      if (!pin) continue;
      const srcComp = project.components.find((c) => c.id === comp);
      if (srcComp && BATTERY_TYPES.has(srcComp.type) && pin === "+") {
        anodeOk = true;
        if (255 > source) { source = 255; resistorInPath = viaR; }
        continue;
      }
      if (srcComp?.type === "solar_panel" && pin === "+") {
        anodeOk = true;
        const v = Math.round((clampAdc(srcComp.props.value, 700) / 1023) * 255);
        if (v > source) { source = v; resistorInPath = viaR; }
        continue;
      }
      if (!arduino || comp !== arduino.id) continue;
      let v = 0;
      if (pin === "5V") v = 255;
      else if (pin === "3.3V") v = 168;
      else if (pin.startsWith("D")) v = pinValues[pin] ?? 0;
      if (pin === "5V" || pin === "3.3V" || pin.startsWith("D")) anodeOk = true;
      if (v > source) {
        source = v;
        resistorInPath = viaR;
      }
    }
    for (const [node, viaR] of cathodeReach) {
      const [comp, pin] = splitNode(node);
      if (!pin) continue;
      const gndComp = project.components.find((c) => c.id === comp);
      if (gndComp && (BATTERY_TYPES.has(gndComp.type) || gndComp.type === "solar_panel") && pin === "-") {
        groundOk = true;
        cathodeOk = true;
        if (viaR) resistorInPath = true;
        continue;
      }
      if (!arduino || comp !== arduino.id) continue;
      if (pin === "GND" || pin.startsWith("D")) cathodeOk = true;
      if (pin === "GND" || (pin.startsWith("D") && (pinValues[pin] ?? 0) === 0)) {
        groundOk = true;
        if (viaR) resistorInPath = true;
      }
    }
    // Polarity truth (2026-12-23 deliberate-mistake audit): reachability
    // alone lit a REVERSED LED in the pot-dimmer projects — anode tied
    // straight to the − rail still "reached" battery + through the pot
    // track. An anode on a direct ground net (no resistor in the path)
    // sits at 0V and cannot light; a cathode on a direct supply net
    // cannot sink. Reverse-biased = dark, exactly like a real LED.
    const directNetHas = (reach: Map<string, boolean>, test: (c: Comp | undefined, p: string) => boolean) => {
      for (const [node, viaR] of reach) {
        if (viaR) continue;
        const [comp, pin] = splitNode(node);
        if (pin && comp !== led.id && test(project.components.find((x) => x.id === comp), pin)) return true;
      }
      return false;
    };
    if (directNetHas(anodeReach, (c, p) =>
      (c !== undefined && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") && p === "-") ||
      (arduino !== undefined && c?.id === arduino.id && p === "GND"))) {
      source = 0;
      anodeOk = false;
    }
    if (directNetHas(cathodeReach, (c, p) =>
      (c !== undefined && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") && p === "+") ||
      (arduino !== undefined && c?.id === arduino.id && (p === "5V" || p === "3.3V")))) {
      groundOk = false;
      cathodeOk = false;
    }
    const connected = anodeOk && cathodeOk;
    // No-code pot dimmer: LED fed through a potentiometer WIPER dims
    // with the knob (A = supply end). Board PWM projects unaffected.
    let dimScale = 1;
    if (!arduino) {
      for (const node of anodeReach.keys()) {
        const [comp, pin] = splitNode(node);
        const srcComp = project.components.find((c) => c.id === comp);
        if (srcComp && pin === "WIPER" && /potentiometer/.test(srcComp.type)) {
          dimScale = Math.min(dimScale, clampAdc(srcComp.props.value, 512) / 1023);
        }
      }
    }
    result.set(led.id, {
      brightness: groundOk ? (source / 255) * dimScale : 0,
      hasResistor: resistorInPath,
      connected,
    });
  }
  return result;
}

function splitNode(node: string): [string, string] {
  const i = node.lastIndexOf(":");
  return [node.slice(0, i), node.slice(i + 1)];
}

/** Pins that never carry a sensor signal (power/ground rails). */
const NON_SIGNAL_PINS = new Set(["VCC", "GND", "GND2", "5V", "3.3V", "3V3", "+", "-", "VIN", "VDD", "VS", "+5V", "3Vo", "1V8", "VL", "V+", "S-GND", "LED-GND", "COM", "COM2"]);
/** Parts whose A/B-style pins are switches, not slider-driven signals. */
const SWITCH_TYPES = new Set<CompType>([
  ...AB_SWITCH_TYPES, ...SPDT_TYPES, "dip_switch",
]);

/**
 * Slider value (0–1023) a component drives onto its signal pin, or null if
 * this pin is not a signal output. Covers every sensor/module signal pin
 * (OUT, DATA, AO, DO, SIG, TX, CLK, SDA, DIN-style inputs excluded by kind…)
 * so new realistic parts feed reads without per-type solver code.
 */
/** Supply voltage a power part actually delivers, from its chosen variant
 *  (battery 3V/5V/6V/9V/12V, AA cells, USB trigger, solar panel volts). */
export function supplyVolts(c: Comp): number {
  // A battery with a declared voltage slider (EV pack "V x10",
  // vmin..vmax) really delivers that voltage: divider/SOC/protection
  // must move when the student slides it (output-truth audit).
  if (BATTERY_TYPES.has(c.type) && c.props.unit === "V x10" && c.props.vmin !== undefined && c.props.vmax !== undefined) {
    const raw = Math.max(0, Math.min(1023, c.props.value ?? 512));
    return (c.props.vmin + (raw / 1023) * (c.props.vmax - c.props.vmin)) / 10;
  }
  const v = c.props.variant ?? "";
  const m = /(\d+(?:\.\d+)?)\s*V/.exec(v);
  if (m) return Number(m[1]);
  if (c.type === "lipo_battery_37v") return 3.7;
  if (c.type === "aa_battery_pack") return 6;
  if (c.type === "nine_volt_battery") return 9;
  if (c.type === "solar_panel") return 6;
  return 5;
}

/** Rated voltage from a variant like "12V coil" / "6V", or null. */
function ratedVolts(c: Comp): number | null {
  const m = /(\d+(?:\.\d+)?)\s*V/.exec(c.props.variant ?? "");
  return m ? Number(m[1]) : null;
}

/** Slider values are 0..1023 by construction, but imported/corrupt
 *  props can carry anything — readings must stay finite and in range. */
function clampAdc(v: number | undefined, fallback: number): number {
  if (v === undefined) return fallback;
  if (typeof v !== "number" || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1023, Math.round(v)));
}

let signalPowerCheckActive = false;
function signalValue(project: Project, c: Comp, pin: string, pressed: ReadonlySet<string>): number | null {
  // Energy sources wired to an analog pin report their real level against
  // the 5V ADC reference: a 3V battery variant reads ~614, 5V+ saturates.
  if (c.type === "solar_panel" && pin === "+") {
    return Math.round(Math.min(1023, clampAdc(c.props.value, 700) * Math.min(1, supplyVolts(c) / 5)));
  }
  if (BATTERY_TYPES.has(c.type) && pin === "+") {
    return Math.round(Math.min(1, supplyVolts(c) / 5) * 1023);
  }
  if (NON_SIGNAL_PINS.has(pin)) return null;
  if (SWITCH_TYPES.has(c.type)) return null;
  // Only real signal-OUTPUT pins drive a net. Strap/config/input pins
  // (LoRa M0/M1, pot ends A/B, keypad SCL, IMU ADR/PS0, regulator IN…)
  // must never inject the slider value into a shared ground/button
  // net — that made a pressed SOS/launch button read HIGH at slider
  // max (Lessons 38/69 fault, 2026-12-23).
  const SIGNAL_OUT = /^(OUT|OUT1|OUT2|AO|DO|DATA|S|SIG|IO|TX|TXD|VRx|VRy|WIPER|AOUT|VOUT|Vo|PWM|CLK|DT|QH|QH_N|1Y|2Y|3Y|4Y|5Y|6Y|Q[0-9]|CO|INT|IRQ|ALR|ALRT|BUSY|STATE|DOUT|SO|RO|SW|OUTPUT|SDO|MISO|DRDY|GPIO1|DAC_R|DAC_L|SPK_1|SPK_2|IO1|IO2|CH[0-9]+|AUX|NET|TOUCH|PPS|SQW|32K)$/;
  const AB_SIGNAL = new Set<CompType>(["ntc_thermistor", "flex_sensor", "force_sensor_fsr", "photodiode_sensor"]);
  if (!SIGNAL_OUT.test(pin) && !(AB_SIGNAL.has(c.type) && pin === "B")) return null;
  if (ULTRASONIC_TYPES.has(c.type)) return null; // pulseIn() handles ECHO
  const kind = COMP_META[c.type].kind;
  if (kind !== "sensor" && kind !== "module") return null;
  // SERIAL TRUTH: an unpowered / miswired sensor drives nothing.
  // Its slider value must never reach Serial as a fake reading.
  // Recursion guard: buildGraph's drivenHigh asks signalValue, whose
  // power check builds a graph again — the nested call skips the
  // power check (the outer call still enforces it) instead of
  // recursing forever on sensor->relay/transistor circuits.
  if (!signalPowerCheckActive) {
    signalPowerCheckActive = true;
    try {
      if (!componentPower(project, c).ok) return null;
    } finally {
      signalPowerCheckActive = false;
    }
  }
  if (pin === "SW") return pressed.has(c.id) ? 0 : 1023;
  // NE555 OUT is a square wave, not its Hz slider value: a board pin
  // wired to OUT reads HIGH in the HIGH half cycle (the bench load
  // solver shows the blink phase). Unpowered 555 already returned
  // null above — never a fake reading.
  if (c.type === "timer_ne555" && pin === "OUT") return 1023;
  // Logic IC outputs are truth-table/byte driven, never the slider
  // (lane09 B1/B2). Input level from direct net to supply/ground.
  if (c.type === "ic_74hc08_and" || c.type === "ic_74hc04_not" ||
      c.type === "shift_register_74hc595" || c.type === "ic_74hc165" ||
      c.type === "ic_cd4017_counter") {
    const g2 = buildGraph(project, pressed);
    const level = (pp: string): boolean | null => {
      for (const node of reachable(g2, nodeKey(c.id, pp)).keys()) {
        const [comp, p2] = splitNode(node);
        if (!p2 || comp === c.id) continue;
        const src = project.components.find((x) => x.id === comp);
        if (!src) continue;
        if (BOARD_TYPES.has(src.type)) {
          if (p2 === "5V" || p2 === "3.3V") return true;
          if (p2 === "GND") return false;
        }
        if ((BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && p2 === "+") return true;
        if ((BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && p2 === "-") return false;
      }
      return null;
    };
    if (level("VCC") !== true || level("GND") !== false) return null;
    const ym = /^([1-6])Y$/.exec(pin);
    if (ym && c.type === "ic_74hc08_and") {
      const a = level(`${ym[1]}A`), b = level(`${ym[1]}B`);
      if (a === null || b === null) return null;
      return a && b ? 1023 : 0;
    }
    if (ym && c.type === "ic_74hc04_not") {
      const a = level(`${ym[1]}A`);
      if (a === null) return null;
      return a ? 0 : 1023;
    }
    const qm = /^Q([0-9])$/.exec(pin);
    if (qm && c.type === "shift_register_74hc595") {
      if (level("OE") === true) return null;
      let byte = Math.max(0, Math.min(255, Math.round(c.props.value ?? 0)));
      if (level("MR") === false) byte = 0;
      return ((byte >> Number(qm[1])) & 1) ? 1023 : 0;
    }
    if (qm && c.type === "ic_cd4017_counter") {
      const count = Math.max(0, Math.min(9, Math.round(c.props.value ?? 0)));
      return count === Number(qm[1]) ? 1023 : 0;
    }
    if (pin === "CO" && c.type === "ic_cd4017_counter") {
      const count = Math.max(0, Math.min(9, Math.round(c.props.value ?? 0)));
      return count < 5 ? 1023 : 0;
    }
    if ((pin === "QH" || pin === "QH_N") && c.type === "ic_74hc165") {
      const byte = Math.max(0, Math.min(255, Math.round(c.props.value ?? 0)));
      const bit = (byte >> 7) & 1;
      return (pin === "QH" ? bit : 1 - bit) ? 1023 : 0;
    }
    return null;
  }
  if (pin === "VRy" || pin === "Y") return clampAdc(c.props.value2, 512);
  const slider = clampAdc(c.props.value, 512);
  // Polarity truth (output-error audit 2026-12-21): the slider is the
  // physical quantity (% wet, % flame, % near), but these real module
  // outputs FALL as the quantity rises — FC-28/YL-69 soil AO is high
  // dry and falls wet, FC-37 rain AO likewise, KY-026 flame AO sits
  // near VCC in the dark and falls with flame IR, capacitive soil
  // AOUT falls wet, and FC-51 IR OUT is LOW when an obstacle is near.
  // Code must invert (1023 - analogRead) to recover the quantity;
  // teaching the raw pin as "% wet" was backwards.
  if ((c.type === "soil_moisture" || c.type === "rain_sensor" || c.type === "flame_smoke") && (pin === "AO" || pin === "DO")) {
    return 1023 - slider;
  }
  if (c.type === "capacitive_soil_v2" && pin === "AOUT") return 1023 - slider;
  if (c.type === "ir_sensor" && pin === "OUT") return 1023 - slider;
  // Comparator/switch outputs that are LOW when triggered on the real
  // part: SW-420 vibration DO, KY-038 sound DO, TCRT5000 DO (white
  // surface), break-beam receiver OUT (beam blocked). Slider = the
  // physical quantity, pin voltage falls as it rises.
  if (c.type === "vibration_sensor_sw420" && pin === "DO") return 1023 - slider;
  if (c.type === "sound_ky038" && pin === "DO") return 1023 - slider;
  if (c.type === "tcrt5000_line" && pin === "DO") return 1023 - slider;
  if (c.type === "break_beam_sensor" && pin === "OUT") return 1023 - slider;
  if (c.type === "hall_sensor" && pin === "OUT") return 1023 - slider;
  if (c.type === "ir_receiver" && pin === "OUT") return 1023 - slider; // idle HIGH, pulses LOW
  if ((c.type === "mq2_gas" || c.type === "mq135_air") && pin === "DO") return 1023 - slider;
  // ACS712 truth: OUT sits at 2.5V (raw ~512) at 0A and rises only
  // ~185mV/A, so full-scale slider current is raw ~701, never 1023.
  // Code converts: mA = (raw - 512) * fullScaleMa / 189.
  if (c.type === "current_sensor" && pin === "OUT") {
    return 512 + Math.round((slider / 1023) * 189);
  }
  return slider;
}

/** Digital outputs that are active-LOW on the real part (LOW = triggered). */
export function isActiveLow(c: Comp, pin: string): boolean {
  if (c.type === "hall_sensor" && pin === "OUT") return true;
  if ((c.type === "mq2_gas" || c.type === "mq135_air") && pin === "DO") return true;
  // FC-51 IR OUT is LOW with an obstacle; LM393 comparator DO on the
  // soil/rain/flame modules is LOW when triggered (wet / flame).
  if (c.type === "ir_sensor" && pin === "OUT") return true;
  if (c.type === "vibration_sensor_sw420" && pin === "DO") return true;
  if (c.type === "sound_ky038" && pin === "DO") return true;
  if (c.type === "tcrt5000_line" && pin === "DO") return true;
  if (c.type === "break_beam_sensor" && pin === "OUT") return true;
  if ((c.type === "soil_moisture" || c.type === "rain_sensor" || c.type === "flame_smoke") && pin === "DO") return true;
  return false;
}

/** Edge kinds that make two pins the same electrical net (no voltage
 *  drop modelled): wires, breadboard banks/rails, closed switches and
 *  buttons, conducting transistor/driver/relay paths. Resistors,
 *  diodes and regulators are NOT direct nets. */
const DIRECT_VIA = new Set(["wire", "breadboard", "button", "switch", "transistor"]);

/** Nodes in the same direct net as `start` (wires/rails/closed switches). */
function directNet(g: Map<string, Edge[]>, start: string): Set<string> {
  const seen = new Set<string>([start]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (!cur) break;
    for (const e of g.get(cur) ?? []) {
      if (!DIRECT_VIA.has(e.via) || seen.has(e.to)) continue;
      seen.add(e.to);
      queue.push(e.to);
    }
  }
  return seen;
}

/**
 * Real voltage on a board pin's net, solving the resistor network
 * (nodal analysis) against the fixed rails: board 5V/3.3V/GND and
 * battery/solar terminals. This is what makes a 10k/10k divider read
 * ~512 on A0 (not 1023), a pull-up-resistor button read LOW when
 * pressed (not HIGH), and a pull-down button read correctly — plain
 * reachability cannot tell a divider midpoint from a rail.
 * Returns null when the net has no resistive/direct path to any rail
 * (floating: the caller applies pull-up/default rules).
 */
function netVoltage(
  project: Project,
  board: Comp,
  pin: string,
  pressed: ReadonlySet<string>,
): number | null {
  const g = buildGraph(project, pressed);
  // Union-find over direct nets.
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = x;
    while (parent.get(root) !== undefined && parent.get(root) !== root) {
      root = parent.get(root) ?? root;
    }
    let cur = x;
    while (parent.get(cur) !== undefined && parent.get(cur) !== root) {
      const next = parent.get(cur) ?? root;
      parent.set(cur, root);
      cur = next;
    }
    if (!parent.has(root)) parent.set(root, root);
    return root;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const [node, edges] of g) {
    for (const e of edges) {
      if (DIRECT_VIA.has(e.via)) union(node, e.to);
    }
  }
  const resistanceOf = (c: Comp): number => {
    const r = c.props.resistance;
    return typeof r === "number" && Number.isFinite(r) && r > 0 ? r : 220;
  };
  // A 0Ω / corrupt resistor is a wire, not a divider leg.
  for (const c of project.components) {
    if (c.type !== "resistor") continue;
    const r = c.props.resistance;
    if (typeof r === "number" && (!Number.isFinite(r) || r <= 0)) {
      union(nodeKey(c.id, "A"), nodeKey(c.id, "B"));
    }
  }
  // Fixed rail voltages per net root. Conflicting rails on one net is a
  // short (Checks blocks Run); read it as 0V, the safe side.
  const fixed = new Map<string, number>();
  const setFixed = (node: string, volts: number) => {
    const root = find(node);
    const prev = fixed.get(root);
    if (prev === undefined) fixed.set(root, volts);
    else if (Math.abs(prev - volts) > 0.1) fixed.set(root, 0);
  };
  for (const c of project.components) {
    if (BOARD_TYPES.has(c.type)) {
      setFixed(nodeKey(c.id, "5V"), 5);
      setFixed(nodeKey(c.id, "3.3V"), 3.3);
      setFixed(nodeKey(c.id, "GND"), 0);
    } else if (BATTERY_TYPES.has(c.type)) {
      setFixed(nodeKey(c.id, "+"), supplyVolts(c));
      setFixed(nodeKey(c.id, "-"), 0);
    } else if (c.type === "solar_panel") {
      const frac = clampAdc(c.props.value, 700) / 1023;
      setFixed(nodeKey(c.id, "+"), Math.min(5, supplyVolts(c) * frac));
      setFixed(nodeKey(c.id, "-"), 0);
    }
  }
  const pinRoot = find(nodeKey(board.id, pin));
  const pinFixed = fixed.get(pinRoot);
  if (pinFixed !== undefined) return pinFixed;
  // Resistor edges between net roots.
  const edges: Array<{ a: string; b: string; r: number }> = [];
  for (const c of project.components) {
    if (c.type !== "resistor") continue;
    const a = find(nodeKey(c.id, "A"));
    const b = find(nodeKey(c.id, "B"));
    if (a !== b) edges.push({ a, b, r: resistanceOf(c) });
  }
  if (edges.length === 0) return null;
  // The pin net must reach a fixed rail through resistors, else floating.
  const adjacency = new Map<string, string[]>();
  for (const e of edges) {
    adjacency.set(e.a, [...(adjacency.get(e.a) ?? []), e.b]);
    adjacency.set(e.b, [...(adjacency.get(e.b) ?? []), e.a]);
  }
  const reached = new Set<string>([pinRoot]);
  const queue = [pinRoot];
  let touchesRail = false;
  while (queue.length) {
    const cur = queue.shift();
    if (!cur) break;
    if (fixed.has(cur)) touchesRail = true;
    for (const next of adjacency.get(cur) ?? []) {
      if (!reached.has(next)) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  if (!touchesRail) return null;
  // Nodal analysis over the unknown nets in the reached subnetwork.
  const unknowns = [...reached].filter((root) => !fixed.has(root));
  const index = new Map(unknowns.map((root, i) => [root, i]));
  const n = unknowns.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array.from({ length: n + 1 }, () => 0));
  for (const e of edges) {
    if (!reached.has(e.a) || !reached.has(e.b)) continue;
    const conductance = 1 / e.r;
    for (const [self, other] of [[e.a, e.b], [e.b, e.a]] as const) {
      const i = index.get(self);
      if (i === undefined) continue;
      const row = matrix[i];
      if (!row) continue;
      row[i] = (row[i] ?? 0) + conductance;
      const j = index.get(other);
      if (j !== undefined) row[j] = (row[j] ?? 0) - conductance;
      else row[n] = (row[n] ?? 0) + conductance * (fixed.get(other) ?? 0);
    }
  }
  // Gaussian elimination with partial pivoting.
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(matrix[row]?.[col] ?? 0) > Math.abs(matrix[pivot]?.[col] ?? 0)) pivot = row;
    }
    const pivotRow = matrix[pivot];
    const colRow = matrix[col];
    if (!pivotRow || !colRow || Math.abs(pivotRow[col] ?? 0) < 1e-12) return null;
    matrix[col] = pivotRow;
    matrix[pivot] = colRow;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = (matrix[row]?.[col] ?? 0) / (pivotRow[col] ?? 1);
      if (factor === 0) continue;
      for (let k = col; k <= n; k++) {
        const target = matrix[row];
        if (target) target[k] = (target[k] ?? 0) - factor * (pivotRow[k] ?? 0);
      }
    }
  }
  const pinIndex = index.get(pinRoot);
  if (pinIndex === undefined) return null;
  const row = matrix[pinIndex];
  if (!row) return null;
  const volts = (row[n] ?? 0) / (row[pinIndex] ?? 1);
  return Number.isFinite(volts) ? volts : null;
}

/** Slider signal driving this pin's direct net, if any (sensor OUT wired
 *  straight to the pin beats divider maths: the module drives the net). */
function directSignal(
  project: Project,
  board: Comp,
  pin: string,
  pressed: ReadonlySet<string>,
): { value: number; comp: Comp; pin: string } | null {
  const g = buildGraph(project, pressed);
  for (const node of directNet(g, nodeKey(board.id, pin))) {
    const [comp, p] = splitNode(node);
    if (!p || comp === board.id) continue;
    const c = project.components.find((x) => x.id === comp);
    if (!c) continue;
    const v = signalValue(project, c, p, pressed);
    if (v !== null) return { value: v, comp: c, pin: p };
  }
  return null;
}

/** Slider signal reaching the pin through any passive path (series
 *  resistor, diode in the forward direction), or null. */
function reachableSignal(
  project: Project,
  board: Comp,
  pin: string,
  pressed: ReadonlySet<string>,
): { value: number; comp: Comp; pin: string } | null {
  const g = buildGraph(project, pressed);
  // Upstream: signal current flows source -> board pin, so a reversed
  // diode between a sensor OUT and the pin blocks the reading.
  const reach = reachable(g, nodeKey(board.id, pin), "upstream");
  for (const node of reach.keys()) {
    const [comp, p] = splitNode(node);
    if (!p || comp === board.id) continue;
    const c = project.components.find((x) => x.id === comp);
    if (!c) continue;
    const v = signalValue(project, c, p, pressed);
    if (v !== null) return { value: v, comp: c, pin: p };
  }
  return null;
}

export function digitalReadValue(
  project: Project,
  pin: string,
  pressed: ReadonlySet<string>,
  pullup: boolean,
): number {
  const arduino = boardOf(project);
  if (!arduino) return pullup ? 1 : 0;
  const direct = directSignal(project, arduino, pin, pressed);
  if (direct) {
    // signalValue is pin-voltage-true (active-low parts already read
    // LOW when triggered), so digitalRead is a plain threshold.
    return direct.value > 512 ? 1 : 0;
  }
  const volts = netVoltage(project, arduino, pin, pressed);
  if (volts !== null && volts > 0) return volts >= 2.5 ? 1 : 0;
  const signal = reachableSignal(project, arduino, pin, pressed);
  if (signal) {
    return signal.value > 512 ? 1 : 0;
  }
  if (volts !== null) return 0; // held at GND / divider midpoint below threshold
  return pullup ? 1 : 0;
}

export function analogReadValue(
  project: Project,
  pin: string,
  pressed: ReadonlySet<string>,
): number {
  const arduino = boardOf(project);
  if (!arduino) return 0;
  const direct = directSignal(project, arduino, pin, pressed);
  if (direct) return direct.value;
  const volts = netVoltage(project, arduino, pin, pressed);
  if (volts !== null && volts > 0) {
    // Against the 5V ADC reference: 5V = 1023, 3.3V = ~675, a 10k/10k
    // divider midpoint = ~512. Above 5V saturates the ADC.
    return Math.max(0, Math.min(1023, Math.round((volts / 5) * 1023)));
  }
  const signal = reachableSignal(project, arduino, pin, pressed);
  if (signal) return signal.value;
  return 0;
}

/** Buzzer on/off from netlist: + reachable from a HIGH pin / 5V / battery+, − to GND. */
export function solveBuzzers(
  project: Project,
  pinValues: Record<string, number>,
  pressed: ReadonlySet<string>,
  tonePins: ReadonlyMap<number, number>,
  nowMs = 0,
): Map<string, { on: boolean; freq: number }> {
  const g = buildGraph(project, pressed, pinValues, nowMs);
  const arduino = boardOf(project);
  const out = new Map<string, { on: boolean; freq: number }>();
  for (const bz of project.components.filter((c) => c.type === "buzzer" || c.type === "speaker")) {
    const plus = reachable(g, nodeKey(bz.id, "+"), "upstream");
    const minus = reachable(g, nodeKey(bz.id, "-"), "downstream");
    let drive = 0;
    let freq = 0;
    let gnd = false;
    for (const node of plus.keys()) {
      const [comp, pin] = splitNode(node);
      const c = project.components.find((x) => x.id === comp);
      if (c && BATTERY_TYPES.has(c.type) && pin === "+") drive = 255;
      if (arduino && comp === arduino.id && pin) {
        if (pin === "5V") drive = 255;
        else if (pin.startsWith("D")) {
          drive = Math.max(drive, pinValues[pin] ?? 0);
          const f = tonePins.get(Number(pin.slice(1)));
          if (f) { freq = f; drive = Math.max(drive, 200); }
        }
      }
    }
    for (const node of minus.keys()) {
      const [comp, pin] = splitNode(node);
      const c = project.components.find((x) => x.id === comp);
      if ((c && BATTERY_TYPES.has(c.type) && pin === "-") || (arduino && comp === arduino.id && pin === "GND")) gnd = true;
      // Sink wiring (+ to 5V, − to a pin driven LOW) also sounds, and
      // tone() on the sink pin sounds too.
      if (arduino && comp === arduino.id && pin?.startsWith("D")) {
        if ((pinValues[pin] ?? 0) === 0) gnd = true;
        const f = tonePins.get(Number(pin.slice(1)));
        if (f) { freq = f; gnd = true; }
      }
    }
    // Polarity truth: + tied straight to ground, or − tied straight to
    // supply, is a reversed buzzer — silent, however reachable the
    // other rail looks through resistor paths.
    const directHas = (reach: Map<string, boolean>, test: (c: Comp | undefined, p: string) => boolean) => {
      for (const [node, viaR] of reach) {
        if (viaR) continue;
        const [comp, pin] = splitNode(node);
        if (pin && comp !== bz.id && test(project.components.find((x) => x.id === comp), pin)) return true;
      }
      return false;
    };
    if (directHas(plus, (c, p) =>
      (c !== undefined && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") && p === "-") ||
      (arduino !== undefined && c?.id === arduino.id && p === "GND"))) drive = 0;
    if (directHas(minus, (c, p) =>
      (c !== undefined && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") && p === "+") ||
      (arduino !== undefined && c?.id === arduino.id && (p === "5V" || p === "3.3V")))) gnd = false;
    // Passive buzzers only sound on tone(); active buzzers beep on DC.
    const passive = bz.type === "buzzer" && (bz.props.variant ?? "").includes("passive");
    out.set(bz.id, { on: gnd && drive > 30 && (!passive || freq > 0), freq });
  }
  return out;
}

/** Which servo component ids are wired (SIG) to a given Arduino digital pin. */
export function servosOnPin(project: Project, pinNum: number): string[] {
  const arduino = boardOf(project);
  if (!arduino) return [];
  const g = buildGraph(project, new Set());
  // Signal flows board pin -> SIG (downstream).
  const reach = reachable(g, nodeKey(arduino.id, `D${pinNum}`), "downstream");
  const ids: string[] = [];
  for (const node of reach.keys()) {
    const [comp, pin] = splitNode(node);
    const c = project.components.find((x) => x.id === comp);
    if (c && SERVO_TYPES.has(c.type) && pin === "SIG" && componentPower(project, c).ok) ids.push(c.id);
  }
  return ids;
}

/**
 * pulseIn(echoPin) echo width in µs — wiring-aware and honest:
 * returns 0 (UNKNOWN / no echo) when no HC-SR04 is wired with ECHO to
 * that board pin, when TRIG/VCC/GND are not wired, or when the slider
 * distance is out of the sensor's 2–400 cm range. Never fabricates a
 * distance for a disconnected sensor.
 */
export function ultrasonicPulseUs(project: Project, echoPinNum: number): number {
  const arduino = boardOf(project);
  if (!arduino) return 0;
  const g = buildGraph(project, new Set());
  // ECHO drives the board pin (search upstream); TRIG is driven by a
  // board pin (search upstream from TRIG back to the board).
  const echoReach = reachable(g, nodeKey(arduino.id, `D${echoPinNum}`), "upstream");
  for (const ultra of project.components.filter((c) => ULTRASONIC_TYPES.has(c.type))) {
    if (!echoReach.has(nodeKey(ultra.id, "ECHO"))) continue;
    // TRIG must reach some board digital pin; VCC a power rail; GND ground.
    const trigReach = reachable(g, nodeKey(ultra.id, "TRIG"), "upstream");
    let trigOk = false;
    for (const node of trigReach.keys()) {
      const [comp, pin] = splitNode(node);
      if (comp === arduino.id && pin?.startsWith("D")) trigOk = true;
    }
    if (!trigOk || !componentPower(project, ultra).ok) return 0;
    const cm = ultra.props.distance ?? 100;
    if (!Number.isFinite(cm) || cm < 2 || cm > 400) return 0;
    return Math.ceil(cm / 0.017);
  }
  return 0;
}

/**
 * pulseIn() width for frequency-output parts wired to the pin:
 * TCS3200 colour OUT (period shortens with light/colour response)
 * and YF-S201 flow OUT (pulse rate rises with flow). Ultrasonic
 * ECHO keeps its own honest model above. 0 = not wired/no signal.
 */
export function pulseInValue(project: Project, pinNum: number): number {
  const ultra = ultrasonicPulseUs(project, pinNum);
  if (ultra > 0) return ultra;
  const arduino = boardOf(project);
  if (!arduino) return 0;
  const pinName = nativeBoardPin(arduino.type, `D${pinNum}`);
  for (const c of project.components) {
    if (c.type !== "tcs3200" && c.type !== "water_flow_yfs201") continue;
    const wired = project.wires.some((w) =>
      (w.from.comp === c.id && w.from.pin === "OUT" && w.to.comp === arduino.id && w.to.pin === pinName) ||
      (w.to.comp === c.id && w.to.pin === "OUT" && w.from.comp === arduino.id && w.from.pin === pinName));
    if (!wired || !componentPower(project, c).ok) return 0;
    const raw = clampAdc(c.props.value, 512);
    // TCS3200: stronger colour response = shorter period (200..20us).
    // Flow: more flow = shorter pulse spacing (2000..200us).
    return c.type === "tcs3200"
      ? Math.round(200 - (raw / 1023) * 180)
      : Math.round(2000 - (raw / 1023) * 1800);
  }
  return 0;
}

/**
 * DHT library reading (readTemperature/readHumidity), wiring-aware:
 * the sensor DATA/OUT pin must reach the exact digital pin named in
 * `DHT dht(pin, DHT11)` and VCC/GND must be correct, otherwise null
 * (the sketch sees NaN = UNKNOWN, never a slider value from A0).
 * Temperature and humidity are independent channels: value maps
 * through the part's °C range (25°C default), value2 is % RH
 * (50% default).
 */
export function dhtReading(
  project: Project,
  pinNum: number,
  kind: "temperature" | "humidity",
): number | null {
  const arduino = boardOf(project);
  if (!arduino || !Number.isFinite(pinNum) || pinNum < 0) return null;
  const g = buildGraph(project, new Set());
  const reach = reachable(g, nodeKey(arduino.id, `D${pinNum}`), "upstream");
  for (const c of project.components) {
    if (c.type !== "dht11" && c.type !== "temp_humidity") continue;
    const signalPin = "DATA"; // DHT11 and DHT22 module both read on DATA
    if (!reach.has(nodeKey(c.id, signalPin))) continue;
    if (!componentPower(project, c).ok) return null;
    if (kind === "humidity") {
      return Math.round((clampAdc(c.props.value2, 512) / 1023) * 1000) / 10;
    }
    const dht22 = (c.props.variant ?? "").includes("DHT22");
    const vmin = c.props.vmin ?? (dht22 ? -40 : 0);
    const vmax = c.props.vmax ?? (dht22 ? 80 : 50);
    const raw = clampAdc(c.props.value, 512);
    return Math.round((vmin + (raw / 1023) * (vmax - vmin)) * 10) / 10;
  }
  return null;
}

/** Library type -> bench part types for I2C sensor reads. */
const I2C_LIB_PARTS: Record<string, CompType[]> = {
  Adafruit_BMP280: ["bmp280"], BMP280: ["bmp280"],
  Adafruit_BME280: ["bme280_env"], BME280: ["bme280_env"],
  Adafruit_MPR121: ["touch_sensor"], MPR121: ["touch_sensor"],
  Adafruit_BNO055: ["imu"], BNO055: ["imu"],
  MPU6050: ["mpu6050"], Adafruit_MPU6050: ["mpu6050"],
  Adafruit_SGP30: ["sgp30_air"], SGP30: ["sgp30_air"],
  MAX30105: ["max30102_spo2"], MAX30102: ["max30102_spo2"],
  Adafruit_INA219: ["ina219_current"], INA219: ["ina219_current"],
  Adafruit_APDS9960: ["apds9960_gesture"], APDS9960: ["apds9960_gesture"],
  Adafruit_TSL2561: ["tsl2561_lux"], Adafruit_VEML7700: ["veml7700_lux"],
  Adafruit_SHT31: ["sht31_temp_humidity"], SHT31: ["sht31_temp_humidity"],
  Adafruit_MLX90614: ["mlx90614_ir_thermometer"],
  HMC5883L: ["compass_hmc5883l"], Adafruit_HMC5883_Unified: ["compass_hmc5883l"],
  ADXL345: ["accel_adxl345"], Adafruit_ADXL345_Unified: ["accel_adxl345"],
  TCS34725: ["tcs34725_color"], Adafruit_TCS34725: ["tcs34725_color"],
  Adafruit_ADS1115: ["ads1115_adc"], ADS1115: ["ads1115_adc"],
  Adafruit_MCP4725: ["dac_mcp4725"],
  SimCamera: ["camera_module"],
  RTC_DS3231: ["rtc_ds3231"],
};

/**
 * I2C sensor library reading: only when the matching part is powered
 * and its SDA/SCL land on the board's real I2C pins. Otherwise null
 * (bus does not answer — UNKNOWN, never a borrowed analog value).
 */
export function i2cSensorReading(
  project: Project, libType: string,
): { raw: number; quantity: number; quantity2: number } | null {
  const types = I2C_LIB_PARTS[libType];
  const arduino = boardOf(project);
  if (!types || !arduino) return null;
  const layout = boardLayout(arduino.type);
  if (!layout) return null;
  for (const c of project.components) {
    if (!types.includes(c.type)) continue;
    if (!componentPower(project, c).ok) continue;
    const wiredTo = (pin: string, boardPin: string) => project.wires.some((w) =>
      (w.from.comp === c.id && w.from.pin === pin && w.to.comp === arduino.id && w.to.pin === boardPin) ||
      (w.to.comp === c.id && w.to.pin === pin && w.from.comp === arduino.id && w.from.pin === boardPin));
    // Camera SCCB uses SIOD/SIOC silk on the same bus pins.
    const sdaOk = wiredTo("SDA", layout.i2c.sda) || wiredTo("SIOD", layout.i2c.sda);
    const sclOk = wiredTo("SCL", layout.i2c.scl) || wiredTo("SIOC", layout.i2c.scl);
    if (!sdaOk || !sclOk) continue;
    const raw = clampAdc(c.props.value, 512);
    const vmin = c.props.vmin ?? 0;
    const vmax = c.props.vmax ?? 100;
    const quantity = vmin + (raw / 1023) * (vmax - vmin);
    const raw2 = clampAdc(c.props.value2, 512);
    const quantity2 = (raw2 / 1023) * 100;
    return { raw, quantity, quantity2 };
  }
  return null;
}

/**
 * UART module link reading: slider raw of the powered module whose
 * TX/RX are crossed to the declared board RX/TX pins (module TX ->
 * board RX pin, module RX <- board TX pin). Null when no module is
 * wired on that link — the packet never arrives, honestly.
 */
export function uartLinkReading(
  project: Project, rxPin: number, txPin: number,
): number | null {
  const arduino = boardOf(project);
  if (!arduino || rxPin < 0) return null;
  const rxName = nativeBoardPin(arduino.type, `D${rxPin}`);
  const txName = txPin >= 0 ? nativeBoardPin(arduino.type, `D${txPin}`) : null;
  for (const c of project.components) {
    if (BOARD_TYPES.has(c.type) || c.type === "breadboard") continue;
    const pins = pinDefs(c.type);
    const pair = [["TX", "RX"], ["TXD", "RXD"], ["DT", "SCK"], ["CLK", "DT"]]
      .find(([a = "", b = ""]) => pins.includes(a) && pins.includes(b));
    const tx = pair?.[0];
    const rx = pair?.[1];
    if (!tx || !rx) continue;
    const txWired = project.wires.some((w) =>
      (w.from.comp === c.id && w.from.pin === tx && w.to.comp === arduino.id && w.to.pin === rxName) ||
      (w.to.comp === c.id && w.to.pin === tx && w.from.comp === arduino.id && w.from.pin === rxName));
    if (!txWired) continue;
    if (txName) {
      const direct = project.wires.some((w) =>
        (w.from.comp === c.id && w.from.pin === rx && w.to.comp === arduino.id && w.to.pin === txName) ||
        (w.to.comp === c.id && w.to.pin === rx && w.from.comp === arduino.id && w.from.pin === txName));
      // Correct 3.3V-logic wiring reaches module RX through a
      // divider resistor (board TX -> 1k -> RXD, 2k -> GND), never
      // direct — accept that path or the packet never arrives on
      // exactly the builds Mentor teaches (Lesson 46 rover).
      const viaDivider = !direct && project.components.some((r) => {
        if (r.type !== "resistor") return false;
        const touches = (comp: string, pin: string) => project.wires.some((w) =>
          (w.from.comp === r.id && w.to.comp === comp && w.to.pin === pin) ||
          (w.to.comp === r.id && w.from.comp === comp && w.from.pin === pin));
        return touches(c.id, rx) && touches(arduino.id, txName);
      });
      if (!direct && !viaDivider) continue;
    }
    if (!componentPower(project, c).ok) return null;
    return clampAdc(c.props.value, 512);
  }
  return null;
}

/** Virtual keypad key char code; unwired/unpowered presses nothing.
 *  TTP229 needs SCL+SDO wired; matrix keypads need row/col wiring. */
export function keypadKeyReading(project: Project): number {
  const kp = project.components.find((c) =>
    c.type === "keypad" || c.type === "keypad_4x4" || c.type === "membrane_keypad_4x3");
  if (!kp || !componentPower(project, kp).ok) return 0;
  const wiredPins = new Set<string>();
  for (const w of project.wires) {
    if (w.from.comp === kp.id) wiredPins.add(w.from.pin);
    if (w.to.comp === kp.id) wiredPins.add(w.to.pin);
  }
  if (kp.type === "keypad" && !(wiredPins.has("SCL") && wiredPins.has("SDO"))) return 0;
  if (kp.type !== "keypad" && wiredPins.size < 4) return 0;
  const digit = Math.max(0, Math.min(9, Math.round(((kp.props.value ?? 512) / 1023) * 9)));
  return "0123456789".charCodeAt(digit);
}

/** Compile-true OLED code: real library include/object/begin, so the
 *  sketch students copy to Arduino IDE actually compiles (the old
 *  bare `display.println` with no declaration never did). */
export const OLED_DECLS = `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);`;
export const OLED_SETUP = `Wire.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);`;
export const LCD_DECLS = `#include <Wire.h>
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);`;
export const LCD_SETUP = `lcd.init();
  lcd.backlight();`;

/**
 * Truthful sensor-read code for catalogue templates: protocol parts
 * read through their library (DHT one-wire, I2C, TTP229 serial),
 * inverse-polarity analog parts invert the raw count, ACS712
 * converts from its 2.5V rest point. `expr` yields the physical
 * quantity in [lo,hi]; -999 = UNKNOWN (bus/sensor not answering).
 */
export function sensorReadCode(
  type: CompType, pin: string, lo: number, hi: number,
): { decls: string; setup: string; expr: string } {
  const analog = pin.startsWith("A") ? pin : "A0";
  switch (type) {
    case "temp_humidity":
    case "dht11":
      return {
        decls: `#include <DHT.h>\nDHT dht(4, ${type === "dht11" ? "DHT11" : "DHT22"}); // DATA on D4 (digital one-wire, never analog)`,
        setup: `dht.begin();`,
        expr: `(isnan(dht.readTemperature()) ? -999 : (int)dht.readTemperature())`,
      };
    case "keypad":
      return {
        decls: `// TTP229 keypad: SCL clock D12 + SDO data D11 (2-wire serial model)\nTTP229 keypad(12, 11);`,
        setup: `pinMode(12, OUTPUT);\n  pinMode(11, INPUT);`,
        expr: hi > 9 ? `map(keypad.getKey() - '0', 0, 9, ${lo}, ${hi})` : `(keypad.getKey() - '0')`,
      };
    case "touch_sensor":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_MPR121.h>\nAdafruit_MPR121 cap; // I2C touch, IRQ on D12\nint touchedPads() { int m = cap.touched(); int n = 0; for (int i = 0; i < 12; i++) { if (bitRead(m, i)) n++; } return n; }`,
        setup: `Wire.begin();\n  cap.begin(0x5A);`,
        expr: `map(touchedPads(), 0, 12, ${lo}, ${hi})`,
      };
    case "imu":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_BNO055.h>\nAdafruit_BNO055 imu; // I2C orientation, INT on D12`,
        setup: `Wire.begin();\n  imu.begin();`,
        expr: `(int)imu.getTilt()`,
      };
    case "mpu6050":
      return {
        decls: `#include <Wire.h>\n#include <MPU6050_light.h>\nMPU6050 mpu(Wire);`,
        setup: `Wire.begin();\n  mpu.begin();`,
        expr: `(int)mpu.getAngleX()`,
      };
    case "bmp280":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_BMP280.h>\nAdafruit_BMP280 bmp;`,
        setup: `Wire.begin();\n  bmp.begin(0x76);`,
        expr: `(int)(bmp.readPressure() / 100.0)`,
      };
    case "bme280_env":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_BME280.h>\nAdafruit_BME280 bme;`,
        setup: `Wire.begin();\n  bme.begin(0x76);`,
        expr: `(int)bme.readTemperature()`,
      };
    case "sht31_temp_humidity":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_SHT31.h>\nAdafruit_SHT31 sht31;`,
        setup: `Wire.begin();\n  sht31.begin(0x44);`,
        expr: `(int)sht31.readTemperature()`,
      };
    case "sgp30_air":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_SGP30.h>\nAdafruit_SGP30 sgp;`,
        setup: `Wire.begin();\n  sgp.begin();`,
        expr: `(sgp.IAQmeasure() ? (int)sgp.TVOC : -999)`,
      };
    case "max30102_spo2":
      return {
        decls: `#include <Wire.h>\n#include "MAX30105.h"\nMAX30105 particleSensor;`,
        setup: `Wire.begin();\n  particleSensor.begin(Wire, I2C_SPEED_FAST);`,
        expr: `map(constrain(particleSensor.getIR(), 0, 40920), 0, 40920, ${lo}, ${hi})`,
      };
    case "ina219_current":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_INA219.h>\nAdafruit_INA219 ina219;`,
        setup: `Wire.begin();\n  ina219.begin();`,
        expr: `(int)ina219.getCurrent_mA()`,
      };
    case "apds9960_gesture":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_APDS9960.h>\nAdafruit_APDS9960 apds;`,
        setup: `Wire.begin();\n  apds.begin();\n  apds.enableGesture(true);`,
        expr: `map(apds.readGesture(), 0, 4, ${lo}, ${hi})`,
      };
    case "tsl2561_lux":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_TSL2561_U.h>\nAdafruit_TSL2561_Unified tsl;`,
        setup: `Wire.begin();\n  tsl.begin();`,
        expr: `(int)tsl.readLux()`,
      };
    case "veml7700_lux":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_VEML7700.h>\nAdafruit_VEML7700 veml;`,
        setup: `Wire.begin();\n  veml.begin();`,
        expr: `(int)veml.readLux()`,
      };
    case "mlx90614_ir_thermometer":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_MLX90614.h>\nAdafruit_MLX90614 mlx;`,
        setup: `Wire.begin();\n  mlx.begin();`,
        expr: `(int)mlx.readObjectTempC()`,
      };
    case "compass_hmc5883l":
      return {
        decls: `#include <Wire.h>\n#include <HMC5883L.h>\nHMC5883L compass;`,
        setup: `Wire.begin();\n  compass.begin();`,
        expr: `(int)compass.readHeading()`,
      };
    case "accel_adxl345":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_ADXL345_U.h>\nAdafruit_ADXL345_Unified accel;`,
        setup: `Wire.begin();\n  accel.begin();`,
        expr: `(int)accel.getTilt()`,
      };
    case "ads1115_adc":
      return {
        decls: `#include <Wire.h>\n#include <Adafruit_ADS1X15.h>\nAdafruit_ADS1115 ads;`,
        setup: `Wire.begin();\n  ads.begin();`,
        expr: `map(ads.readADC_SingleEnded(0), 0, 16368, ${lo}, ${hi})`,
      };
    case "camera_module":
      return {
        decls: `// Simulated camera model (SCCB on I2C pins): a real OV7670 needs\n// a FIFO/frame buffer and image code — this lab models blob % only.\nSimCamera camera;`,
        setup: `Wire.begin();`,
        expr: `(int)camera.blobPercent()`,
      };
    case "soil_moisture":
    case "rain_sensor":
    case "flame_smoke":
    case "capacitive_soil_v2":
    case "hall_sensor":
    case "ir_sensor":
      // AO falls as the quantity rises: invert the raw count first.
      return {
        decls: ``, setup: ``,
        expr: `map(1023 - analogRead(${analog}), 0, 1023, ${lo}, ${hi})`,
      };
    case "current_sensor":
      // ACS712 OUT rests at 2.5V (raw 512) at 0A, +185mV/A.
      return {
        decls: ``, setup: ``,
        expr: `constrain((analogRead(${analog}) - 512) * ${hi} / 189, ${lo}, ${hi})`,
      };
    default:
      return {
        decls: ``, setup: ``,
        expr: `map(analogRead(${analog}), 0, 1023, ${lo}, ${hi})`,
      };
  }
}

/** UART module read code (SoftwareSerial D10 RX / D11 TX). The slider
 *  sends one simulated packet byte per loop; -999 = no module wired. */
export function uartReadCode(lo: number, hi: number): { decls: string; setup: string; expr: string } {
  return {
    decls: `#include <SoftwareSerial.h>\nSoftwareSerial link(10, 11); // RX=D10 <- module TX, TX=D11 -> module RX`,
    setup: `link.begin(9600);`,
    expr: `(link.available() ? map(link.read(), 0, 255, ${lo}, ${hi}) : -999)`,
  };
}

/** MCP3008 channel raw (0..1023) from the part wired to CHn, or null. */
export function mcpChannelRaw(project: Project, channel: number): number | null {
  const adc = project.components.find((c) => c.type === "mcp3008_adc");
  if (!adc || !componentPower(project, adc).ok) return null;
  const wire = project.wires.find((w) =>
    (w.from.comp === adc.id && w.from.pin === `CH${channel}`) ||
    (w.to.comp === adc.id && w.to.pin === `CH${channel}`));
  if (!wire) return null;
  const otherId = wire.from.comp === adc.id ? wire.to.comp : wire.from.comp;
  const other = project.components.find((c) => c.id === otherId);
  if (!other || !componentPower(project, other).ok) return null;
  // ADC reads the pin VOLTAGE, so polarity-true parts (soil/rain/flame
  // AO falls as the quantity rises) report inverted raw here too.
  const otherPin = wire.from.comp === adc.id ? wire.to.pin : wire.from.pin;
  const voltage = signalValue(project, other, otherPin, new Set());
  return voltage === null ? clampAdc(other.props.value, 512) : clampAdc(voltage, 512);
}

/** Pi climate reading from the fitted part's own sliders (label truth:
 *  slider label, Serial and OLED all show the same integer). */
export function piClimateReading(
  project: Project, kind: string,
): { temperature: number; humidity: number; pressure: number } | null {
  const types: Record<string, CompType[]> = {
    DHT22: ["temp_humidity", "dht11"],
    BMP280: ["bmp280"],
    BME280: ["bme280_env"],
  };
  const comp = project.components.find((c) => (types[kind] ?? []).includes(c.type));
  if (!comp || !componentPower(project, comp).ok) return null;
  const mapped = (raw: number, lo: number, hi: number) =>
    Math.trunc(lo + (clampAdc(raw, 512) / 1023) * (hi - lo));
  if (kind === "BMP280") {
    const pressure = mapped(comp.props.value ?? 512, 990, 1030);
    return { temperature: Math.round((25 + (pressure - 1013) * 0.1) * 10) / 10, humidity: 0, pressure };
  }
  if (kind === "BME280") {
    // Slider = temperature 15..40C (never the hPa range: that read
    // ~1013C in Pi Weather). Humidity is the second slider; pressure
    // derives coherently (hotter air, slightly lower pressure).
    const temperature = mapped(comp.props.value ?? 512, 15, 40);
    return {
      temperature,
      humidity: mapped(comp.props.value2 ?? 562, 0, 100),
      pressure: Math.round(1013 - (temperature - 25) * 0.8),
    };
  }
  return {
    temperature: mapped(comp.props.value ?? 660, comp.props.vmin ?? 0, comp.props.vmax ?? 50),
    humidity: mapped(comp.props.value2 ?? 560, 0, 100),
    pressure: 1013,
  };
}

export interface ActuatorState { on: boolean; level: number } // level 0..1

/** Motors/fans/pumps/relays/displays driven from the netlist.
 *  Every actuator/display kind part is solved generically so all 206
 *  palette parts behave: drive comes from its SIG/DIN/IN/DATA/VCC/+
 *  pin reaching a HIGH board pin or a supply, AND the part must be
 *  correctly powered (VCC/GND) — a relay with SIG HIGH but no VCC/GND
 *  stays OFF, truthfully. +/- parts also need their − pin grounded. */
export function solveActuators(
  project: Project,
  pinValues: Record<string, number>,
  pressed: ReadonlySet<string>,
  nowMs = 0,
): Map<string, ActuatorState> {
  const g = buildGraph(project, pressed, pinValues, nowMs);
  const board = boardOf(project);
  const out = new Map<string, ActuatorState>();
  const skip = new Set<CompType>(["led", "rgb_led", "buzzer", "speaker", ...SERVO_TYPES]);
  const drivePinsOf = (c: Comp): string[] => {
    const pins = pinDefs(c.type);
    // One primary drive pin (SIG before VCC, so a powered relay with
    // SIG LOW stays OFF); traffic-light channels and stepper coils
    // are all drive pins.
    if (c.type === "traffic_light_module") return ["R", "Y", "G"];
    if (c.type === "seven_segment") return ["a", "b", "c", "d", "e", "f", "g", "dp"];
    if (c.type === "led_bar_graph") return pins.filter((x) => /^A\d+$/.test(x));
    if (c.type === "tft_display") return ["SDI", "SCK", "CS", "DC"];
    if (c.type === "stepper_nema17") return ["A+", "A-", "B+", "B-"];
    const pref = ["SIG", "DIN", "IN1", "AIN1", "STEP", "DATA", "VCC", "CLK", "+"];
    const found = pref.find((x) => pins.includes(x));
    return found ? [found] : pins.filter((x) => x !== "GND" && x !== "-").slice(0, 1);
  };
  for (const c of project.components) {
    const kind = COMP_META[c.type]?.kind;
    if (((kind !== "actuator" && kind !== "display") && c.type !== "shift_register_74hc595") || skip.has(c.type)) continue;
    let drive = 0;
    let supply = 5;
    for (const drivePin of drivePinsOf(c)) {
      const driveReach = reachable(g, nodeKey(c.id, drivePin), "upstream");
      // Polarity truth: a drive pin tied straight to ground sits at
      // 0V — reachability through a pot track must not spin the load.
      let grounded = false;
      for (const [node, viaR] of driveReach) {
        if (viaR) continue;
        const [comp, pin] = splitNode(node);
        const src = project.components.find((x) => x.id === comp);
        if (pin && comp !== c.id && (
          (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pin === "-") ||
          (board !== undefined && comp === board.id && pin === "GND"))) grounded = true;
      }
      if (grounded) continue;
      for (const node of driveReach.keys()) {
        const [comp, pin] = splitNode(node);
        const src = project.components.find((x) => x.id === comp);
        if (src && BATTERY_TYPES.has(src.type) && pin === "+") {
          drive = Math.max(drive, 255);
          supply = Math.max(supply, supplyVolts(src));
        }
        if (src?.type === "solar_panel" && pin === "+") {
          drive = Math.max(drive, Math.round((clampAdc(src.props.value, 700) / 1023) * 255));
          supply = Math.max(supply, supplyVolts(src) * (clampAdc(src.props.value, 700) / 1023));
        }
        if (board && comp === board.id && pin) {
          if (pin === "5V") drive = Math.max(drive, 255);
          else if (pin === "3.3V") { drive = Math.max(drive, 168); supply = Math.min(supply, 3.3); }
          else if (pin.startsWith("D") || pin.startsWith("GPIO")) drive = Math.max(drive, pinValues[pin] ?? 0);
        }
      }
    }
    // Multi-input drivers run from any IN/ENA/ENB/PWM pin too.
    if (board) {
      for (const ip of pinDefs(c.type)) {
        if (!/^(IN\d|ENA|ENB|PWMA|PWMB|AIN\d|BIN\d)$/.test(ip)) continue;
        for (const node of reachable(g, nodeKey(c.id, ip), "upstream").keys()) {
          const [comp, pin] = splitNode(node);
          if (comp === board.id && pin && (pin.startsWith("D") || pin.startsWith("GPIO"))) {
            drive = Math.max(drive, pinValues[pin] ?? 0);
          }
        }
      }
    }
    // Truth gates: correct VCC/GND, and − grounded for two-wire loads.
    let powered = componentPower(project, c).ok;
    const pins = pinDefs(c.type);
    if (powered && pins.includes("-")) {
      powered = false;
      for (const node of reachable(g, nodeKey(c.id, "-"), "downstream").keys()) {
        const [comp, pin] = splitNode(node);
        const src = project.components.find((x) => x.id === comp);
        if (board && comp === board.id && (pin === "GND" || (pin?.startsWith("D") && (pinValues[pin] ?? 0) === 0))) powered = true;
        if (src && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && pin === "-") powered = true;
      }
    }
    if (!powered) drive = 0;
    // No-code pot speed control: load fed through a WIPER follows knob.
    if (!board && drive > 0 && pins.includes("+")) {
      for (const node of reachable(g, nodeKey(c.id, "+"), "upstream").keys()) {
        const [comp, pin] = splitNode(node);
        const src = project.components.find((x) => x.id === comp);
        if (src && pin === "WIPER" && /potentiometer/.test(src.type)) {
          drive = Math.round(drive * (clampAdc(src.props.value, 512) / 1023));
        }
      }
    }
    // PWM truth through a MOSFET driver: the load is fed from the rail
    // (drive 255 upstream), but its real level is the SIG pin's PWM
    // duty — a fan at analogWrite(85) must not read full speed.
    if (board && drive > 0 && pins.includes("+")) {
      const up = reachable(g, nodeKey(c.id, "+"), "upstream");
      for (const s of project.components) {
        if (s.type !== "mosfet_module_irf520" || !up.has(nodeKey(s.id, "OUT+"))) continue;
        for (const node of reachable(g, nodeKey(s.id, "SIG"), "upstream").keys()) {
          const [comp, pin] = splitNode(node);
          if (comp === board.id && pin && (pin.startsWith("D") || pin.startsWith("GPIO"))) {
            drive = Math.min(drive, pinValues[pin] ?? 0);
          }
        }
      }
    }
    // PWM truth through an H-bridge (browser-318 New 52/61/92): the
    // motor + reaches driver VCC through the conducting bridge, so
    // upstream drive reads 255 while the driver itself runs at the
    // IN/ENA PWM duty. Cap the motor by its own channel inputs so
    // driver % and motor % always agree.
    if (board && drive > 0 && pins.includes("+")) {
      const channelInputs: Record<string, string[]> = {
        OUT1: ["IN1", "IN2"], OUT2: ["IN1", "IN2"],
        OUT3: ["IN3", "IN4"], OUT4: ["IN3", "IN4"],
        AO1: ["AIN1", "AIN2"], AO2: ["AIN1", "AIN2"],
        BO1: ["BIN1", "BIN2"], BO2: ["BIN1", "BIN2"],
        "1A": ["STEP"], "1B": ["STEP"], "2A": ["STEP"], "2B": ["STEP"],
      };
      const enableOf: Record<string, string> = {
        OUT1: "ENA", OUT2: "ENA", OUT3: "ENB", OUT4: "ENB",
        AO1: "PWMA", AO2: "PWMA", BO1: "PWMB", BO2: "PWMB",
      };
      for (const w of project.wires) {
        const ends = [w.from, w.to];
        const mine = ends.find((e) => e.comp === c.id && (e.pin === "+" || e.pin === "-"));
        const other = ends.find((e) => e.comp !== c.id);
        if (!mine || !other) continue;
        const drv = project.components.find((x) => x.id === other.comp);
        if (!drv || !/motor_driver/.test(drv.type)) continue;
        const inputs = channelInputs[other.pin];
        if (!inputs) continue;
        const inputLevel = (pin: string): number | null => {
          let best: number | null = null;
          for (const node of reachable(g, nodeKey(drv.id, pin), "upstream").keys()) {
            const [comp, pp] = splitNode(node);
            if (comp !== board.id || !pp) continue;
            if (pp === "5V") best = Math.max(best ?? 0, 255);
            else if (pp.startsWith("D") || pp.startsWith("GPIO")) best = Math.max(best ?? 0, pinValues[pp] ?? 0);
          }
          return best;
        };
        const en = enableOf[other.pin] ? inputLevel(enableOf[other.pin] as string) : null;
        const levels = inputs.map(inputLevel).filter((v): v is number => v !== null);
        const cap = en !== null ? en : levels.length ? Math.max(...levels) : null;
        if (cap !== null) drive = Math.min(drive, cap);
      }
    }
    // A display with power but no data/clock signal wired shows
    // nothing — VCC alone must not count as "on" (OLED with SDA/SCL
    // floating stayed lit in the solver).
    if (kind === "display" && drive > 0) {
      const signalPins = pins.filter((p) => ["SDA", "SCL", "DIN", "CLK", "DIO", "SIG", "DATA", "SCK", "SDI", "a", "b", "c", "d", "e", "f", "g", "dp"].includes(p));
      const signalWired = signalPins.some((p) =>
        project.wires.some((w) => (w.from.comp === c.id && w.from.pin === p) || (w.to.comp === c.id && w.to.pin === p)));
      if (signalPins.length && !signalWired) drive = 0;
    }
    // Variant rated voltage is functional: a 12V motor/fan/pump on a 5V
    // bench runs weak; a 12V relay/solenoid/electromagnet coil will not
    // pull in at all until the supply reaches ~70% of its rating.
    const rated = ratedVolts(c);
    if (rated && drive > 0) {
      const pullIn = c.type.startsWith("relay") || c.type === "solenoid" || c.type === "electromagnet";
      if (pullIn && supply < rated * 0.7) drive = 0;
      else drive = Math.round(drive * Math.min(1, supply / rated));
    }
    // Gear ratio / pump flow variants change output level.
    if (c.type === "dc_gear_motor" && (c.props.variant ?? "").includes("1:120")) drive = Math.round(drive * 0.7);
    if (c.type === "water_pump_12v" && (c.props.variant ?? "").includes("600")) drive = Math.min(255, Math.round(drive * 1.15));
    out.set(c.id, { on: drive > 25, level: drive / 255 });
  }
  return out;
}

/** RGB LED channel levels 0..255 from the netlist. */
export function solveRgb(
  project: Project,
  pinValues: Record<string, number>,
  pressed: ReadonlySet<string>,
  nowMs = 0,
): Map<string, { r: number; g: number; b: number }> {
  const g = buildGraph(project, pressed, pinValues, nowMs);
  const board = boardOf(project);
  const out = new Map<string, { r: number; g: number; b: number }>();
  for (const c of project.components.filter((x) => x.type === "rgb_led")) {
    const chan = (pin: string): number => {
      let v = 0;
      const reach = reachable(g, nodeKey(c.id, pin), "upstream");
      // Polarity truth: channel tied straight to ground is dark.
      for (const [node, viaR] of reach) {
        if (viaR) continue;
        const [comp, p] = splitNode(node);
        const src = project.components.find((x) => x.id === comp);
        if (p && comp !== c.id && (
          (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && p === "-") ||
          (board !== undefined && comp === board.id && p === "GND"))) return 0;
      }
      for (const node of reach.keys()) {
        const [comp, p] = splitNode(node);
        if (board && comp === board.id && p && (p.startsWith("D") || p.startsWith("GPIO"))) v = Math.max(v, pinValues[p] ?? 0);
        if (board && comp === board.id && p === "5V") v = 255;
        // No-microcontroller RGB: channel through resistor/switch to
        // battery + (or sunlit solar +) lights that colour.
        const src = project.components.find((x) => x.id === comp);
        if (src && BATTERY_TYPES.has(src.type) && p === "+") v = 255;
        if (src?.type === "solar_panel" && p === "+") v = Math.max(v, Math.round((clampAdc(src.props.value, 700) / 1023) * 255));
      }
      return v;
    };
    // Common-anode channel: brightness is how hard the pin sinks
    // toward GND. Floating channel = dark (not full-on), GND = full,
    // PWM value v = 255-v, 5V = dark.
    const chanAnode = (pin: string): number => {
      let best: number | null = null;
      for (const node of reachable(g, nodeKey(c.id, pin), "downstream").keys()) {
        const [comp, p] = splitNode(node);
        if (!board || comp !== board.id || !p) continue;
        if (p === "GND") best = 255;
        else if (p.startsWith("D") || p.startsWith("GPIO")) best = Math.max(best ?? 0, 255 - (pinValues[p] ?? 0));
        else if (p === "5V") best = Math.max(best ?? 0, 0);
      }
      return best ?? 0;
    };
    const gndOk = componentPower(project, c).ok;
    const anode = (c.props.variant ?? "").includes("anode");
    out.set(c.id, gndOk
      ? anode
        ? { r: chanAnode("R"), g: chanAnode("G"), b: chanAnode("B") }
        : { r: chan("R"), g: chan("G"), b: chan("B") }
      : { r: 0, g: 0, b: 0 });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export interface Check {
  ok: boolean;
  text: string;
  /** error = dangerous (short); warn = unwired/miswired. BOTH hard-block
   *  Simulate in the pre-flight check — no fake readings, ever.
   *  advice = real-life safety note (motor direct from a pin, shared LED
   *  resistor…): shown in Checks, does NOT block the simulation, because
   *  the simulator itself is safe — but a real board would not be.
   *  todo = display-only calm guidance during a guided build (pin not
   *  wired YET); validateProject never emits it — App re-labels
   *  not-yet-wired warnings while a Mentor build is incomplete, and
   *  Run pre-flight still blocks on the underlying warning. */
  severity?: "error" | "warn" | "ok" | "advice" | "todo";
  /** Part this issue belongs to, so the Checks panel can locate it. */
  compId?: string;
  /** Pin this issue is about, when one pin is responsible. */
  pin?: string;
}

/** Expected connection for a pin name — used by warnings + the
 *  206-part mistake catalogue so every message names the fix. */
export function expectedConnection(pin: string): string {
  if (/^GPIO\d+$/.test(pin)) return "a 3.3V part signal (Pi GPIO, Python gpiozero — never 5V)";
  if (pin === "VCC" || pin === "VIN" || pin === "VDD" || pin === "VS" || pin === "+5V") return "board 5V (or 3.3V)";
  if (pin === "VIN+") return "the load supply + in series with the load (INA219 shunt input / IRF520 load terminal — not the module logic VCC)";
  if (pin === "VIN-") return "onward to the load (INA219 shunt output) or the load supply − return (IRF520)";
  if (pin === "WIPER") return "an analog pin (A0-A3) — pot wiper reads the divider voltage";
  if (pin === "VOUT" || pin === "Vo") return "an analog pin (A0-A3) — analog voltage output";
  if (pin === "SDO") return "a digital INPUT pin (serial data out — TTP229, not I2C)";
  if (pin === "SIOD") return "board A4 (OV7670 SCCB data, I2C-like)";
  if (pin === "SIOC") return "board A5 (OV7670 SCCB clock, I2C-like)";
  if (pin === "SDI") return "board D11 (SPI MOSI — TFT data in, not I2C SDA)";
  if (/^[a-g]$/.test(pin) || pin === "dp") return "a digital/PWM pin through 220Ω (segment drive)";
  if (/^A(?:[1-9]|10)$/.test(pin)) return "a digital/PWM pin through 220Ω (LED bar anode)";
  if (/^K(?:[1-9]|10)$/.test(pin)) return "board GND (LED bar cathode)";
  if (pin === "3V3") return "board 3.3V (never 5V)";
  if (pin === "GND" || pin === "GND2" || pin === "-") return "board GND (either GND hole grounds the module)";
  if (pin === "+") return "a HIGH digital pin, 5V, or battery +";
  if (pin === "SDA") return "board A4 (I2C data)";
  if (pin === "SCL") return "board A5 (I2C clock)";
  if (pin === "TRIG") return "a digital OUTPUT pin";
  if (pin === "ECHO") return "a digital INPUT pin (pulseIn)";
  if (pin === "INT" || pin === "IRQ" || pin === "ALR" || pin === "STATE" || pin === "BUSY")
    return "a digital INPUT pin (status/interrupt output from the part)";
  if (pin === "SIG" || pin === "DIN" || pin === "DATA" || pin.startsWith("IN") || pin === "STEP")
    return "a digital/PWM OUTPUT pin";
  if (pin === "OE") return "board GND (output enable, active LOW) or a digital pin";
  if (pin === "BUSY") return "a digital INPUT pin (LOW while playing)";
  if (pin === "TX" || pin === "TXD") return "a board RX / digital INPUT pin";
  if (pin === "RX" || pin === "RXD") return "a board TX / digital OUTPUT pin";
  if (pin === "COM" || /^COM\d$/.test(pin)) return "the load supply (battery + / 5V) — relay contact common";
  if (pin === "NO" || /^NO\d$/.test(pin)) return "the load (motor/pump/LED +) — relay contact, closes when ON";
  if (pin === "NC" || /^NC\d$/.test(pin)) return "the load that must run while the relay is OFF — normally-closed contact";
  if (/^OUT[1-4]$/.test(pin) || /^[AB]O[12]$/.test(pin) || /^[12][AB]$/.test(pin))
    return "a motor terminal (+ or −) — driver output, never a board pin";
  if (pin === "OUT+") return "the heavy load + (motor/pump/lamp)";
  if (pin === "OUT-") return "the heavy load − / supply GND return";
  if (/^CH(?:[0-9]|1[0-5])$/.test(pin)) return "a servo SIG pin (PCA9685 channel output, I2C 0x40)";
  if (pin === "ENA" || pin === "ENB" || pin === "PWMA" || pin === "PWMB")
    return "a PWM pin (D3/D5/D6/D9/D10/D11) for speed, or 5V for full speed";
  if (pin === "STBY") return "board 5V (driver awake) or a digital OUTPUT";
  if (pin === "DIR") return "a digital OUTPUT pin (stepper direction)";
  if (pin === "EN") return "board GND (driver enabled, active LOW) or a digital pin";
  if (pin === "anode") return "the signal/5V side through a 220Ω resistor (+ leg)";
  if (pin === "cathode") return "GND (− leg, shorter)";
  return "a matching board pin";
}

export interface RequiredPin {
  pin: string;
  expected: string;
  role: "power" | "ground" | "signal" | "load" | "other";
}

/**
 * Required-pin metadata for every one of the 207 part types: each
 * pin, what it expects to connect to, and its electrical role
 * (power/ground expectations and polarity live here + in
 * componentPower/validateProject). Breadboard holes are a grid,
 * not required pins.
 */
export function requiredPins(type: CompType): RequiredPin[] {
  if (type === "breadboard") {
    return [
      { pin: "+ rail", expected: "board 5V", role: "power" },
      { pin: "− rail", expected: "board GND", role: "ground" },
      { pin: "a–j holes", expected: "component legs / jumper wires (rows connect across)", role: "other" },
    ];
  }
  return pinDefs(type).map((pin) => ({
    pin,
    expected: expectedConnection(pin),
    role: pin === "VCC" || pin === "3V3" || pin === "+5V" || pin === "5V" || pin === "VIN" || pin === "VDD" || pin === "VS" || pin === "IN+" || pin === "BAT+"
      ? "power"
      : pin === "GND" || pin === "GND2" || pin === "-" || pin === "S-GND" || pin === "IN-" || pin === "OUT-" || pin === "BAT-" || pin === "cathode"
        ? "ground"
        : pin === "COM" || pin === "NO" || pin === "NC" || pin === "OUT+" || pin === "OUT-" || pin === "A+" || pin === "A-" || pin === "B+" || pin === "B-" || /^CH(?:[0-9]|1[0-5])$/.test(pin) ||
          /^COM\d$/.test(pin) || /^NO\d$/.test(pin) || /^NC\d$/.test(pin) || /^OUT[1-4]$/.test(pin) || /^[AB]O[12]$/.test(pin) || /^[12][AB]$/.test(pin)
          ? "load"
          : "signal",
  }));
}

/**
 * Full mistake finder. Every problem names the part, the pin and the
 * expected connection. Short circuits are errors (Run is blocked);
 * miswired/unpowered parts are warnings and those parts truthfully
 * read UNKNOWN/0 or stay OFF in the simulation.
 */
export function validateProject(project: Project): Check[] {
  const checks: Check[] = [];
  const byId = new Map(project.components.map((c) => [c.id, c]));
  const arduino = boardOf(project);
  const g = buildGraph(project, new Set());
  const wiredEnds = new Set<string>();
  for (const w of project.wires) {
    wiredEnds.add(nodeKey(w.from.comp, w.from.pin));
    wiredEnds.add(nodeKey(w.to.comp, w.to.pin));
  }
  const isWired = (c: Comp, pin: string) => wiredEnds.has(nodeKey(c.id, pin));

  const dangling: Array<{ compId?: string; pin: string; text: string }> = [];
  for (const w of project.wires) {
    for (const end of [w.from, w.to]) {
      const c = byId.get(end.comp);
      if (c && BOARD_LAYOUTS[c.type] && /^NC\d?$/.test(end.pin)) dangling.push({ compId: c.id, pin: end.pin,
        text: `${compLabel(c)} pin NC is a real hole but Not Connected inside the board — a wire there does nothing. Move it to a named pin` });
    }
  }
  for (const w of project.wires) {
    for (const end of [w.from, w.to]) {
      const c = byId.get(end.comp);
      if (!c || !pinDefs(c.type).includes(end.pin)) {
        dangling.push({
          compId: c?.id, pin: end.pin,
          text: c
            ? `A wire points at a pin that does not exist: ${compLabel(c)} pin ${displayPinName(end.pin)} is not a real pin on that part — delete that wire, then drag from a real pin dot`
            : `A wire points at a pin that does not exist: pin ${displayPinName(end.pin)} on a part that is no longer on the bench — delete that wire`,
        });
      }
    }
  }
  if (dangling.length === 0) {
    checks.push({ ok: true, severity: "ok", text: "Every wire lands on a real component pin" });
  } else {
    for (const d of dangling) checks.push({ ok: false, severity: "error", compId: d.compId, pin: d.pin, text: d.text });
  }

  // Duplicate wires + wire from a pin to itself
  const seenWires = new Set<string>();
  let dup = 0;
  for (const w of project.wires) {
    const a = nodeKey(w.from.comp, w.from.pin);
    const b = nodeKey(w.to.comp, w.to.pin);
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (a === b || seenWires.has(key)) dup += 1;
    seenWires.add(key);
  }
  if (dup) checks.push({ ok: false, severity: "warn", text: `${dup} duplicate/self wire(s) — delete the extra wire` });

  // Shorts: supply straight to ground through wires/breadboard/passives
  // that conduct (resistor/capacitor/diode-reverse paths do not short).
  const shorts: string[] = [];
  // Breadboard rails/rows are ONE net in the graph by design, so
  // joining a rail is never a "short" — only a supply net that truly
  // reaches GND (named, with the path) is.
  const shortPath = (aNode: string, bNode: string): string[] | null => {
    const prev = new Map<string, string | null>([[aNode, null]]);
    const queue = [aNode];
    while (queue.length) {
      const n = queue.shift();
      if (!n) break;
      if (n === bNode) {
        const path: string[] = [];
        let cur: string | null = n;
        while (cur) { path.unshift(cur); cur = prev.get(cur) ?? null; }
        return path;
      }
      for (const e of g.get(n) ?? []) {
        if (e.via === "resistor" || e.via === "capacitor" || e.dir === "rev" || prev.has(e.to)) continue;
        prev.set(e.to, n);
        queue.push(e.to);
      }
    }
    return null;
  };
  const nameNode = (node: string): string => {
    const [compId, pin] = splitNode(node);
    const c = compId ? byId.get(compId) : undefined;
    return c && pin ? `${compLabel(c)} ${displayPinName(pin)}` : node;
  };
  const shortText = (a: string, b: string, label: string): string | null => {
    const path = shortPath(a, b);
    if (!path) return null;
    const shown = path.length <= 6 ? path : [...path.slice(0, 3), "…", ...path.slice(-2)];
    return `SHORT CIRCUIT: ${label} — path: ${shown.map((n) => n === "…" ? "…" : nameNode(n)).join(" → ")}. Remove one wire on that path`;
  };
  if (arduino) {
    for (const [a, b, label] of [
      ["5V", "GND", "5V is wired straight to GND"],
      ["3.3V", "GND", "3.3V is wired straight to GND"],
      ["5V", "3.3V", "5V is wired straight to 3.3V"],
    ] as const) {
      const t = shortText(nodeKey(arduino.id, a), nodeKey(arduino.id, b), label);
      if (t) shorts.push(t);
    }
  }
  for (const c of project.components) {
    if (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") {
      const t = shortText(nodeKey(c.id, "+"), nodeKey(c.id, "-"), `${compLabel(c)} + is wired straight to −`);
      if (t) shorts.push(t);
    }
  }
  // Pressed/closed shorts (lane10 B3 / lane13 B4): a button/switch
  // joining 5V-GND or two outputs only shorts when pressed — the
  // rest-state graph never sees it. Re-run supply pairs with every
  // switch closed and label it state-dependent.
  {
    const pressedIds = new Set(project.components
      .filter((c) => AB_SWITCH_TYPES.has(c.type) || SPDT_TYPES.has(c.type)).map((c) => c.id));
    if (pressedIds.size && arduino) {
      const gP = buildGraph(project, pressedIds);
      const pathIn = (gg: typeof g, aNode: string, bNode: string): boolean => {
        const seen = new Set([aNode]); const q = [aNode];
        while (q.length) {
          const n = q.shift(); if (!n) break;
          if (n === bNode) return true;
          for (const e of gg.get(n) ?? []) {
            if (e.via === "resistor" || e.via === "capacitor" || e.dir === "rev" || seen.has(e.to)) continue;
            seen.add(e.to); q.push(e.to);
          }
        }
        return false;
      };
      for (const [a, b, label] of [["5V", "GND", "5V to GND"], ["3.3V", "GND", "3.3V to GND"], ["5V", "3.3V", "5V to 3.3V"]] as const) {
        const aN = nodeKey(arduino.id, a), bN = nodeKey(arduino.id, b);
        if (!pathIn(g, aN, bN) && pathIn(gP, aN, bN)) {
          shorts.push(`SHORT CIRCUIT when pressed/closed: pressing/closing the button/switch joins ${label} with no part in between — wire the button to a digital input pin with a pull-up/pull-down instead, never straight across the supply`);
        }
      }
      for (const c of project.components) {
        if (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") {
          const aN = nodeKey(c.id, "+"), bN = nodeKey(c.id, "-");
          if (!pathIn(g, aN, bN) && pathIn(gP, aN, bN)) {
            shorts.push(`SHORT CIRCUIT when pressed/closed: pressing/closing the button/switch shorts ${compLabel(c)} + straight to − — put the switch in series with a load, never across the battery`);
          }
        }
      }
    }
  }
  checks.push(shorts.length
    ? { ok: false, severity: "error", compId: arduino?.id, text: [...new Set(shorts)].join(" · ") }
    : { ok: true, severity: "ok", text: "No power-to-GND short circuit" });
  // VIN/RESET/AREF/IOREF are not signal/load pins (lane13 B8).
  if (arduino) {
    for (const w of project.wires) {
      for (const [end, other] of [[w.from, w.to], [w.to, w.from]] as const) {
        if (end.comp !== arduino.id) continue;
        const oc = byId.get(other.comp);
        if (!oc || oc.type === "breadboard") continue;
        if (end.pin === "RESET" || end.pin === "AREF" || end.pin === "IOREF") {
          checks.push({ ok: false, severity: "warn", compId: arduino.id, pin: end.pin,
            text: `${compLabel(oc)} ${other.pin} is wired to board ${end.pin} — ${end.pin} is not an output or load pin (RESET restarts the board, AREF/IOREF are references). Move that wire to a D pin (through 220Ω for an LED) or to 5V/GND as Mentor named.` });
        } else if (end.pin === "VIN" && !(BATTERY_TYPES.has(oc.type) || oc.type === "solar_panel" || other.pin === "+")) {
          checks.push({ ok: false, severity: "warn", compId: arduino.id, pin: "VIN",
            text: `${compLabel(oc)} ${other.pin} is wired to board VIN — VIN is the board's power INPUT (7–12V in), not a supply output for parts. Power parts from 5V/3.3V or a battery pack; feed VIN only from a 7–12V supply +.` });
        }
      }
    }
  }

  // No board at all (even an empty bench cannot simulate without one).
  // An ESP8266 NodeMCU alone is named honestly: its 3V3/GND holes do
  // power modules, but this lab's sketch drives a Controller Board.
  if (!arduino) {
    const hasEsp8266 = project.components.some((c) => c.type === "esp8266_wifi");
    if (isNoCodeProject(project)) {
      checks.push({ ok: true, severity: "ok", text: "No microcontroller, no computer code — battery/solar circuit. Press Run to power it, then use the switches, buttons and sliders under the bench." });
    } else {
      checks.push({ ok: false, severity: "warn", text: hasEsp8266
        ? "ESP8266 board is on the bench and its 3V3/GND holes can power modules, but the sketch in this lab drives a Controller Board — add one (e.g. Arduino Uno) so code can drive the circuit"
        : "No controller board and no battery/solar supply on the bench — add a Controller Board for code projects, or a Battery Pack / Solar Panel for a no-code circuit" });
    }
  }
  // More than one board: one sketch drives the first board only.
  const boards = project.components.filter((c) => BOARD_TYPES.has(c.type));
  if (boards.length > 1) {
    checks.push({
      ok: false, severity: "warn", compId: boards[1]?.id,
      text: `${boards.length} controller boards share one sketch — only the first board (${boards[0] ? compLabel(boards[0]) : "board"}) is driven by the code; remove the extra board or expect its pins to stay OFF`,
    });
  }

  // Floating breadboard rails + missing common ground + battery
  // overvoltage into board pins (2000-Bug Lab lanes 4/7/10: cutting
  // board GND → − rail, battery-powering a part with no common GND,
  // and 9V into the 5V pin all used to pass Checks silently).
  if (arduino) {
    const reachHasNode = (fromNode: string, test: (comp: Comp | undefined, pin: string) => boolean): boolean => {
      for (const node of reachable(g, fromNode).keys()) {
        const [compId, pin] = splitNode(node);
        if (pin && test(byId.get(compId), pin)) return true;
      }
      return false;
    };
    const isGroundNode = (c: Comp | undefined, pin: string) =>
      (c?.id === arduino.id && pin === "GND") ||
      (c !== undefined && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") && pin === "-");
    const isSupplyNode = (c: Comp | undefined, pin: string) =>
      (c?.id === arduino.id && (pin === "5V" || pin === "3.3V")) ||
      (c !== undefined && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") && pin === "+");
    for (const bb of project.components.filter((c) => c.type === "breadboard" && !(c.props.variant ?? "").includes("perfboard"))) {
      // A rail that parts actually use for GND/VCC but that never
      // reaches a real ground/supply is floating — those parts are OFF.
      const railUsers = (sign: "+" | "-") => project.wires.some((w) =>
        [w.from, w.to].some((e) => e.comp === bb.id && e.pin.startsWith(sign)) &&
        [w.from, w.to].some((e) => e.comp !== bb.id &&
          (sign === "-" ? ["GND", "cathode", "-"].includes(e.pin) : ["VCC", "3V3", "anode", "+"].includes(e.pin))));
      if (railUsers("-") && !reachHasNode(nodeKey(bb.id, "-1"), isGroundNode)) {
        checks.push({
          ok: false, severity: "warn", compId: bb.id, pin: "-1",
          text: "Breadboard − rail is floating — parts return current to it but it never reaches board GND. Wire board GND → breadboard − rail; until then those parts stay OFF and read UNKNOWN/0",
        });
      }
      if (railUsers("+") && !reachHasNode(nodeKey(bb.id, "+1"), isSupplyNode)) {
        checks.push({
          ok: false, severity: "warn", compId: bb.id, pin: "+1",
          text: "Breadboard + rail is floating — parts take power from it but it never reaches 5V/3.3V or a battery +. Wire board 5V → breadboard + rail; until then those parts stay OFF and read UNKNOWN/0",
        });
      }
    }
    // Separate-supply part talking to the board needs a common ground.
    for (const c of project.components) {
      if (BOARD_TYPES.has(c.type) || c.type === "breadboard") continue;
      const pins = pinDefs(c.type);
      if (!pins.includes("VCC") || !pins.includes("GND")) continue;
      const vccFromBattery = reachHasNode(nodeKey(c.id, "VCC"),
        (src, pin) => src !== undefined && BATTERY_TYPES.has(src.type) && pin === "+");
      if (!vccFromBattery) continue;
      const gndToBattery = reachHasNode(nodeKey(c.id, "GND"),
        (src, pin) => src !== undefined && BATTERY_TYPES.has(src.type) && pin === "-");
      const gndToBoard = reachHasNode(nodeKey(c.id, "GND"),
        (src, pin) => src?.id === arduino.id && pin === "GND");
      const signalToBoard = project.wires.some((w) =>
        (w.from.comp === c.id && w.to.comp === arduino.id && !["VCC", "GND", "3V3"].includes(w.from.pin)) ||
        (w.to.comp === c.id && w.from.comp === arduino.id && !["VCC", "GND", "3V3"].includes(w.to.pin)));
      if (gndToBattery && !gndToBoard && signalToBoard) {
        checks.push({
          ok: false, severity: "warn", compId: c.id, pin: "GND",
          text: `${compLabel(c)} is battery-powered and its signal goes to the board, but there is no common ground — wire battery − (or ${compLabel(c)} GND) to board GND too, or the signal has no reference and readings are UNKNOWN`,
        });
      }
    }
    // Supply overvoltage into ANY board pin (lane10 B4, lane04 A3):
    // 9V into D9/A0/RESET and solar Voc into an ADC pin are damage,
    // not just 9V into 5V. VIN is the one legal high-voltage input
    // (7-12V). A resistor divider in the path is the correct fix and
    // is recognised (reachHasNode follows graph; check via-resistor).
    for (const c of project.components) {
      if (!BATTERY_TYPES.has(c.type) && c.type !== "solar_panel") continue;
      const nominal = supplyVolts(c);
      const volts = c.type === "solar_panel" ? Math.round(nominal * 1.2 * 10) / 10 : nominal;
      const logic = BOARD_LAYOUTS[arduino.type]?.logicVolts ?? 5;
      const signalMax = logic === 3.3 ? 3.6 : 5.5;
      const reached = reachable(g, nodeKey(c.id, "+"));
      const seenPins = new Set<string>();
      for (const [node, viaResistor] of reached) {
        if (viaResistor) continue;
        const [cid, pin] = splitNode(node);
        if (cid !== arduino.id || !pin || pin === "GND" || seenPins.has(pin)) continue;
        const max = pin === "VIN" ? 12 : pin === "3.3V" ? 3.6 : pin === "5V" ? 5.5 : signalMax;
        if (volts <= max) continue;
        seenPins.add(pin);
        checks.push({
          ok: false, severity: "error", compId: c.id, pin: "+",
          text: pin === "VIN"
            ? `OVERVOLTAGE: ${compLabel(c)} (${volts}V) exceeds the board VIN range (7–12V) — use a supply inside 7–12V or a regulator.`
            : `OVERVOLTAGE: ${compLabel(c)} (${volts}V${c.type === "solar_panel" ? " open-circuit" : ""}) is wired straight into board ${pin} (max ${max}V) — that can damage the board. ${pin.startsWith("A") || pin.startsWith("D") || pin.startsWith("GPIO") ? "Measure it through a resistor divider (e.g. 10kΩ/10kΩ halves the voltage) or a sensor module; never wire a supply + straight to a signal/analog pin." : "Power the board through VIN (7–12V) or USB, or use a regulator."}`,
        });
      }
    }
  }

  // Pi truth: 5V straight into a GPIO pin damages a real Pi.
  // Direct wire / shared rail net from board 5V to any GPIO = error
  // (Simulate hard-blocks). Sensor outputs are separate nets; the
  // HC-SR04 ECHO divider note lives in those projects' wiring text.
  if (arduino && PI_TYPES.has(arduino.type)) {
    const parent = new Map<string, string>();
    const find = (x: string): string => {
      let r = x;
      while (parent.get(r) && parent.get(r) !== r) r = parent.get(r) as string;
      return r;
    };
    const union = (a: string, b: string) => {
      if (!parent.has(a)) parent.set(a, a);
      if (!parent.has(b)) parent.set(b, b);
      parent.set(find(a), find(b));
    };
    const normEnd = (comp: string, pin: string) => {
      const c = byId.get(comp);
      if (c?.type === "breadboard" && /^[+-]\d+$/.test(pin)) return `${comp}:${pin[0]}rail`;
      return `${comp}:${pin}`;
    };
    for (const w of project.wires) union(normEnd(w.from.comp, w.from.pin), normEnd(w.to.comp, w.to.pin));
    const fiveVoltNet = find(`${arduino.id}:5V`);
    for (const pin of pinDefs(arduino.type).filter((x) => /^GPIO\d+$/.test(x))) {
      const node = `${arduino.id}:${pin}`;
      if (parent.has(node) && find(node) === fiveVoltNet) {
        checks.push({
          ok: false, severity: "error", compId: arduino.id, pin,
          text: `OVERVOLTAGE: 5V is wired straight into ${pin} — Pi GPIO is 3.3V only and 5V into GPIO damages a real Pi. Remove that wire; use 3.3V logic, a divider, or a level shifter. Simulate is hard-blocked until fixed.`,
        });
      }
    }
  }

  // Per-part power + signal wiring (the serial-truth warnings)
  for (const c of project.components) {
    if (BOARD_TYPES.has(c.type) || c.type === "esp8266_wifi" || c.type === "breadboard" || !COMP_META[c.type]) continue;
    const label = compLabel(c);
    const pins = pinDefs(c.type);
    const anyWired = pins.some((pin) => isWired(c, pin));
    if (!anyWired) {
      checks.push({
        ok: false, severity: "warn", compId: c.id, pin: pins[0],
        text: `${label} is on the bench but not wired at all — wire ${pins.slice(0, 4).map((p) => `${p} → ${expectedConnection(p)}`).join(", ")}${pins.length > 4 ? ", …" : ""}. Select it and use Quick connect, or drag pin to pin.`,
      });
      continue;
    }
    for (const problem of componentPower(project, c, new Set(
      project.components.filter((x) => AB_SWITCH_TYPES.has(x.type) || SPDT_TYPES.has(x.type)).map((x) => x.id),
    )).problems) {
      const pin = problem.split(" ")[0] ?? "";
      const rgbAnode = c.type === "rgb_led" && (c.props.variant ?? "").includes("anode");
      checks.push({
        ok: false, severity: "warn", compId: c.id, pin: pin === "common" ? "GND" : pin,
        text: rgbAnode && pin === "common"
          ? `${label}: ${problem}; until fixed it stays OFF`
          : `${label} pin ${pin}: ${problem} — expected ${pin} → ${expectedConnection(pin)}; until fixed it reads UNKNOWN/0 and stays OFF`,
      });
    }
    // Wrong-voltage variant: e.g. a 12V relay coil / 12V pump fed from
    // the board 5V rail will not pull in / run properly.
    const rated = ratedVolts(c);
    if (rated !== null && rated > 5.5 && arduino) {
      const feedPin = pins.includes("VCC") ? "VCC" : pins.includes("+") ? "+" : null;
      if (feedPin) {
        const reach = reachable(g, nodeKey(c.id, feedPin), "upstream");
        const fedFromBoard = reach.has(nodeKey(arduino.id, "5V")) || reach.has(nodeKey(arduino.id, "3.3V")) ||
          [...reach.keys()].some((n) => n.startsWith(`${arduino.id}:D`));
        if (fedFromBoard) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin: feedPin,
            text: `${label} is the ${rated}V variant but pin ${feedPin} is fed from the board (5V rail or a digital pin) — a ${rated}V coil/motor will not pull in or run on 5V. Use the 5V variant, or power ${feedPin} from a ${rated}V supply through a driver/relay.`,
          });
        }
      }
    }
    // Two-pin parts (resistor, button, capacitor, diode, motor…) with
    // only one leg wired can never work — name the floating leg.
    if (pins.length === 2 && c.type !== "led") {
      for (const pin of pins) {
        if (!isWired(c, pin)) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin,
            text: `${label} pin ${pin} is not wired — expected ${pin} → ${expectedConnection(pin)}; a two-pin part needs both legs connected`,
          });
        }
      }
    }
    // Signal pins left floating on a partly-wired part. The list is
    // pin-name specific, plus type-scoped pins whose names collide
    // with other parts (RGB R/G/B vs MOSFET G, relay COM/NO vs a
    // toggle switch, regulator IN/OUT, logic-gate A1/B1/Y1…).
    {
      const REQUIRED_SIGNAL = [
        "OUT", "DATA", "SIG", "DIN", "DIO", "ECHO", "TRIG", "SDA", "SCL", "AO", "DO",
        "TX", "RX", "TXD", "RXD", "CLK", "SCK", "MOSI", "MISO", "CS", "RST", "RESET",
        "INT", "IRQ", "BUSY", "VRx", "VRy", "SW", "DT", "STEP", "DIR", "EN", "OE",
        "LOAD", "LATCH", "DC", "CE", "CSN", "STATE", "IO", "OUTPUT", "CLOCK",
        "IN1", "IN2", "AIN1", "AIN2", "BIN1", "BIN2", "PWMA", "PWMB", "ENA", "ENB",
        "DOUT", "SO", "SI", "CH_PD", "STBY", "THRESH", "Q0", "S0", "S1", "S2", "S3", "SIOD", "SIOC", "SDI", "WIPER",
      ];
      const typeRequired: string[] =
        c.type === "rgb_led" ? ["R", "G", "B"]
        : c.type === "traffic_light_module" ? ["R", "Y", "G"]
        : c.type === "relay" ? ["COM", "NO"]
        : c.type === "voltage_regulator_7805" || c.type === "regulator_ams1117_33" ? ["IN", "OUT"]
        : c.type === "buck_lm2596" || c.type === "boost_mt3608" || c.type === "tp4056_charger" ? ["IN+", "IN-", "OUT+", "OUT-"]
        : c.type === "ic_74hc08_and" ? ["1A", "1B", "1Y"]
        : c.type === "ic_74hc04_not" ? ["1A", "1Y"]
        : c.type === "keypad" ? ["SDO"]
        : c.type === "ic_74hc165" ? ["SH/LD", "QH"]
        : c.type === "rs485_max485" ? ["DI", "RO", "DE", "RE"]
        : c.type === "opamp_lm358" ? ["IN1+", "IN1-"]
        : c.type === "esc_30a" ? ["U", "V", "W"]
        : c.type === "brushless_motor" ? ["U", "V", "W"]
        : c.type === "stepper_nema17" ? ["A+", "A-", "B+", "B-"]
        : c.type === "keypad_4x4" ? ["R1", "R2", "R3", "R4", "C1", "C2", "C3", "C4"]
        : c.type === "membrane_keypad_4x3" ? ["R1", "R2", "R3", "R4", "C1", "C2", "C3"]
        : c.type === "ecg_ad8232" ? ["LO+", "LO-"]
        : [];
      for (const pin of pins) {
        if (["VCC", "GND", "GND2", "3V3", "+", "-", "VIN", "VDD", "VS", "+5V", "S-GND", "COM"].includes(pin)) continue;
        // Addressable LED DOUT is an optional chain-out pin: the
        // part works with DOUT unconnected (data ends here).
        if (pin === "DOUT" && (c.type === "neopixel_strip" ||
            c.type === "led_ring_12" || c.type === "led_ring_16" ||
            c.type === "led_strip_sk6812" || c.type === "led_matrix_8x8" ||
            c.type === "dot_matrix_4x")) continue;
        if (c.type === "wifi_esp01" && (pin === "RST" || pin === "GPIO0" || pin === "GPIO2")) continue;
        if (c.type === "motor_driver_a4988" && (pin === "RST" || pin === "MS1" || pin === "MS2" || pin === "MS3" || pin === "SLP")) continue;
        if (c.type === "shift_register_74hc595" && (pin === "OE" || pin === "MR")) continue;
        if (c.type === "timer_ne555" && (pin === "RESET" || pin === "CTRL" || pin === "DIS")) continue;
        // Named-module pins that may truly float in real use: address/
        // interrupt/reset/alert straps, regulator outputs, NC pads,
        // touch pads, camera DVP lines the model does not drive, TFT
        // touch/readback, spare logic gates/outputs. Present and
        // labelled on the part; never nagged as missing wires.
        const OPTIONAL: Partial<Record<CompType, string[]>> = {
          sound_sensor: ["GAIN", "AR"], touch_sensor: ["ADDR"],
          imu: ["3VO", "RST", "ADR", "PS0", "PS1", "INT"], lidar: ["RXD"],
          current_sensor: ["IP+", "IP-"], dust_sensor: ["V-LED", "LED", "LED-GND"],
          microwave_rcwl0516: ["3V3", "CDS"], gsr_sensor: ["NC"],
          camera_module: ["VSYNC", "HREF", "PCLK", "XCLK", "D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0", "RESET", "PWDN"],
          tft_display: ["LED", "SDO", "T_CLK", "T_CS", "T_DIN", "T_DO", "T_IRQ"],
          max30102_spo2: ["RD", "IRD", "GND2"], tsl2561_lux: ["3Vo", "ADDR"],
          sht31_temp_humidity: ["ADR", "RST", "ALR"], tcs34725_color: ["LED", "3V3"],
          sgp30_air: ["1V8"], veml7700_lux: ["3Vo"],
          ads1115_adc: ["ADDR", "ALRT", "A0", "A1", "A2", "A3"],
          accel_adxl345: ["CS", "INT1", "INT2", "SDO"],
          eeprom_at24c32: ["A0", "A1", "A2", "WP"],
          gps_module: ["PPS"], lora_module: ["M0", "M1", "AUX"],
          gsm_module: ["NET", "RST"], co2_sensor: ["NC", "NC2", "Vo", "PWM", "HD"],
          fingerprint_sensor: ["TOUCH", "3V3"], pm25_pms5003: ["SET", "RST", "NC", "NC2"],
          bluetooth_hm10: ["STATE", "BRK"],
          seven_segment: ["e", "d", "c", "dp", "b", "a", "COM2", "f", "g"],
          led_bar_graph: ["A1","A2","A3","A4","A5","A6","A7","A8","A9","A10","K10","K9","K8","K7","K6","K5","K4","K3","K2","K1"],
          opamp_lm358: ["IN2+", "IN2-", "OUT2"],
          ic_74hc165: ["E", "F", "G", "H", "QH_N", "SER", "CLK_INH", "A", "B", "C", "D"],
          ic_74hc08_and: ["2A", "2B", "2Y", "3Y", "3A", "3B", "4Y", "4A", "4B"],
          ic_74hc04_not: ["2A", "2Y", "3A", "3Y", "4Y", "4A", "5Y", "5A", "6Y", "6A"],
          ic_cd4017_counter: ["Q5", "Q1", "Q2", "Q6", "Q7", "Q3", "Q8", "Q4", "Q9", "CO", "CLK_EN"],
          dip_switch: ["5","6","7","8","12","11","10","9"],
          rs485_max485: ["A", "B"],
          can_mcp2515: ["CANH", "CANL", "INT"],
          mcp3008_adc: ["CH0", "CH1", "CH2", "CH3", "CH4", "CH5", "CH6", "CH7", "VREF", "AGND"],
          mosfet_module_irf520: ["VIN-", "OUT-"],
        };
        if ((OPTIONAL[c.type] ?? []).includes(pin)) continue;
        // Comparator modules: AO or DO alone is a complete real use.
        if ((pin === "AO" || pin === "DO") && pins.includes("AO") && pins.includes("DO") &&
            (isWired(c, "AO") || isWired(c, "DO"))) continue;
        if (!isWired(c, pin) && (REQUIRED_SIGNAL.includes(pin) || typeRequired.includes(pin))) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin,
            text: `${label} pin ${pin} is not wired — expected ${pin} → ${expectedConnection(pin)}; readings/outputs for this part are UNKNOWN/OFF`,
          });
        }
      }
    }
    // Driver channel-B logic: IN3/IN4 are required once OUT3/OUT4
    // (or BO1/BO2) are wired — a floating IN4 leaves the channel's
    // direction undefined. Unused channel B stays optional.
    if ((c.type === "motor_driver" || c.type === "motor_driver_l298n") &&
        (isWired(c, "OUT3") || isWired(c, "OUT4"))) {
      for (const pin of ["IN3", "IN4"]) {
        if (!isWired(c, pin)) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin,
            text: `${label} pin ${pin} is not wired but OUT3/OUT4 drive a motor — expected ${pin} → a digital OUTPUT pin (or GND to hold that direction LOW); the channel direction is undefined until wired`,
          });
        }
      }
    }
    if (c.type === "motor_driver_tb6612" && (isWired(c, "BO1") || isWired(c, "BO2"))) {
      for (const pin of ["BIN1", "BIN2"]) {
        if (!isWired(c, pin)) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin,
            text: `${label} pin ${pin} is not wired but BO1/BO2 drive a motor — expected ${pin} → a digital OUTPUT pin (or GND to hold that direction LOW)`,
          });
        }
      }
    }
    // Two-wire +/- load whose leg lands on a floating net (e.g. a
    // breadboard rail with no power/ground wire): wired, but dead.
    if (arduino && pins.length === 2 && pins.includes("+") && pins.includes("-") &&
        !BATTERY_TYPES.has(c.type) && c.type !== "solar_panel" && c.type !== "capacitor_electrolytic_100uf") {
      // A load fed through a switch/button is wired correctly — judge
      // the net with switches closed, as the LED check does.
      const allHighPins: Record<string, number> = {};
      for (let i = 0; i < 42; i++) allHighPins[`D${i}`] = 255; // incl. Pi GPIO logical D15+
      for (let i = 0; i < 28; i++) allHighPins[`GPIO${i}`] = 255; // Pi GPIO is a digital pin too
      // Judge under several drive patterns: all-HIGH is H-bridge
      // BRAKE (both outs HIGH, motor- never reaches GND), so also
      // try alternating patterns where one input of each pair is LOW.
      const closedIds = new Set(
        project.components.filter((x) => AB_SWITCH_TYPES.has(x.type) || SPDT_TYPES.has(x.type)).map((x) => x.id));
      const patterns: Array<Record<string, number>> = [allHighPins];
      // One-driver-input-HIGH patterns (forward/reverse each pair).
      const inputPins = new Set<string>();
      for (const w of project.wires) {
        for (const [e, o] of [[w.from, w.to], [w.to, w.from]] as const) {
          if (e.comp === arduino.id && /^(IN\d|AIN\d|BIN\d|SIG|STEP)$/.test(o.pin)) {
            inputPins.add(logicalBoardPin(arduino.type, e.pin));
          }
        }
      }
      for (const pin of inputPins) patterns.push({ [pin]: 255 });
      const plusReach = new Map<string, boolean>();
      const minusReach = new Map<string, boolean>();
      for (const pat of patterns) {
        const gg = buildGraph(project, closedIds, pat);
        for (const [n, v] of reachable(gg, nodeKey(c.id, "+"), "upstream")) plusReach.set(n, v);
        for (const [n, v] of reachable(gg, nodeKey(c.id, "-"), "downstream")) minusReach.set(n, v);
      }
      const plusOk = [...plusReach.keys()].some((n) => {
        const [comp, p] = splitNode(n);
        const src = byId.get(comp);
        return (comp === arduino.id && (p === "5V" || p === "3.3V" || p?.startsWith("D") || p?.startsWith("GPIO"))) ||
          (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && p === "+");
      });
      const minusOk = [...minusReach.keys()].some((n) => {
        const [comp, p] = splitNode(n);
        const src = byId.get(comp);
        return (comp === arduino.id && (p === "GND" || p?.startsWith("D") || p?.startsWith("GPIO"))) ||
          (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && p === "-");
      });
      if (isWired(c, "+") && !plusOk) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "+", text: `${label} pin + is wired to a floating net — expected + → a HIGH digital pin, 5V, or battery +; it stays OFF` });
      }
      if (isWired(c, "-") && !minusOk) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "-", text: `${label} pin − is wired to a floating net — expected − → board GND; it stays OFF` });
      }
    }
    // Reversed energy source / polarised capacitor across the rails.
    if (arduino && (BATTERY_TYPES.has(c.type) || c.type === "solar_panel" || c.type === "capacitor_electrolytic_100uf") &&
        pins.includes("+") && pins.includes("-")) {
      const plusReach = reachable(g, nodeKey(c.id, "+"));
      const minusReach = reachable(g, nodeKey(c.id, "-"));
      if (plusReach.has(nodeKey(arduino.id, "GND")) &&
          (minusReach.has(nodeKey(arduino.id, "5V")) || minusReach.has(nodeKey(arduino.id, "3.3V")))) {
        checks.push({
          ok: false, severity: "error", compId: c.id, pin: "+",
          text: `${label} is REVERSED — its + terminal is on GND and − is on the power rail; swap the leads before powering`,
        });
      }
    }
    // I2C swapped or on the wrong board pins (board-native: Uno A4/A5,
    // Pi GPIO2/GPIO3, ESP32 GPIO21/GPIO22, Pico GP4/GP5…)
    if (arduino && pins.includes("SDA") && pins.includes("SCL")) {
      const sda = reachable(g, nodeKey(c.id, "SDA"));
      const scl = reachable(g, nodeKey(c.id, "SCL"));
      const boardPinsOf = (reach: Map<string, boolean>) =>
        [...reach.keys()].filter((n) => n.startsWith(`${arduino.id}:`)).map((n) => splitNode(n)[1]);
      const layout = BOARD_LAYOUTS[arduino.type];
      const sdaNative = layout?.i2c.sda ?? "A4";
      const sclNative = layout?.i2c.scl ?? "A5";
      const sdaNode = logicalBoardPin(arduino.type, sdaNative);
      const sclNode = logicalBoardPin(arduino.type, sclNative);
      // Lab alias A4/A5 also accepted (lessons/saves wired that way);
      // native pins (Pi GPIO2/3, ESP32 GPIO21/22) are the truth taught.
      const sdaOk = sda.has(nodeKey(arduino.id, sdaNode)) || sda.has(nodeKey(arduino.id, "A4"));
      const sclOk = scl.has(nodeKey(arduino.id, sclNode)) || scl.has(nodeKey(arduino.id, "A5"));
      if (!sdaOk && !sclOk && sda.has(nodeKey(arduino.id, sclNode)) && scl.has(nodeKey(arduino.id, sdaNode))) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "SDA", text: `${label}: SDA/SCL are swapped — SDA must go to ${sdaNative} and SCL to ${sclNative}` });
      } else {
        if (isWired(c, "SDA") && boardPinsOf(sda).length && !sdaOk) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "SDA", text: `${label} pin SDA is wired to ${boardPinsOf(sda).join("/")} — I2C data must go to board ${sdaNative} (SDA)` });
        }
        if (isWired(c, "SCL") && boardPinsOf(scl).length && !sclOk) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "SCL", text: `${label} pin SCL is wired to ${boardPinsOf(scl).join("/")} — I2C clock must go to board ${sclNative} (SCL)` });
        }
      }
    }
    // UART not crossed: module TX must land on a board RX/input, never
    // on the board TX pin D1; module RX never on board RX pin D0.
    if (arduino) {
      for (const [pin, badPin, want] of [["TX", "D1", "board RX (D0) or a digital INPUT pin"], ["TXD", "D1", "board RX (D0) or a digital INPUT pin"], ["RX", "D0", "board TX (D1) or a digital OUTPUT pin"], ["RXD", "D0", "board TX (D1) or a digital OUTPUT pin"]] as const) {
        if (!pins.includes(pin) || !isWired(c, pin)) continue;
        if (reachable(g, nodeKey(c.id, pin)).has(nodeKey(arduino.id, badPin))) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin, text: `${label} pin ${pin} is wired to board ${badPin} — serial lines must CROSS: ${pin} → ${want}` });
        }
      }
    }
    // Ultrasonic TRIG/ECHO swapped, shared, or tied to a rail.
    if (arduino && ULTRASONIC_TYPES.has(c.type)) {
      const trig = reachable(g, nodeKey(c.id, "TRIG"), "upstream");
      const echo = reachable(g, nodeKey(c.id, "ECHO"), "downstream");
      const trigBoard = [...trig.keys()].filter((n) => n.startsWith(`${arduino.id}:D`)).map((n) => splitNode(n)[1]);
      const echoBoard = [...echo.keys()].filter((n) => n.startsWith(`${arduino.id}:D`)).map((n) => splitNode(n)[1]);
      const pulsePins = [...readPins(project.code)].filter((p) => p.startsWith("D"));
      if (trigBoard.some((p) => pulsePins.includes(p)) && echoBoard.length && !echoBoard.some((p) => pulsePins.includes(p))) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "TRIG", text: `${label}: TRIG/ECHO look SWAPPED — code pulseIn() reads ${pulsePins.join("/")} but that wire lands on TRIG; ECHO must go to the pulseIn pin and TRIG to a digital OUTPUT` });
      } else if (trigBoard.length && trigBoard.some((p) => echoBoard.includes(p))) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "TRIG", text: `${label}: TRIG and ECHO are wired to the same board pin (${trigBoard.join("/")}) — TRIG needs its own OUTPUT pin and ECHO its own INPUT (pulseIn) pin` });
      }
      if (trig.has(nodeKey(arduino.id, "GND")) || trig.has(nodeKey(arduino.id, "5V"))) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "TRIG", text: `${label} pin TRIG is tied to a power rail — expected TRIG → a digital OUTPUT pin that pulses HIGH for 10µs` });
      }
      // A divider (ECHO -> 1k -> GPIO, GPIO -> 2k -> GND) legitimately
      // reaches GND through a resistor; only flag a rail tie when ECHO
      // reaches no board input pin at all.
      if (echoBoard.length === 0 && (echo.has(nodeKey(arduino.id, "GND")) || echo.has(nodeKey(arduino.id, "5V")))) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "ECHO", text: `${label} pin ECHO is tied to a power rail — expected ECHO → a digital INPUT pin (through a divider on 3.3V boards)` });
      }
    }
  }

  // LEDs: resistor, fully wired, reversed
  const allHigh: Record<string, number> = {};
  for (let i = 0; i < 40; i++) allHigh[`D${i}`] = 255;
  const pressedAll = new Set(
    project.components.filter((c) => AB_SWITCH_TYPES.has(c.type) || SPDT_TYPES.has(c.type)).map((c) => c.id),
  );
  const leds = solveLeds(project, allHigh, pressedAll);
  // NC-contact LEDs (relay NC, SPDT NC) are connected in the REST
  // state and disconnected when pressed — either state proves wiring.
  const ledsRest = solveLeds(project, allHigh, new Set());
  // Sensor-driven LEDs (PIR/transistor, LDR/relay, DIP) connect only
  // at one slider extreme — try both before calling an LED unwired.
  const sliderState = (v: number) => {
    const clone: Project = JSON.parse(JSON.stringify(project)) as Project;
    clone.components.forEach((c) => {
      if (c.props.unit !== undefined || c.type === "solar_panel" || c.type === "dip_switch" || c.type === "potentiometer") c.props.value = v;
    });
    return solveLeds(clone, allHigh, pressedAll);
  };
  const ledsHi = sliderState(1023);
  const ledsLo = sliderState(0);
  const ledConnected = (id: string) =>
    Boolean(leds.get(id)?.connected || ledsRest.get(id)?.connected || ledsHi.get(id)?.connected || ledsLo.get(id)?.connected);
  const ledResistorOk = (id: string) =>
    [leds, ledsRest, ledsHi, ledsLo].some((m) => m.get(id)?.connected && m.get(id)?.hasResistor);
  const ledComps = project.components.filter((c) => c.type === "led");
  if (ledComps.length) {
    const missing = ledComps.filter((l) => ledConnected(l.id) && !ledResistorOk(l.id));
    checks.push({
      ok: missing.length === 0, severity: missing.length === 0 ? "ok" : "warn", compId: missing[0]?.id, pin: "anode",
      text: missing.length === 0
        ? `All ${ledComps.length} LED(s) have a current-limiting resistor in series`
        : `${missing.length} LED(s) wired without a resistor — add 220Ω in series or the LED can burn out`,
    });
    for (const l of ledComps) {
      // Fully unwired LEDs already got the "not wired at all" card;
      // do not echo it as a second problem.
      const anyWire = project.wires.some((w) => w.from.comp === l.id || w.to.comp === l.id);
      if (anyWire && !ledConnected(l.id)) {
        checks.push({ ok: false, severity: "warn", compId: l.id, pin: "anode", text: `${compLabel(l)} is not fully wired — anode (+) needs signal through 220Ω, cathode (−) needs GND` });
      }
      // Reversed: anode reaches GND and cathode reaches a supply/signal
      if (arduino) {
        const anode = reachable(g, nodeKey(l.id, "anode"));
        const cathode = reachable(g, nodeKey(l.id, "cathode"));
        if (anode.has(nodeKey(arduino.id, "GND")) &&
            (cathode.has(nodeKey(arduino.id, "5V")) || [...cathode.keys()].some((n) => n.startsWith(`${arduino.id}:D`)))) {
          checks.push({ ok: false, severity: "warn", compId: l.id, pin: "anode", text: `${compLabel(l)} looks REVERSED — anode (+) is on GND and cathode (−) is on the signal; swap the legs` });
        }
      }
    }
  }

  // Firmware pins wired + floating inputs + output shorted to rail
  if (arduino) {
    const wiredPins = new Set<string>();
    for (const w of project.wires) {
      if (w.from.comp === arduino.id) wiredPins.add(logicalBoardPin(arduino.type, w.from.pin));
      if (w.to.comp === arduino.id) wiredPins.add(logicalBoardPin(arduino.type, w.to.pin));
    }
    const isPiBoard = PI_TYPES.has(arduino.type);
    const codePins = isPiBoard ? piGpioPins(project.code) : firmwarePins(project.code);
    // Display objects use the board's real I2C pins (Uno A4/A5, ESP32
    // GPIO21/22 = logical D6/D7) — translate the A4/A5 placeholder.
    if (!isPiBoard && /\b(?:display|oled|u8g2|lcd)\s*\./.test(project.code)) {
      const i2c = BOARD_LAYOUTS[arduino.type]?.i2c;
      if (i2c) {
        codePins.delete("A4"); codePins.delete("A5");
        codePins.add(logicalBoardPin(arduino.type, i2c.sda));
        codePins.add(logicalBoardPin(arduino.type, i2c.scl));
      }
    }
    if (isPiBoard) {
      // Pi Python names BCM GPIO numbers; compare against native wires.
      wiredPins.clear();
      for (const w of project.wires) {
        if (w.from.comp === arduino.id) wiredPins.add(w.from.pin);
        if (w.to.comp === arduino.id) wiredPins.add(w.to.pin);
      }
    }
    // D13 via LED_BUILTIN is the onboard LED — no external wire needed.
    const unwired = [...codePins].filter((pin) =>
      !wiredPins.has(pin) && !(pin === "D13" && /\bLED_BUILTIN\b/.test(project.code)));
    checks.push({
      ok: unwired.length === 0, severity: unwired.length === 0 ? "ok" : "warn", compId: arduino.id, pin: unwired[0],
      text: unwired.length === 0
        ? `Firmware pins (${[...codePins].join(", ") || "none"}) all match wired pins`
        : `Firmware uses ${unwired.join(", ")} but no wire connects ${unwired.length > 1 ? "them" : "it"} — that part will not respond / reads UNKNOWN`,
    });
    // Pins the code READS but nothing drives = floating input. Wired
    // to a breadboard hole that reaches no part (centre gap, floating
    // rail) is still floating.
    const netHasPart = (pin: string, mode: "upstream" | "downstream"): boolean => {
      for (const node of reachable(g, nodeKey(arduino.id, pin), mode).keys()) {
        const [comp, p] = splitNode(node);
        if (!p) continue;
        if (comp === arduino.id && (p === "5V" || p === "3.3V" || p === "GND")) return true;
        const src = byId.get(comp);
        if (src && comp !== arduino.id && src.type !== "breadboard") return true;
      }
      return false;
    };
    for (const pin of readPins(project.code)) {
      if (!wiredPins.has(pin) || !netHasPart(pin, "upstream")) {
        checks.push({
          ok: false, severity: "warn", compId: arduino.id, pin,
          text: `Floating input ${pin}: code reads ${pin} but ${wiredPins.has(pin) ? "its wire reaches no sensor/part (check the breadboard centre gap and rails)" : "nothing is wired to it"} — Serial will show UNKNOWN/0, not a real reading`,
        });
      }
    }
    // Pins the code DRIVES but whose net reaches no part drive nothing
    // (D13/LED_BUILTIN is the onboard LED, so it is exempt).
    for (const pin of writePins(project.code)) {
      if (pin === "D13" && /\bLED_BUILTIN\b/.test(project.code)) continue;
      if (wiredPins.has(pin) && !netHasPart(pin, "downstream")) {
        checks.push({
          ok: false, severity: "warn", compId: arduino.id, pin,
          text: `Output ${pin} drives nothing: its wire reaches no part (check the breadboard centre gap and rails) — the part you meant to drive stays OFF`,
        });
      }
    }
    // Output pin wired straight (no resistor) to a rail or supply
    const directReach = (start: string): Set<string> => {
      const seen = new Set<string>([start]);
      const queue = [start];
      while (queue.length) {
        const n = queue.shift();
        if (!n) break;
        for (const e of g.get(n) ?? []) {
          if (e.via === "resistor" || e.via === "capacitor" || seen.has(e.to)) continue;
          seen.add(e.to);
          queue.push(e.to);
        }
      }
      return seen;
    };
    for (const pin of writePins(project.code)) {
      const reach = directReach(nodeKey(arduino.id, pin));
      let rail: string | null = null;
      for (const node of reach) {
        const [comp, p] = splitNode(node);
        const src = byId.get(comp);
        if (comp === arduino.id && (p === "GND" || p === "5V" || p === "3.3V")) rail = p;
        else if (src && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel") && p === "+") rail = `${compLabel(src)} +`;
        if (rail) break;
      }
      if (rail) {
        checks.push({
          ok: false, severity: "error", compId: arduino.id, pin,
          text: `SHORT CIRCUIT: output pin ${pin} is wired straight to ${rail} — writing to it can damage the board`,
        });
      }
    }
  }
  // Raspberry Pi truth: Linux/Python board, no analog input, no Arduino
  // sketch. Wrong-language code or analogRead hard-blocks Simulate.
  if (arduino && PI_TYPES.has(arduino.type)) {
    if (/\banalogRead\s*\(/.test(project.code)) {
      checks.push({
        ok: false, severity: "error", compId: arduino.id,
        text: `${compLabel(arduino)} has NO analog input — analogRead() cannot work. Add an ADC module (ADS1115 / MCP3008) on I2C/SPI and read that from Python.`,
      });
    }
    if (/\bvoid\s+(setup|loop)\s*\(/.test(project.code)) {
      checks.push({
        ok: false, severity: "error", compId: arduino.id,
        text: `${compLabel(arduino)} runs Linux + Python (gpiozero), not an Arduino sketch — remove void setup()/loop() and write Python: from gpiozero import LED.`,
      });
    }
  }
  // Board-truth checks: input-only pins, 5V into 3.3V logic, PWM set.
  if (arduino) {
    const layout = BOARD_LAYOUTS[arduino.type];
    if (layout) {
      for (const pin of writePins(project.code)) {
        const native = nativeBoardPin(arduino.type, pin);
        if (layout.inputOnly.includes(native)) {
          checks.push({
            ok: false, severity: "error", compId: arduino.id, pin: native,
            text: `${native} is INPUT-ONLY on ${compLabel(arduino)} — code drives ${pin} (${native}) but it can never output. Move the wire to an output-capable pin.`,
          });
        }
      }
      const pwmWrites = [...project.code.matchAll(/analogWrite\s*\(\s*(\d+)/g)].map((m) => Number(m[1]));
      for (const n of new Set(pwmWrites)) {
        if (!layout.pwm.includes(n)) {
          checks.push({
            ok: false, severity: "warn", compId: arduino.id, pin: nativeBoardPin(arduino.type, `D${n}`),
            text: `analogWrite(${n}) — ${nativeBoardPin(arduino.type, `D${n}`)} has no hardware PWM on ${compLabel(arduino)} (PWM sketch pins: ${layout.pwm.join(", ")}). It will behave as plain HIGH/LOW.`,
          });
        }
      }
      if (layout.logicVolts === 3.3) {
        for (const w of project.wires) {
          const ends = [w.from, w.to];
          const boardEnd = ends.find((e) => e.comp === arduino.id);
          const otherEnd = ends.find((e) => e.comp !== arduino.id);
          if (!boardEnd) continue;
          if (!otherEnd) {
            // Own 5V/VIN straight into own GPIO (lane10 B5).
            const a = logicalBoardPin(arduino.type, w.from.pin);
            const b = logicalBoardPin(arduino.type, w.to.pin);
            const sig = [w.from.pin, w.to.pin].find((pp) => isBoardSignalPin(arduino.type, pp));
            if (sig && (a === "5V" || a === "VIN" || b === "5V" || b === "VIN")) {
              checks.push({ ok: false, severity: "error", compId: arduino.id, pin: sig,
                text: `5V into ${sig}: ${compLabel(arduino)} is 3.3V logic and NOT 5V tolerant — its own 5V/VIN pin wired to ${sig} can damage the pin. Remove that wire; use 3.3V for logic highs.` });
            }
            continue;
          }
          if (!isBoardSignalPin(arduino.type, boardEnd.pin)) continue;
          const other = byId.get(otherEnd.comp);
          const fiveVoltSource =
            (other && BATTERY_TYPES.has(other.type) && otherEnd.pin === "+") ||
            (other?.type === "breadboard" && otherEnd.pin.startsWith("+") &&
              project.wires.some((x) => {
                const e2 = [x.from, x.to];
                return e2.some((e) => e.comp === arduino.id && logicalBoardPin(arduino.type, e.pin) === "5V") &&
                  e2.some((e) => e.comp === other.id && e.pin.startsWith("+"));
              }));
          if (fiveVoltSource) {
            checks.push({
              ok: false, severity: "error", compId: arduino.id, pin: boardEnd.pin,
              text: `5V into ${boardEnd.pin}: ${compLabel(arduino)} is 3.3V logic and NOT 5V tolerant — this can damage the pin. Use a divider or level shifter.`,
            });
          }
        }
      }
    }
  }
  // Output-to-output conflict: two driven outputs tied together
  // can fight and damage pins. A resistor >=220Ω in between makes
  // it safe; direct paths and pressed/closed paths count
  // (lane13 B1-B5: pinMode/array/Pi/ESP32 outputs, per-part output
  // table, same-part pairs, pressed contention were all silent).
  {
    const driven: Array<{ comp: Comp; pin: string; label: string }> = [];
    if (arduino) {
      const layout = BOARD_LAYOUTS[arduino.type];
      const nativeFor = (logical: string): string => {
        // Sketch pin numbers are native on GPIO/GP boards:
        // digitalWrite(13) on ESP32 = GPIO13, whose graph node is
        // its logical D-index. Translate so they meet.
        const m = /^D(\d+)$/.exec(logical);
        if (m && layout) {
          for (const cand of [`GPIO${m[1]}`, `GP${m[1]}`]) {
            if (layout.digital.includes(cand) || layout.analog.includes(cand))
              return logicalBoardPin(arduino.type, cand);
          }
        }
        return logical;
      };
      if (PI_TYPES.has(arduino.type)) {
        const noComments = project.code.split("\n").map((l) => l.replace(/(^|\s)#.*$/, "")).join("\n");
        for (const m of noComments.matchAll(/\b(?:LED|PWMLED|RGBLED|Buzzer|AngularServo|Servo|DigitalOutputDevice)\s*\(\s*(\d{1,2})\b/g)) {
          driven.push({ comp: arduino, pin: nativeFor(`D${m[1]}`), label: `${compLabel(arduino)} GPIO${m[1]} (Python drives it)` });
        }
        for (const m of noComments.matchAll(/\btrigger\s*=\s*(\d{1,2})\b/g)) {
          driven.push({ comp: arduino, pin: nativeFor(`D${m[1]}`), label: `${compLabel(arduino)} GPIO${m[1]} (Python drives it)` });
        }
      } else {
        for (const pin of writePins(project.code)) {
          driven.push({ comp: arduino, pin: nativeFor(pin), label: `${compLabel(arduino)} ${pin} (code drives it)` });
        }
      }
    }
    // Per-part output direction: pin NAME alone cannot decide
    // (CLK is an encoder output but a 595/4017/TM1637 input;
    // DATA is a DHT output but a 595 input). SDA/SCL open-drain
    // bus pins are excluded — sharing the bus is legal.
    const GENERIC_OUTPUTS = new Set(["OUT", "AO", "DO", "TX", "TXD", "ECHO", "OUTPUT",
      "BUSY", "INT", "IRQ", "MISO", "DT", "DOUT", "SO", "AOUT", "VOUT"]);
    const TYPE_OUTPUTS: Partial<Record<CompType, string[]>> = {
      temp_humidity: ["DATA"], dht11: ["DATA"], ds18b20: ["DATA"],
      rotary_encoder: ["CLK", "DT", "SW"],
      joystick: ["VRx", "VRy"],
      potentiometer: ["WIPER"], slide_potentiometer: ["WIPER"], trimmer_potentiometer: ["WIPER"],
      relay: ["NO", "NC"], relay_2channel: ["NO1", "NC1", "NO2", "NC2"],
      opamp_lm358: ["OUT1", "OUT2"],
      ic_74hc08_and: ["1Y", "2Y", "3Y", "4Y"],
      ic_74hc04_not: ["1Y", "2Y", "3Y", "4Y", "5Y", "6Y"],
      shift_register_74hc595: ["Q0", "Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "QH"],
      ic_74hc165: ["QH", "QH_N"],
      ic_cd4017_counter: ["Q0", "Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q8", "Q9", "CO"],
      motor_driver: ["OUT1", "OUT2", "OUT3", "OUT4"],
      motor_driver_l298n: ["OUT1", "OUT2", "OUT3", "OUT4"],
      motor_driver_tb6612: ["AO1", "AO2", "BO1", "BO2"],
      pca9685_servo_driver: Array.from({ length: 16 }, (_, i) => `CH${i}`),
      timer_ne555: ["OUT"],
    };
    for (const c of project.components) {
      if (BOARD_TYPES.has(c.type) || c.type === "breadboard") continue;
      const outs = new Set([...(TYPE_OUTPUTS[c.type] ?? []),
        ...pinDefs(c.type).filter((pin) => GENERIC_OUTPUTS.has(pin))]);
      // 595 DATA/CLOCK/LATCH and 4017 CLK are inputs, never outputs.
      if (c.type === "shift_register_74hc595" || c.type === "ic_cd4017_counter") {
        outs.delete("DATA"); outs.delete("CLK"); outs.delete("CLOCK");
      }
      for (const pin of outs) {
        if (pinDefs(c.type).includes(pin) && isWired(c, pin)) {
          driven.push({ comp: c, pin, label: `${compLabel(c)} ${pin} (output)` });
        }
      }
    }
    const pressedGraph = buildGraph(project, new Set(
      project.components.filter((c) => AB_SWITCH_TYPES.has(c.type) || SPDT_TYPES.has(c.type)).map((c) => c.id)));
    const reported = new Set<string>();
    for (let i = 0; i < driven.length; i++) {
      for (let j = i + 1; j < driven.length; j++) {
        const a = driven[i]; const b = driven[j];
        if (!a || !b) continue;
        if (a.comp.id === b.comp.id && a.pin === b.pin) continue;
        const key = [nodeKey(a.comp.id, a.pin), nodeKey(b.comp.id, b.pin)].sort().join("|");
        if (reported.has(key)) continue;
        const viaRest = reachable(g, nodeKey(a.comp.id, a.pin)).get(nodeKey(b.comp.id, b.pin));
        const viaPressed = viaRest === false ? false
          : reachable(pressedGraph, nodeKey(a.comp.id, a.pin)).get(nodeKey(b.comp.id, b.pin));
        if (viaRest === false || viaPressed === false) {
          reported.add(key);
          checks.push({
            ok: false, severity: "error", compId: a.comp.id, pin: a.pin,
            text: `OUTPUT CONFLICT${viaRest === false ? "" : " when pressed/closed"}: ${a.label} is wired straight to ${b.label} — two outputs driving one wire can damage pins. Move one to a free pin, or put at least 220Ω between them. One pin, one job.`,
          });
        }
      }
    }
    // Low-value resistor between two outputs is still a fight.
    for (const c of project.components) {
      if (c.type !== "resistor") continue;
      const ohms = c.props.resistance ?? 220;
      if (ohms >= 220) continue;
      const netA = reachable(g, nodeKey(c.id, "A"));
      const netB = reachable(g, nodeKey(c.id, "B"));
      const outA = driven.find((d) => netA.get(nodeKey(d.comp.id, d.pin)) === false);
      const outB = driven.find((d) => d !== outA && netB.get(nodeKey(d.comp.id, d.pin)) === false);
      if (outA && outB) {
        checks.push({
          ok: false, severity: "error", compId: c.id, pin: "A",
          text: `OUTPUT CONFLICT through a ${ohms}Ω resistor: ${outA.label} and ${outB.label} fight through only ${ohms}Ω — use at least 220Ω between two outputs, or move one to a free pin.`,
        });
      }
    }
  }
  // ---------------------------------------------------------------------
  // Resolve-everything pass (2026-12-19): teaching-critical mistakes the
  // 1000-lab lanes listed as RISK-TO-VERIFY and probing confirmed were
  // silent. Real-life safety notes are "advice" (never block Simulate);
  // wiring that cannot work at all stays "warn".
  // ---------------------------------------------------------------------
  {
    // Unknown part type (old/corrupt save): name it, never crash.
    for (const c of project.components) {
      if (!COMP_META[c.type]) {
        checks.push({
          ok: false, severity: "error", compId: c.id,
          text: `Unknown part type "${String(c.type)}" on the bench — this save came from a different version; delete that part and add it again from the palette`,
        });
      }
    }
    if (arduino) {
      const directNet = (start: string): Set<string> => {
        const seen = new Set<string>([start]);
        const queue = [start];
        while (queue.length) {
          const n = queue.shift();
          if (!n) break;
          for (const e of g.get(n) ?? []) {
            if (e.via === "resistor" || e.via === "capacitor" || seen.has(e.to)) continue;
            seen.add(e.to);
            queue.push(e.to);
          }
        }
        return seen;
      };
      const boardPinIn = (net: Set<string>, re: RegExp): string | null => {
        for (const n of net) {
          const [comp, pin] = splitNode(n);
          if (comp === arduino.id && pin && re.test(pin)) return pin;
        }
        return null;
      };

      // Battery-powered driver/relay taking logic from the board but
      // with no common ground: the logic signal has no return path and
      // the input floats relative to the board.
      for (const c of project.components) {
        if (!["relay", "relay_2channel", "relay_4channel", "motor_driver", "motor_driver_l298n",
              "motor_driver_tb6612", "motor_driver_a4988", "mosfet_module_irf520"].includes(c.type)) continue;
        const vccNet = directNet(nodeKey(c.id, "VCC"));
        const gndNet = directNet(nodeKey(c.id, "GND"));
        const batteryFed = [...vccNet].some((n) => {
          const [comp, pin] = splitNode(n);
          const src = byId.get(comp);
          return src !== undefined && BATTERY_TYPES.has(src.type) && pin === "+";
        });
        if (!batteryFed || gndNet.has(nodeKey(arduino.id, "GND"))) continue;
        const logicPins = pinDefs(c.type).filter((pin) =>
          /^(SIG|IN[1-4]|AIN[12]|BIN[12]|STEP|ENA|ENB)$/.test(pin) && isWired(c, pin));
        const boardLogic = logicPins.some((pin) =>
          boardPinIn(directNet(nodeKey(c.id, pin)), /^D\d+$/) !== null);
        if (boardLogic) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin: "GND",
            text: `${compLabel(c)} is powered from a battery but its GND is not joined to board GND — the logic signal from the board has no return path (no common ground), so the input floats. Wire battery − / driver GND → board GND.`,
          });
        }
      }
      // Heavy two-wire loads fed straight from a digital pin: the pin
      // can source ~20mA, a motor/pump/fan wants 100mA+. Simulator runs
      // it (school kits model it this way), real board needs a driver.
      const HEAVY_LOAD = new Set<CompType>([
        "dc_motor", "dc_gear_motor", "water_pump", "water_pump_12v", "fan",
        "solenoid", "electromagnet", "vibration_motor", "air_pump",
        "peristaltic_pump", "peltier_module",
      ]);
      for (const c of project.components) {
        if (!HEAVY_LOAD.has(c.type) || !isWired(c, "+")) continue;
        const pin = boardPinIn(directNet(nodeKey(c.id, "+")), /^D\d+$/);
        if (pin) {
          checks.push({
            ok: false, severity: "advice", compId: c.id, pin: "+",
            text: `Real-life note: ${compLabel(c)} + is wired straight to board ${pin} — a digital pin can only supply ~20mA, this load wants far more and can damage the pin on real hardware. In a real build put a motor driver (L298N/TB6612 OUT pins), transistor/MOSFET or relay between ${pin} and the load, with a flyback diode across inductive loads (motor/pump/solenoid). The simulation runs either way.`,
          });
        }
      }
      // Stepper coils straight to board pins (NEMA17) — needs a driver.
      for (const c of project.components) {
        if (c.type !== "stepper_nema17") continue;
        const pin = ["A+", "A-", "B+", "B-"].map((p) => boardPinIn(directNet(nodeKey(c.id, p)), /^D\d+$/)).find(Boolean);
        if (pin) {
          checks.push({
            ok: false, severity: "advice", compId: c.id, pin: "A+",
            text: `Real-life note: ${compLabel(c)} coils are wired straight to board pins (${pin}…) — a NEMA17 needs a stepper driver (A4988 1A/1B/2A/2B) and its own supply on real hardware; board pins cannot drive the coils.`,
          });
        }
      }
      // Transistor base straight to a pin: no base resistor = pin and
      // base-emitter junction fight over current.
      for (const c of project.components) {
        if (!TRANSISTOR_TYPES.has(c.type) || !isWired(c, "B")) continue;
        const pin = boardPinIn(directNet(nodeKey(c.id, "B")), /^D\d+$/);
        if (pin) {
          checks.push({
            ok: false, severity: "advice", compId: c.id, pin: "B",
            text: `Real-life note: ${compLabel(c)} base (B) is wired straight to board ${pin} with no base resistor — add ~1kΩ between ${pin} and B on real hardware or the pin/base can be damaged.`,
          });
        }
      }
      // MOSFET gate floating while D/S are wired: gate picks up noise,
      // load switches randomly on real hardware.
      for (const c of project.components) {
        if (!MOSFET_TYPES.has(c.type)) continue;
        if (!isWired(c, "G") && (isWired(c, "D") || isWired(c, "S"))) {
          checks.push({
            ok: false, severity: "warn", compId: c.id, pin: "G",
            text: `${compLabel(c)} gate (G) is not wired — a floating MOSFET gate picks up noise and switches the load randomly. Wire G → a digital OUTPUT pin (through ~100Ω) and add a 10kΩ pull-down from G to GND.`,
          });
        }
      }
      // Two I2C parts of the same type share one bus address: both
      // answer together (mirrored), independent control is impossible.
      {
        const byType = new Map<CompType, Comp[]>();
        for (const c of project.components) {
          const pins = pinDefs(c.type);
          if (!pins.includes("SDA") || !pins.includes("SCL")) continue;
          if (!isWired(c, "SDA") || !isWired(c, "SCL")) continue;
          const list = byType.get(c.type) ?? [];
          list.push(c);
          byType.set(c.type, list);
        }
        for (const [type, list] of byType) {
          if (list.length > 1) {
            checks.push({
              ok: false, severity: "advice", compId: list[1]?.id, pin: "SDA",
              text: `Real-life note: ${list.length}× ${COMP_META[type].name} share the I2C bus (A4/A5) with the same address — on real hardware both respond to every command together (mirrored). For independent control, change one part's address (jumper/variant) or use a different part.`,
            });
          }
        }
      }
      // Servo power: big servo / many servos on the board 5V pin brown
      // out the board (resets, jitter) on real hardware.
      {
        const servosOnBoard5V = project.components.filter((c) =>
          SERVO_TYPES.has(c.type) && directNet(nodeKey(c.id, "VCC")).has(nodeKey(arduino.id, "5V")));
        const big = servosOnBoard5V.find((c) => c.type === "servo_mg996r");
        if (big) {
          checks.push({
            ok: false, severity: "advice", compId: big.id, pin: "VCC",
            text: `Real-life note: ${compLabel(big)} VCC is on the board 5V pin — an MG996R can pull 1A+ when it stalls and reset the board. Power VCC from a separate 5–6V supply and join the grounds (common GND) on real hardware.`,
          });
        } else if (servosOnBoard5V.length >= 3) {
          checks.push({
            ok: false, severity: "advice", compId: servosOnBoard5V[0]?.id, pin: "VCC",
            text: `Real-life note: ${servosOnBoard5V.length} servos share the board 5V pin — together they can brown out the board (resets/jitter). Power servo VCC from a separate 5V supply with common GND on real hardware.`,
          });
        }
      }
      // Button/switch read with pinMode INPUT and no pull resistor:
      // the pin floats when the button is released.
      {
        const clean = stripCodeForPinScan(project.code);
        const consts = pinConsts(clean);
        for (const m of clean.matchAll(/\bpinMode\s*\(\s*([A-Za-z_]\w*|A[0-7]|D\d{1,2}|\d+)\s*,\s*(INPUT|INPUT_PULLUP|OUTPUT)\s*\)/g)) {
          if (m[2] !== "INPUT") continue;
          const pin = resolvePinArg(m[1] ?? "", consts, false);
          if (!pin || !/^D\d+$/.test(pin)) continue;
          const net = directNet(nodeKey(arduino.id, pin));
          const button = project.components.find((c) =>
            AB_SWITCH_TYPES.has(c.type) &&
            (net.has(nodeKey(c.id, "A")) || net.has(nodeKey(c.id, "B"))));
          if (!button) continue;
          // A resistor from this net to a rail is a proper pull-up/down.
          const hasPull = project.components.some((c) => {
            if (c.type !== "resistor") return false;
            const aIn = net.has(nodeKey(c.id, "A"));
            const bIn = net.has(nodeKey(c.id, "B"));
            if (aIn === bIn) return false;
            const other = directNet(nodeKey(c.id, aIn ? "B" : "A"));
            return other.has(nodeKey(arduino.id, "5V")) || other.has(nodeKey(arduino.id, "3.3V")) ||
              other.has(nodeKey(arduino.id, "GND"));
          });
          if (!hasPull) {
            checks.push({
              ok: false, severity: "warn", compId: button.id, pin,
              text: `${compLabel(button)} is read on ${pin} with pinMode(${pin.slice(1)}, INPUT) but there is no pull-up/pull-down resistor — the pin floats when the button is released and reads random HIGH/LOW. Use pinMode(${pin.slice(1)}, INPUT_PULLUP) with the button to GND, or add a 10kΩ resistor from ${pin} to 5V/GND.`,
            });
          }
        }
      }
      // Analog pin tied straight to a rail: reading stuck at 0/1023.
      for (const pin of readPins(project.code)) {
        if (!/^A\d$/.test(pin)) continue;
        const net = directNet(nodeKey(arduino.id, pin));
        const rail = net.has(nodeKey(arduino.id, "5V")) ? "5V" : net.has(nodeKey(arduino.id, "GND")) ? "GND" : null;
        if (rail) {
          checks.push({
            ok: false, severity: "advice", compId: arduino.id, pin,
            text: `Real-life note: ${pin} is wired straight to ${rail} and code reads it — analogRead(${pin}) will be stuck at ${rail === "5V" ? "1023" : "0"} forever. Wire a sensor/potentiometer OUT to ${pin} instead.`,
          });
        }
      }
      // Resistor current abuse: tiny resistor across supply or from an
      // output pin to a rail (near-short through the resistor).
      for (const c of project.components) {
        if (c.type !== "resistor") continue;
        const ohms = c.props.resistance ?? 220;
        if (ohms >= 100) continue;
        const netA = directNet(nodeKey(c.id, "A"));
        const netB = directNet(nodeKey(c.id, "B"));
        const acrossSupply =
          (netA.has(nodeKey(arduino.id, "5V")) && netB.has(nodeKey(arduino.id, "GND"))) ||
          (netB.has(nodeKey(arduino.id, "5V")) && netA.has(nodeKey(arduino.id, "GND")));
        const outputPin = boardPinIn(netA, /^D\d+$/) ?? boardPinIn(netB, /^D\d+$/);
        const otherRail = outputPin
          ? (boardPinIn(netA, /^D\d+$/) ? netB : netA)
          : null;
        const outputToRail = outputPin !== null && otherRail !== null &&
          (otherRail.has(nodeKey(arduino.id, "GND")) || otherRail.has(nodeKey(arduino.id, "5V")));
        if (acrossSupply || outputToRail) {
          checks.push({
            ok: false, severity: ohms < 10 ? "error" : "warn", compId: c.id, pin: "A",
            text: `${ohms < 10 ? "NEAR-SHORT: " : ""}${ohms}Ω resistor sits ${acrossSupply ? "straight across 5V–GND" : `between output ${outputPin} and a rail`} — that draws ~${Math.round(5000 / Math.max(1, ohms))}mA, far beyond a pin/rail budget on real hardware. Use 220Ω or more for LEDs and 10kΩ for pull-ups.`,
          });
        }
      }
      // LED bypassed by a wire across its own legs (lane11: was
      // misdiagnosed as reversed).
      for (const c of project.components) {
        if (c.type !== "led") continue;
        if (directNet(nodeKey(c.id, "anode")).has(nodeKey(c.id, "cathode"))) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "anode",
            text: `${compLabel(c)} is bypassed: a wire joins its anode straight to its cathode, so current skips the LED and it stays dark. Remove that bypass wire — anode → 220Ω → pin, cathode → GND.` });
        }
      }
      // Potentiometer wiper tied to a rail while ends span rails.
      for (const c of project.components) {
        if (!["potentiometer", "slide_potentiometer", "trimmer_potentiometer"].includes(c.type)) continue;
        const wiper = directNet(nodeKey(c.id, "WIPER"));
        const wiperRail = wiper.has(nodeKey(arduino.id, "5V")) ? "5V"
          : wiper.has(nodeKey(arduino.id, "GND")) ? "GND" : null;
        if (wiperRail && isWired(c, "A") && isWired(c, "B")) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "WIPER",
            text: `${compLabel(c)} WIPER is wired straight to ${wiperRail} — turning the knob then shorts part of the track across the supply and the reading never changes. WIPER goes to an analog pin (A0), ends to 5V and GND.` });
        }
      }
      // I2C bus shorted to a rail or SDA-SCL joined.
      for (const c of project.components) {
        const pinsHere = pinDefs(c.type);
        if (!pinsHere.includes("SDA") || !pinsHere.includes("SCL")) continue;
        if (!isWired(c, "SDA") && !isWired(c, "SCL")) continue;
        const sda = directNet(nodeKey(c.id, "SDA"));
        const scl = directNet(nodeKey(c.id, "SCL"));
        if (sda.has(nodeKey(c.id, "SCL"))) {
          checks.push({ ok: false, severity: "error", compId: c.id, pin: "SDA",
            text: `${compLabel(c)} SDA and SCL are wired together — the I2C bus is shorted and nothing can talk. SDA → board SDA (A4/GPIO21), SCL → board SCL (A5/GPIO22), never joined.` });
        }
        for (const [pin, net] of [["SDA", sda], ["SCL", scl]] as const) {
          if (net.has(nodeKey(arduino.id, "5V")) || net.has(nodeKey(arduino.id, "GND"))) {
            checks.push({ ok: false, severity: "error", compId: c.id, pin,
              text: `${compLabel(c)} ${pin} is wired to a power rail — I2C lines go to the board ${pin} pin only, with pull-ups to 3.3V/5V through resistors, never straight to a rail.` });
          }
        }
      }
      // Servo SIG tied to a rail; PCA9685 OE/V+ truth.
      for (const c of project.components) {
        if (SERVO_TYPES.has(c.type) && isWired(c, "SIG")) {
          const net = directNet(nodeKey(c.id, "SIG"));
          if (net.has(nodeKey(arduino.id, "5V")) || net.has(nodeKey(arduino.id, "GND"))) {
            checks.push({ ok: false, severity: "warn", compId: c.id, pin: "SIG",
              text: `${compLabel(c)} SIG is wired to a power rail — a servo needs a PWM pulse from a digital pin (servo.attach + write), a steady rail will not move it and can stall/heat it. Move SIG to a D pin.` });
          }
        }
        if (c.type === "pca9685_servo_driver") {
          if (isWired(c, "OE") && directNet(nodeKey(c.id, "OE")).has(nodeKey(arduino.id, "5V"))) {
            checks.push({ ok: false, severity: "warn", compId: c.id, pin: "OE",
              text: `${compLabel(c)} OE is wired to 5V — OE is active-LOW, HIGH disables all 16 outputs. Wire OE to GND (or leave it for the board pull-down) to enable servos.` });
          }
          const anyChannel = pinDefs(c.type).some((pp) => /^CH\d+$/.test(pp) && isWired(c, pp));
          if (anyChannel && !isWired(c, "V+")) {
            checks.push({ ok: false, severity: "warn", compId: c.id, pin: "V+",
              text: `${compLabel(c)} V+ (servo power rail) is not wired — channels can signal but servos get no power. Feed V+ from a separate 5V battery pack, grounds common.` });
          }
        }
      }
      // LEDs sharing one series resistor / resistor far too small.
      {
        const ledList = project.components.filter((c) => c.type === "led");
        const resistorUsers = new Map<string, string[]>();
        // Wire-only net: a resistor that merely shares the GND/5V rail
        // with an LED (e.g. an ECHO divider leg) is not its series
        // resistor — only a resistor wired into the LED leg counts.
        const wireNet = (start: string): Set<string> => {
          const seen = new Set<string>([start]);
          const queue = [start];
          while (queue.length) {
            const n = queue.shift();
            if (!n) break;
            for (const e of g.get(n) ?? []) {
              if (e.via !== "wire" || seen.has(e.to)) continue;
              seen.add(e.to);
              queue.push(e.to);
            }
          }
          return seen;
        };
        for (const led of ledList) {
          for (const leg of ["anode", "cathode"] as const) {
            const net = wireNet(nodeKey(led.id, leg));
            for (const c of project.components) {
              if (c.type !== "resistor") continue;
              if (net.has(nodeKey(c.id, "A")) || net.has(nodeKey(c.id, "B"))) {
                const users = resistorUsers.get(c.id) ?? [];
                if (!users.includes(led.id)) users.push(led.id);
                resistorUsers.set(c.id, users);
                const ohms = c.props.resistance ?? 220;
                if (ohms < 100) {
                  checks.push({
                    ok: false, severity: "warn", compId: led.id, pin: "anode",
                    text: `${compLabel(led)} series resistor is only ${ohms}Ω — LED current will be far above 20mA on real hardware and can burn the LED/pin. Use 220Ω.`,
                  });
                }
              }
            }
          }
        }
        for (const [resId, users] of resistorUsers) {
          if (users.length > 1) {
            const res = byId.get(resId);
            checks.push({
              ok: false, severity: "advice", compId: resId, pin: "A",
              text: `Real-life note: ${users.length} LEDs share one ${res?.props.resistance ?? 220}Ω resistor — they split the current unevenly (one hogs, brightness differs, one failure kills all). Give each LED its own 220Ω resistor on real hardware.`,
            });
          }
        }
      }
      // ---- Capacity laws (lanes 21–30): real datasheet limits named in
      // plain words. Advice severity: the simulator is safe, a real part
      // would not be — Simulate is never blocked by these, and no
      // reading is ever invented to hide them.
      const onBoard5V = (c: Comp, pin = "VCC") =>
        directNet(nodeKey(c.id, pin)).has(nodeKey(arduino.id, "5V")) ||
        [...directNet(nodeKey(c.id, pin))].some((n) => {
          const [comp, p] = splitNode(n);
          return byId.get(comp)?.type === "breadboard" && (p ?? "").startsWith("+");
        });
      for (const c of project.components) {
        // SIM800L-class GSM: 3.4–4.4V only, 5V destroys it, 2A TX peaks.
        // Virtual/offline always. Advice only when VCC actually sits on
        // a board rail; an own ~4V battery supply is the correct build.
        if (c.type === "gsm_module" && isWired(c, "VCC")) {
          const vccNet = directNet(nodeKey(c.id, "VCC"));
          const onBoardRail = vccNet.has(nodeKey(arduino.id, "5V"))
            || vccNet.has(nodeKey(arduino.id, "3.3V"))
            || [...vccNet].some((n) => {
              const [comp, pin] = splitNode(n);
              return byId.get(comp)?.type === "breadboard" && (pin ?? "").startsWith("+");
            });
          checks.push(onBoardRail ? {
            ok: false, severity: "advice", compId: c.id, pin: "VCC",
            text: `Real-life note: ${compLabel(c)} models a SIM800L-class GSM module — the real chip runs on 3.4–4.4V only and 5V destroys it. It also pulls up to 2A in transmit bursts, so a real build needs its own 4V supply (never the board 5V/3.3V pin) with a big capacitor and common GND. The simulation sends nothing.`,
          } : {
            ok: true, severity: "ok", compId: c.id, pin: "VCC",
            text: `${compLabel(c)} is virtual/offline (nothing is sent) and powered from its own ~4V supply with common GND — never the board 5V pin, as a real SIM800L needs.`,
          });
        }
        // MQ gas sensors: heater warm-up, not a certified alarm.
        if ((c.type === "mq2_gas" || c.type === "mq135_air") && isWired(c, "VCC") && isWired(c, "GND")) {
          checks.push({
            ok: false, severity: "advice", compId: c.id, pin: "VCC",
            text: `Real-life note: ${compLabel(c)} has a hot sensing element — a real MQ sensor needs minutes of warm-up after power-on (and 24–48h burn-in when new) before readings settle, and it is cross-sensitive to other gases/alcohol. It is a learning sensor, never a certified gas alarm.`,
          });
        }
        // NeoPixel rings/strips: ~60mA per LED at full white.
        if ((c.type === "led_ring_12" || c.type === "led_ring_16" || c.type === "neopixel_strip" || c.type === "led_strip_sk6812") && onBoard5V(c)) {
          const count = c.type === "led_ring_16" ? (parseInt(c.props.variant ?? "", 10) || 24) : c.type === "led_ring_12" ? 12
            : c.type === "led_strip_sk6812"
              ? (parseInt(c.props.variant ?? "", 10) || 30) : 8;
          checks.push({
            ok: false, severity: "advice", compId: c.id, pin: "VCC",
            text: `Real-life note: ${compLabel(c)} can draw ~60mA per LED at full white (${count} LEDs ≈ ${count * 60}mA) — more than a USB/board 5V pin should supply. On real hardware power VCC from a separate 5V supply with common GND and keep brightness modest.`,
          });
        }
        // Code pixel-count vs placed part: simulate truthfully
        // (extra pixels simply do not exist) + named warning.
        if ((c.type === "led_ring_12" || c.type === "led_ring_16" ||
             c.type === "neopixel_strip" || c.type === "led_strip_sk6812") &&
            (isWired(c, "DIN") || isWired(c, "DOUT"))) {
          const partCount = c.type === "led_ring_16" ? (parseInt(c.props.variant ?? "", 10) || 24)
            : c.type === "led_ring_12" ? 12
            : c.type === "led_strip_sk6812"
              ? (parseInt(c.props.variant ?? "", 10) || 30) : 8;
          const codeCount =
            /Adafruit_NeoPixel\s+\w+\s*\(\s*(\d+)/.exec(project.code)?.[1] ??
            /#define\s+(?:NUMPIXELS|LED_COUNT|NUM_LEDS)\s+(\d+)/.exec(project.code)?.[1];
          if (codeCount && Number(codeCount) !== partCount) {
            checks.push({
              ok: false, severity: "advice", compId: c.id, pin: "DIN",
              text: `Code count ${codeCount} does not match ${compLabel(c)} (${partCount} pixels). Pixels past ${partCount} do not exist on this part — data passes to DOUT. Set the code count to ${partCount}, or place the part with ${codeCount} pixels.`,
            });
          }
          if (isWired(c, "DOUT") && !isWired(c, "DIN")) {
            checks.push({
              ok: false, severity: "advice", compId: c.id, pin: "DOUT",
              text: `${compLabel(c)} data is one way: DIN receives, DOUT sends to the next part. Wire the board pin to DIN, not DOUT — wired backwards it stays dark.`,
            });
          }
        }
        // Relay contacts: low-voltage loads only in school builds.
        // COM fed from a low-voltage rail/battery/shunt is the correct
        // build (ok row keeps the never-mains law visible); anything
        // else stays an advice warning.
        if ((c.type === "relay" || c.type === "relay_2channel" || c.type === "relay_4channel") &&
            pinDefs(c.type).some((p) => /^(COM|NO|NC)/.test(p) && isWired(c, p))) {
          const comPins = pinDefs(c.type).filter((p) => /^COM/.test(p) && isWired(c, p));
          const lowVoltage = comPins.length > 0 && comPins.every((cp) => {
            const net = directNet(nodeKey(c.id, cp));
            return net.has(nodeKey(arduino.id, "5V")) || net.has(nodeKey(arduino.id, "3.3V"))
              || [...net].some((n) => {
                const [comp, pin] = splitNode(n);
                const src = byId.get(comp);
                return (src?.type === "breadboard" && (pin ?? "").startsWith("+"))
                  || (src !== undefined && (BATTERY_TYPES.has(src.type) || src.type === "solar_panel" || src.type === "ina219_current") && pin !== "-");
              });
          });
          checks.push(lowVoltage ? {
            ok: true, severity: "ok", compId: c.id, pin: "COM",
            text: `${compLabel(c)} contacts switch a LOW-VOLTAGE load only (battery/5V/12V side). Never wire mains (230V) through a school relay build — teacher-supervised low voltage only.`,
          } : {
            ok: false, severity: "advice", compId: c.id, pin: "COM",
            text: `Real-life note: ${compLabel(c)} contacts switch a separate LOW-VOLTAGE load only (battery/5V/12V side). Never wire mains (230V) through a school relay build — that is blocked content in this lab, teacher-supervised low voltage only.`,
          });
        }
        // HC-SR04 ECHO is 5V: into a 3.3V-only board needs a divider.
        // directNet stops at resistors, so a real 1k+2k divider is
        // recognised as fixed; a straight wire to a board pin is not.
        if (ULTRASONIC_TYPES.has(c.type) && isWired(c, "ECHO") &&
            (arduino.type === "esp32" || arduino.type === "esp32_s3_board" || PI_TYPES.has(arduino.type))) {
          const echoNet = directNet(nodeKey(c.id, "ECHO"));
          const straightToBoard = [...echoNet].some((n) => {
            const [comp, pin] = splitNode(n);
            return comp === arduino.id && pin !== undefined && pin !== "GND" && pin !== "5V" && pin !== "3.3V";
          });
          checks.push(straightToBoard ? {
            ok: false, severity: "advice", compId: c.id, pin: "ECHO",
            text: `Real-life note: ${compLabel(c)} ECHO outputs 5V, but ${compLabel(arduino)} pins are 3.3V-only — on real hardware put a resistor divider (e.g. 1kΩ + 2kΩ) between ECHO and the board pin, or use a 3.3V ultrasonic variant. No echo within range reads UNKNOWN/0 here, never an invented distance.`,
          } : {
            ok: true, severity: "ok", compId: c.id, pin: "ECHO",
            text: `${compLabel(c)} ECHO reaches the 3.3V-only board through a resistor divider, so 5V never hits the pin. No echo within range reads UNKNOWN/0, never an invented distance.`,
          });
        }
      }
      // DHT sampling rate: DHT11 ≥1s between reads (DHT22 ≥2s).
      if (project.components.some((c) => c.type === "dht11" || c.type === "temp_humidity") &&
          /\b(readTemperature|readHumidity|dht\.read|DHT)/i.test(project.code)) {
        const delays = [...project.code.matchAll(/\bdelay\s*\(\s*(\d+)\s*\)/g)].map((m) => Number(m[1]));
        if (delays.length && Math.min(...delays) < 1000) {
          checks.push({
            ok: false, severity: "advice", pin: "DATA",
            text: "Real-life note: DHT11/DHT22 sensors answer at most once per second (DHT22: once per 2s) — polling faster returns stale/failed readings on real hardware. Keep delay(1000) or more between DHT reads.",
          });
        }
      }
      // 12-bit ADC truth: mapping analogRead over 0-1023 on a 12-bit
      // board inflates every reading ~4x unless the sketch declares
      // analogReadResolution(10) (browser-318 Lessons 64/68/71).
      if ((boardLayout(arduino.type)?.adcBits ?? 10) === 12 &&
          /\banalogRead\s*\(/.test(project.code) &&
          /0\s*,\s*1023/.test(project.code) &&
          !/analogReadResolution\s*\(\s*10\s*\)/.test(project.code)) {
        checks.push({
          ok: false, severity: "advice", compId: arduino.id,
          text: "Real-life note: this board's ADC is 12-bit, so analogRead gives 0-4095 — mapping it over 0-1023 makes readings about 4x too big. Add analogReadResolution(10); in setup(), or map over 0-4095.",
        });
      }
      // ESP32 strapping + ADC2/Wi-Fi traps.
      if (arduino.type === "esp32") {
        // ESP32 classic only: GPIO12 strapping/flash-voltage trap.
        // (ESP32-S3 GPIO12 is a plain GPIO — no false warning.)
        if (isWired(arduino, "GPIO12")) {
          checks.push({
            ok: false, severity: "advice", compId: arduino.id, pin: "GPIO12",
            text: "Real-life note: ESP32 GPIO12 is a strapping pin — if it is HIGH at reset the board will not boot (wrong flash voltage). Avoid driving GPIO12 from a sensor/button that can hold it high during power-on; pick another GPIO for outputs.",
          });
        }
        const adc2 = [0, 2, 4, 12, 13, 14, 15, 25, 26, 27];
        const wifi = /\bWiFi\b/.test(project.code);
        const adc2Used = [...project.code.matchAll(/\banalogRead\s*\(\s*(\d+)\s*\)/g)]
          .map((m) => Number(m[1])).filter((n) => adc2.includes(n));
        if (wifi && adc2Used.length) {
          checks.push({
            ok: false, severity: "advice", compId: arduino.id, pin: `GPIO${adc2Used[0]}`,
            text: `Real-life note: GPIO${adc2Used[0]} is an ESP32 ADC2 pin — ADC2 cannot be used while Wi-Fi is on, so analogRead there fails on real hardware. Move the sensor to an ADC1 pin (GPIO32–39).`,
          });
        }
      }
      // Uno/Nano D0/D1 = USB Serial: wiring there fights upload/Serial.
      if ((arduino.type === "arduino_uno" || arduino.type === "arduino_nano" || arduino.type === "arduino_mega") &&
          /\bSerial\s*\./.test(project.code) && (isWired(arduino, "D0") || isWired(arduino, "D1"))) {
        checks.push({
          ok: false, severity: "advice", compId: arduino.id, pin: isWired(arduino, "D0") ? "D0" : "D1",
          text: "Real-life note: D0/D1 are the USB Serial pins on this board — a part wired there fights sketch upload and Serial Monitor on real hardware. Move it to another digital pin (D2–D13) unless it is a deliberate UART device.",
        });
      }
    }
  }
  // OPEN-form truth (evidence v3): a selectable variant whose real
  // pins differ from the modelled pins must never be silent. Advice
  // severity (shown in Checks, does not block Simulate) names the
  // gap and the exact part/form to use instead; wiring a contact the
  // chosen form does not have is a warn. The 318 catalogue builds use
  // none of these variants, so catalogue checks stay clean.
  for (const c of project.components) {
    const v = c.props.variant ?? "";
    const label = compLabel(c);
    const advice = (text: string, pin?: string) =>
      checks.push({ ok: false, severity: "advice", compId: c.id, pin, text });
    if (c.type === "breadboard" && v.includes("perfboard")) {
      advice(`Real-life note: ${label} is the perfboard form — real perfboard pads are isolated (every joint is soldered point to point), but this model connects rails/rows like a breadboard. Plan real perfboard wiring pad by pad.`);
    } else if (c.type === "breadboard" && (v.includes("half-size") || v.includes("mini"))) {
      advice(`Real-life note: ${label} is the ${v} form — the model keeps the full-size contact map and continuous rails (a real board's split rail gap is not modelled). Check rail continuity on the real board before powering.`);
    } else if ((c.type === "oled_ssd1306" || c.type === "oled_sh1106") && v.includes("SPI")) {
      advice(`Real-life note: ${label} is the SPI form, but the modelled pins are the I2C header (GND/VCC/SCL/SDA). A real SPI module's silk is GND/VCC/CLK/DIN/DC/CS/RST-class — wire the real module by its silkscreen, not by these pin names.`, "SDA");
    } else if (c.type === "lcd" && v === "parallel") {
      advice(`Real-life note: ${label} is the parallel form, but the modelled pins are the I2C backpack (GND/VCC/SDA/SCL). A real parallel LCD has a 16-pin HD44780 header (VSS/VDD/VO/RS/RW/E/D0-D7/A/K) — that header is not modelled; the I2C backpack form matches these pins.`, "SDA");
    } else if (c.type === "toggle_switch" && v === "DPDT") {
      advice(`Real-life note: ${label} is the DPDT form — only one pole (COM/NO/NC) is modelled; the second pole's contacts are not on this part. Use a second toggle for the other pole.`);
    } else if (c.type === "dip_switch" && (v === "2-way" || v === "4-way")) {
      advice(`Real-life note: ${label} is the ${v} form — the contact map shown is the 8-way DIP-16. On the real ${v} switch only the first ${v === "2-way" ? "2" : "4"} switch pairs exist.`);
    } else if (c.type === "membrane_keypad_4x3" && v === "4×4") {
      advice(`Real-life note: ${label} is the 4×4 form — the C4 column contact is not modelled here (R1-R4/C1-C3 only). Use the Keypad 4×4 part for a true 4×4 matrix.`, "C3");
    } else if (c.type === "soil_moisture" && v === "capacitive") {
      advice(`Real-life note: ${label} is set to the capacitive form, but the modelled pins are the resistive FC-28 (VCC/GND/DO/AO). A capacitive module is GND/VCC/AOUT with no DO — use the Capacitive Soil v2 part for that module.`, "DO");
    } else if (c.type === "pca9685_servo_driver" && v.includes("chained")) {
      advice(`Real-life note: ${label} is the chained ×2 form (0x40+0x41) — one board's header + CH0-CH15 are modelled; the second board's contacts are not. Add a second PCA9685 part for channels 16-31.`);
    } else if (c.type === "arduino_mega" && v.includes("Wi-Fi")) {
      advice(`Real-life note: ${label} is the Mega + Wi-Fi form — the plain Mega header is modelled; the onboard ESP8266 switch/pins are not. Wi-Fi behaviour here is the simulated model, no real network.`);
    } else if (c.type === "rgb_led" && v.includes("anode")) {
      advice(`Real-life note: ${label} is common-anode — the common leg (labelled GND on this part) must go to 5V, and R/G/B sink current to the PWM pins through 220Ω each. The contact name is common-cathode naming.`, "GND");
    } else if (c.type === "joystick" && v === "analog XY") {
      if (isWired(c, "SW")) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "SW",
          text: `${label} is the analog-XY form with no button, but SW is wired — that contact does not exist on this form. Remove the SW wire, or choose the "analog XY + button" form.` });
      } else {
        advice(`Real-life note: ${label} is the analog-XY form (no button) — the SW contact shown belongs to the button form and does not exist on this one.`, "SW");
      }
    }
    // INA219 shunt: VIN+/VIN- belong in series with the load. One
    // side wired alone measures nothing; neither wired is a model
    // slider reading, named as advice (module VCC/GND/I2C still run).
    if (c.type === "ina219_current") {
      const plus = isWired(c, "VIN+"), minus = isWired(c, "VIN-");
      if (plus !== minus) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: plus ? "VIN-" : "VIN+",
          text: `${label} shunt is half-wired — VIN+ takes the load supply + and VIN- continues to the load, in series. Wire both, or the current reading is meaningless on real hardware.` });
      } else if (!plus) {
        advice(`Real-life note: ${label} VIN+/VIN- are not in series with a load, so the current value is the model slider. On real hardware: supply + → VIN+, VIN- → load, load → GND.`, "VIN+");
      }
    }
  }
  // Output-truth protocol/power checks (boss audit 2026-12-21: run all
  // 318 and correct everything — UART wired to analog pins, I2C on
  // input-only pins, DHT read as analog, LoRa mode pins floating,
  // current sensors not in series, parallel supplies, motor power
  // from the board, ESP32 strapping pins in catalogue builds).
  if (arduino) {
    const layout = boardLayout(arduino.type);
    const boardEndsOf = (compId: string, pin: string): Array<{ native: string; logical: string }> => {
      const out: Array<{ native: string; logical: string }> = [];
      for (const w of project.wires) {
        for (const [a, b] of [[w.from, w.to], [w.to, w.from]] as const) {
          if (a.comp === compId && a.pin === pin && b.comp === arduino.id) {
            out.push({ native: b.pin, logical: logicalBoardPin(arduino.type, b.pin) });
          }
        }
      }
      return out;
    };
    const reachBoard = (compId: string, pin: string, logical: string): boolean => {
      for (const node of reachable(g, nodeKey(compId, pin)).keys()) {
        const [cid, pp] = splitNode(node);
        if (cid === arduino.id && pp === logical) return true;
      }
      return false;
    };
    const UART_TYPES = new Set<CompType>(["gps_module", "gps_neo6m", "bluetooth_module", "bluetooth_hm10",
      "hc05_bluetooth", "gsm_module", "lora_module", "fingerprint_sensor", "co2_sensor", "pm25_pms5003", "dfplayer_mini_mp3"]);
    for (const c of project.components) {
      if (BOARD_TYPES.has(c.type) || c.type === "breadboard") continue;
      const label = compLabel(c);
      const pins = pinDefs(c.type);
      if (UART_TYPES.has(c.type)) {
        for (const pin of pins.filter((x) => x === "TX" || x === "TXD" || x === "RX" || x === "RXD")) {
          for (const e of boardEndsOf(c.id, pin)) {
            if (e.logical.startsWith("A")) {
              checks.push({ ok: false, severity: "warn", compId: c.id, pin,
                text: `${label} ${pin} is a UART serial pin but is wired to analog pin ${e.native} — serial data is digital, never an analog reading. Cross it to a digital pin (module TX → board RX input, module RX ← board TX output, e.g. SoftwareSerial D10/D11 on Uno).` });
            }
          }
        }
      }
      if (pins.includes("SDA") && pins.includes("SCL") && layout) {
        for (const [pin, want] of [["SDA", layout.i2c.sda], ["SCL", layout.i2c.scl]] as const) {
          const ends = boardEndsOf(c.id, pin);
          if (ends.length && !ends.some((e) => e.native === want)) {
            checks.push({ ok: false, severity: "warn", compId: c.id, pin,
              text: `${label} ${pin} is wired to ${ends.map((e) => e.native).join("/")} but I2C ${pin} on ${compLabel(arduino)} is ${want} — on the wrong pin the bus never answers and readings are UNKNOWN. Move ${pin} → ${want}.` });
          }
        }
      }
      if (c.type === "temp_humidity" || c.type === "dht11") {
        // Pi 5V truth: DHT powered at 5V pulls DATA up to 5V into a
        // 3.3V-only Pi GPIO. On Pi, DHT VCC must be 3.3V.
        if (PI_TYPES.has(arduino.type) && reachBoard(c.id, "VCC", "5V")) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "VCC",
            text: `${label} VCC is fed 5V on a Raspberry Pi — its DATA pull-up then puts 5V into a 3.3V-only GPIO and can damage the Pi. Feed DHT VCC from Pi 3.3V.` });
        }
        if (isWired(c, "DATA")) {
          checks.push({ ok: false, severity: "advice", compId: c.id, pin: "DATA",
            text: `Real-life note: ${label} DATA needs a 4.7kΩ–10kΩ pull-up resistor to VCC on real hardware (many modules include it on-board). Without it a real DHT reads NaN.` });
        }
        for (const e of boardEndsOf(c.id, "DATA")) {
          if (e.logical.startsWith("A")) {
            checks.push({ ok: false, severity: "warn", compId: c.id, pin: "DATA",
              text: `${label} DATA is a digital one-wire protocol pin but is wired to analog pin ${e.native} — a DHT is never read with analogRead. Wire DATA to a digital pin and read it with the DHT library (DHT dht(pin, DHT22); dht.readTemperature()).` });
          }
        }
      }
      if (c.type === "touch_sensor" || c.type === "imu" || c.type === "keypad") {
        for (const pin of ["IRQ", "INT", "SDO"]) {
          for (const e of boardEndsOf(c.id, pin)) {
            if (e.logical.startsWith("A")) {
              checks.push({ ok: false, severity: "warn", compId: c.id, pin,
                text: `${label} ${pin} is a digital ${pin === "SDO" ? "serial-data" : "interrupt/status"} output but is wired to analog pin ${e.native} — this part talks ${c.type === "keypad" ? "2-wire serial (SCL clock + SDO data)" : "I2C (SDA/SCL)"}, it is not an analog sensor. Wire ${pin} to a digital input pin.` });
            }
          }
        }
      }
      if (c.type === "lora_module") {
        for (const pin of ["M0", "M1"]) {
          if (!isWired(c, pin)) {
            checks.push({ ok: false, severity: "warn", compId: c.id, pin,
              text: `${label} ${pin} is floating — E32 LoRa mode pins must be set: M0 and M1 to GND for transparent UART mode. A floating mode pin can leave the radio asleep or in config mode.` });
          }
        }
        if (!isWired(c, "AUX")) {
          checks.push({ ok: false, severity: "advice", compId: c.id, pin: "AUX",
            text: `Real-life note: ${label} AUX is not wired — AUX goes HIGH when the module is ready/idle. Wire it to a digital input to know when a packet finished sending.` });
        }
      }
      if (c.type === "current_sensor") {
        const plus = isWired(c, "IP+"), minus = isWired(c, "IP-");
        if (plus !== minus) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: plus ? "IP-" : "IP+",
            text: `${label} current path is half-wired — IP+ and IP- are screw terminals in SERIES with the load (supply + → IP+, IP- → load +). Wire both, or it measures nothing on real hardware.` });
        } else if (!plus && isWired(c, "OUT")) {
          checks.push({ ok: false, severity: "advice", compId: c.id, pin: "IP+",
            text: `Real-life note: ${label} IP+/IP- are not in series with a load, so the current value is the model slider. On real hardware: supply + → IP+, IP- → load, load − → GND; OUT rests at 2.5V at 0A.` });
        }
      }
      if (BATTERY_TYPES.has(c.type) || c.type === "solar_panel") {
        if (reachBoard(c.id, "+", "5V")) {
          checks.push({ ok: false, severity: "error", compId: c.id, pin: "+",
            text: `PARALLEL SUPPLIES: ${label} + is wired into the board 5V net — two supplies fighting on one rail back-feeds the board regulator/USB and can damage both. Power loads from the battery OR the board, with grounds common, never + to +.` });
        }
      }
      if (c.type === "motor_driver" || c.type === "motor_driver_l298n" || c.type === "motor_driver_tb6612" || c.type === "mosfet_module_irf520") {
        const supplyPin = c.type === "motor_driver_tb6612" ? "VM" : c.type === "motor_driver_l298n" ? "12V" : c.type === "mosfet_module_irf520" ? "VIN+" : "VCC";
        if (reachBoard(c.id, supplyPin, "5V") || reachBoard(c.id, supplyPin, "3.3V")) {
          checks.push({ ok: false, severity: "advice", compId: c.id, pin: supplyPin,
            text: `Real-life note: ${label} ${supplyPin} (motor/load supply) is fed from the board supply — motors draw far more than a board 5V pin/USB should give and will brown-out/reset a real board. Feed ${supplyPin} from a separate battery pack and join the grounds.` });
        }
      }
      // 5V-class parts starved on 3.3V: PIR (4.5-20V), HC-SR04, SG90
      // servo and 5V relay coils do not work correctly at 3.3V.
      if (c.type === "bme280_env" && reachBoard(c.id, "VCC", "5V")) {
        checks.push({ ok: false, severity: "warn", compId: c.id, pin: "VCC",
          text: `${label} VCC is fed 5V but the BME280 chip is 3.3V only (1.71–3.6V) — 5V can damage it. Feed VCC from the board 3.3V pin; SDA/SCL stay on the I2C pins.` });
      }
      // 3.3V-only chips fed 5V (lane03 B8, lane06): BMP280/MPU6050
      // bare-chip breakouts, RC522, nRF24L01, ESP-01, APDS9960.
      const THREE_V3_ONLY: Partial<Record<CompType, string>> = {
        bmp280: "BMP280 chip is 3.3V only (1.71–3.6V) unless your breakout has a regulator",
        mpu6050: "MPU6050 chip is 3.3V logic (2.375–3.46V) unless your breakout has a regulator",
        rfid_rc522: "RC522 is 3.3V only — 5V on its supply pin destroys it",
        nrf24l01_radio: "nRF24L01 VCC is 3.3V only (1.9–3.6V) — 5V destroys it",
        wifi_esp01: "ESP-01 is 3.3V only — 5V destroys it",
        apds9960_gesture: "APDS9960 is 3.3V only unregulated",
      };
      const v3note = THREE_V3_ONLY[c.type];
      if (v3note) {
        const supplyPin = pins.includes("VCC") ? "VCC" : pins.includes("3V3") ? "3V3" : "VDD";
        if (reachBoard(c.id, supplyPin, "5V")) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: supplyPin,
            text: `${label} ${supplyPin} is fed 5V but ${v3note}. Feed ${supplyPin} from the board 3.3V pin and keep its signal pins at 3.3V logic.` });
        }
      }
      // HC-05/HC-06 RX is 3.3V logic: board TX (5V) needs a divider
      // (lane06/lane09). Direct wire = warn with exact divider.
      if (c.type === "hc05_bluetooth" || c.type === "bluetooth_module") {
        const rxPin = pins.includes("RXD") ? "RXD" : "RX";
        const rxReach = reachable(g, nodeKey(c.id, rxPin));
        let directTx = false;
        for (const [node, viaR] of rxReach) {
          if (viaR) continue;
          const [cid, pp] = splitNode(node);
          if (cid === arduino.id && pp && /^D\d+$/.test(pp)) directTx = true;
        }
        if (directTx && (BOARD_LAYOUTS[arduino.type]?.logicVolts ?? 5) === 5) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: rxPin,
            text: `${label} ${rxPin} is wired straight to a 5V board TX pin — HC-05/HC-06 RX logic is 3.3V. Put a 1kΩ/2kΩ divider between board TX and ${rxPin} (TX → 1kΩ → ${rxPin}, ${rxPin} → 2kΩ → GND). Module TX back to board RX is fine direct.` });
        }
      }
      if (c.type === "water_flow_yfs201" && isWired(c, "OUT")) {
        const outReach = reachable(g, nodeKey(c.id, "OUT"));
        const pulled = outReach.get(nodeKey(arduino.id, "3.3V")) === true ||
          outReach.get(nodeKey(arduino.id, "5V")) === true;
        if (!pulled) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "OUT",
            text: `${label} OUT is open-collector — it can only pull down. Add a 10kΩ pull-up resistor from OUT to ${BOARD_LAYOUTS[arduino.type]?.logicVolts === 3.3 ? "3.3V (never 5V into Pi/ESP32 GPIO)" : "5V"} or pulses will not read cleanly.` });
        }
      }
      // 5V-powered output into a 3.3V-logic board GPIO (lane03 B4,
      // lane09 B7): HC-SR04 ECHO, MCP3008 DOUT at 5V VDD, HC-06 TX,
      // 74HC Y at 5V. Divider in path (via resistor) is the fix.
      if ((BOARD_LAYOUTS[arduino.type]?.logicVolts ?? 5) === 3.3) {
        const REGULATED_3V3 = new Set<CompType>(["oled_ssd1306", "imu", "touch_sensor",
          "tsl2561_lux", "sht31_temp_humidity", "tcs34725_color", "sgp30_air", "veml7700_lux",
          "max30102_spo2", "mlx90614_ir_thermometer", "co2_sensor", "bme280_env", "bmp280",
          "mpu6050", "rfid_rc522", "nrf24l01_radio", "wifi_esp01", "bluetooth_hm10", "camera_module", "pir_sensor", "water_flow_yfs201"]); // HC-SR501 OUT 3.3V; YF-S201 open-collector
        if (!REGULATED_3V3.has(c.type)) {
          const supplyPin = pins.includes("VCC") ? "VCC" : pins.includes("VDD") ? "VDD" : pins.includes("VIN") ? "VIN" : null;
          const fed5V = supplyPin !== null && reachable(g, nodeKey(c.id, supplyPin)).get(nodeKey(arduino.id, "5V")) === false;
          if (fed5V) {
            for (const outPin of pins.filter((pp) => ["ECHO", "OUT", "TX", "TXD", "DOUT", "DO", "AO", "MISO", "1Y", "2Y", "3Y", "4Y", "5Y", "6Y", "Q0", "Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7"].includes(pp))) {
              const reach = reachable(g, nodeKey(c.id, outPin));
              for (const [node, viaR] of reach) {
                if (viaR) continue;
                const [cid, pp] = splitNode(node);
                if (cid === arduino.id && pp && /^D\d+$/.test(pp)) {
                  checks.push({ ok: false, severity: "error", compId: c.id, pin: outPin,
                    text: `5V INTO 3.3V GPIO: ${label} ${outPin} is a 5V output (part fed 5V) wired straight to ${compLabel(arduino)} ${nativeBoardPin(arduino.type, pp)} — 3.3V GPIO is not 5V tolerant and can be damaged. Use a 1kΩ/2kΩ divider (output → 1kΩ → GPIO, GPIO → 2kΩ → GND), a level shifter, or power the part from 3.3V if it allows.` });
                }
              }
            }
          }
        }
      }
      if (["pir_sensor", "ultrasonic_hcsr04", "ultrasonic_us100", "servo", "servo_mg996r", "relay"].includes(c.type) && pins.includes("VCC")) {
        if (reachBoard(c.id, "VCC", "3.3V") && !reachBoard(c.id, "VCC", "5V")) {
          checks.push({ ok: false, severity: "warn", compId: c.id, pin: "VCC",
            text: `${label} VCC is fed 3.3V but this part needs 5V-class power (PIR 4.5–20V, HC-SR04 5V, SG90 4.8–6V, relay coil 5V) — it will misread, chatter or stay OFF. Feed VCC from 5V and keep signal levels board-safe.` });
        }
      }
    }
    if (PI_TYPES.has(arduino.type)) {
      // Checks false-clean fix: 5V reaching a Pi GPIO is damage, not
      // clean. GPIO nets are logical D<n> in the graph.
      for (const w of project.wires) {
        for (const end of [w.from, w.to]) {
          if (end.comp !== arduino.id || !/^GPIO\d+$/.test(end.pin)) continue;
          if (reachBoard(arduino.id, logicalBoardPin(arduino.type, end.pin), "5V")) {
            checks.push({ ok: false, severity: "error", compId: arduino.id, pin: end.pin,
              text: `5V INTO PI GPIO: ${end.pin} is wired into the 5V net — Raspberry Pi GPIO is 3.3V only and 5V can destroy the pin/Pi. Move that wire to a 3.3V-safe signal (divider for 5V outputs like HC-SR04 ECHO).` });
          }
        }
      }
    }
    if (arduino.type === "esp32") {
      for (const pin of ["GPIO2", "GPIO5", "GPIO15"]) {
        if (isWired(arduino, pin)) {
          checks.push({ ok: false, severity: "advice", compId: arduino.id, pin,
            text: `Real-life note: ESP32 ${pin} is a strapping pin — its level at reset selects boot mode, so a button/sensor holding it wrong at power-on can stop the board booting. Catalogue builds avoid it; prefer a plain GPIO for student wiring.` });
        }
      }
      for (const pin of ["GPIO34", "GPIO35", "GPIO36", "GPIO39"]) {
        if (!isWired(arduino, pin)) continue;
        for (const w of project.wires) {
          const ends = [w.from, w.to];
          const boardEnd = ends.find((e) => e.comp === arduino.id && e.pin === pin);
          const otherEnd = ends.find((e) => e.comp !== arduino.id);
          if (!boardEnd || !otherEnd) continue;
          const other = byId.get(otherEnd.comp);
          if (other && !["AO", "OUT", "AOUT", "WIPER", "VRx", "VRy", "SIG", "VOUT", "S"].includes(otherEnd.pin)) {
            checks.push({ ok: false, severity: "warn", compId: arduino.id, pin,
              text: `ESP32 ${pin} is INPUT-ONLY (ADC1, no output, no internal pull-up) but is wired to ${compLabel(other)} ${otherEnd.pin} — it can only read an analog voltage. Move digital/I2C/UART/button wiring to an output-capable GPIO.` });
          }
        }
      }
    }
  }
  // Group identical issues: N copies of the same truth are ONE card
  // ("2 parts: …"), so the badge counts things to fix, not echoes.
  const grouped: Check[] = [];
  const groupAt = new Map<string, number>();
  for (const c of checks) {
    if (c.ok) { grouped.push(c); continue; }
    const key = `${c.severity ?? ""}|${c.text}`;
    const at = groupAt.get(key);
    if (at === undefined) {
      groupAt.set(key, grouped.length);
      grouped.push(c);
    } else {
      const first = grouped[at];
      if (first) {
        const m = /^(\d+) parts: /.exec(first.text);
        const n = m ? Number(m[1]) + 1 : 2;
        grouped[at] = { ...first, text: `${n} parts: ${m ? first.text.slice(m[0].length) : first.text}` };
      }
    }
  }
  return grouped;
}

export interface QuickConnect {
  fromPin: string;
  toComp: string;
  toPin: string;
  /** e.g. "anode (+) → Arduino Uno D9" */
  label: string;
  /** Plain-words why this connection is the sensible one. */
  reason: string;
  /** True when clicking must insert a 220Ω resistor in series
   *  (LED/optocoupler anode): the wire is never made direct. */
  viaResistor?: boolean;
}

/**
 * Smart one-click wiring suggestions for the selected part: every
 * unwired pin gets sensible board destinations (power to the right
 * rail, I2C to A4/A5, signals to PWM/digital/analog pins, preferring
 * pins the sketch already uses and pins nothing else is using).
 * Never suggests a short or a wrong rail: VCC never goes to GND,
 * 3V3 never goes to 5V, signal pins never go to a power rail
 * (except the classic resistor/button/cathode cases where that IS
 * the correct circuit). Clicking one creates a real netlist wire.
 */
export function quickConnectSuggestions(project: Project, compId: string): QuickConnect[] {
  const comp = project.components.find((c) => c.id === compId);
  if (!comp) return [];
  const wired = new Set<string>();
  for (const w of project.wires) {
    if (w.from.comp === compId) wired.add(w.from.pin);
    if (w.to.comp === compId) wired.add(w.to.pin);
  }
  const board = project.components.find((c) => BOARD_TYPES.has(c.type) && c.id !== compId)
    ?? (BOARD_TYPES.has(comp.type) ? comp : undefined);
  const out: QuickConnect[] = [];
  const push = (fromPinIn: string, toComp: Comp, toPinIn: string, pinLabel: string, reason: string, viaResistor = false) => {
    // Suggestions are authored in logical roles (D9/A4/5V); the wire
    // itself lands on the board's native pin (GPIO13/GP26/VIN…).
    const fromPin = BOARD_LAYOUTS[comp.type] ? nativeBoardPin(comp.type, fromPinIn) : fromPinIn;
    const toPin = BOARD_LAYOUTS[toComp.type] ? nativeBoardPin(toComp.type, toPinIn) : toPinIn;
    if (wired.has(fromPin)) return;
    if (!pinDefs(toComp.type).includes(toPin)) return;
    const dup = project.wires.some((w) =>
      (w.from.comp === compId && w.from.pin === fromPin && w.to.comp === toComp.id && w.to.pin === toPin) ||
      (w.to.comp === compId && w.to.pin === fromPin && w.from.comp === toComp.id && w.from.pin === toPin));
    if (dup) return;
    // Hard safety rails — these combinations are never suggested.
    const toLogical = BOARD_LAYOUTS[toComp.type] ? logicalBoardPin(toComp.type, toPin) : toPin;
    // D13 is the onboard-LED / SPI clock pin: only a deliberate SPI
    // clock suggestion may use it, never a generic signal suggestion.
    if (toLogical === "D13" && !/SPI|clock|SCK/i.test(reason)) return;
    if (["VCC", "3V3", "+5V", "VIN", "VDD", "VS"].includes(fromPin) && toLogical === "GND") return;
    if ((fromPin === "GND" || fromPin === "GND2") && (toLogical === "5V" || toLogical === "3.3V")) return;
    if (fromPin === "3V3" && toLogical === "5V") return;
    if (out.some((s) => s.fromPin === fromPin && s.toComp === toComp.id && s.toPin === toPin)) return;
    out.push({
      fromPin, toComp: toComp.id, toPin,
      label: viaResistor
        ? `${pinLabel} → 220Ω resistor → ${COMP_META[toComp.type].name} ${toPin}`
        : `${pinLabel} → ${COMP_META[toComp.type].name} ${toPin}`,
      reason,
      viaResistor: viaResistor || undefined,
    });
  };

  // Selected board: offer breadboard power rails.
  if (BOARD_TYPES.has(comp.type)) {
    const bb = project.components.find((c) => c.type === "breadboard" && !(c.props.variant ?? "").includes("perfboard"));
    if (bb) {
      push("5V", bb, "+1", "5V", "Power the breadboard + rail from the board 5V pin.");
      push("GND", bb, "-1", "GND", "Common ground: breadboard − rail to board GND.");
    }
    return out;
  }
  if (!board) return out;

  // Selected breadboard: rails to the board. Perfboard pads are
  // isolated, so there is no rail to quick-connect.
  if (comp.type === "breadboard" && (comp.props.variant ?? "").includes("perfboard")) return out;
  if (comp.type === "breadboard") {
    push("+1", board, "5V", "+ rail", "Breadboard + rail takes board 5V power.");
    push("-1", board, "GND", "− rail", "Breadboard − rail is the common GND.");
    return out;
  }

  const boardWired = new Set<string>();
  for (const w of project.wires) {
    if (w.from.comp === board.id) boardWired.add(w.from.pin);
    if (w.to.comp === board.id) boardWired.add(w.to.pin);
  }
  const unusedFirst = (list: string[]) =>
    [...list.filter((p) => !boardWired.has(p)), ...list.filter((p) => boardWired.has(p))];
  const fwWrite = [...writePins(project.code)];
  const fwRead = [...readPins(project.code)];
  const prefer = (list: string[], preferred: string[]) =>
    [...preferred.filter((p) => list.includes(p)), ...unusedFirst(list).filter((p) => !preferred.includes(p))];
  const pwm = prefer(["D3", "D5", "D6", "D9", "D10", "D11"], fwWrite);
  const digIn = prefer(["D2", "D4", "D7", "D8", "D12"], fwRead);
  const digOut = prefer(["D4", "D7", "D8", "D12", "D2"], fwWrite);
  const analog = prefer(["A0", "A1", "A2", "A3"], fwRead);
  const rated = ratedVolts(comp);
  const kind = COMP_META[comp.type].kind;
  const isStrip = comp.type === "neopixel_strip" || comp.type === "led_strip_sk6812"
    || comp.type === "led_ring_12" || comp.type === "led_ring_16";
  const pinLabel = (pin: string): string => {
    if (comp.type === "resistor" && pin === "A") return "Pin 1 (A)";
    if (comp.type === "resistor" && pin === "B") return "Pin 2 (B)";
    if (comp.type === "timer_ne555" && pin === "GND") return "GND (pin 1)";
    if (isStrip && pin === "VCC") return "+5V (VCC)";
    if (pin === "anode") return "anode (+)";
    if (pin === "cathode") return "cathode (−)";
    return pin;
  };
  const BUS_PINS = new Set(["5V", "3.3V", "GND", "A4", "A5", "D11", "D12", "D13"]);
  const add = (pin: string, toPin: string, reason: string, viaResistor = false) => {
    // A board signal pin already wired to another part is never
    // suggested again (two outputs fighting on one pin). Power,
    // GND and shared buses (I2C/SPI) may be shared.
    const native = BOARD_LAYOUTS[board.type] ? nativeBoardPin(board.type, toPin) : toPin;
    if (!BUS_PINS.has(toPin) && boardWired.has(native)) return;
    push(pin, board, toPin, pinLabel(pin), reason, viaResistor);
  };
  const addOptions = (pin: string, pins: string[], count: number, reason: string, viaResistor = false) => {
    for (const p of pins.slice(0, count)) add(pin, p, reason, viaResistor);
  };

  let groundSuggested = false;
  for (const pin of pinDefs(comp.type)) {
    if (wired.has(pin)) continue;
    if (pin === "VCC" || pin === "+5V" || pin === "5V" || pin === "VIN" || pin === "VDD" || pin === "VS") {
      if (rated !== null && rated > 5.5) {
        const batt = project.components.find((c) => BATTERY_TYPES.has(c.type) && supplyVolts(c) >= rated - 0.5);
        if (batt) push(pin, batt, "+", pinLabel(pin), `${rated}V part: power it from the ${supplyVolts(batt)}V battery +, not the 5V rail.`);
        // No suitable supply on the bench: suggest nothing rather than
        // a wrong-voltage connection (Checks explains the fix).
      } else if (comp.type === "bme280_env") {
        add(pin, "3.3V", "BME280 chip is 3.3V only (1.71–3.6V) — power VCC from 3.3V, never the 5V rail.");
      } else if ((comp.props.variant ?? "").includes("3.3V")) {
        add(pin, "3.3V", "This is the 3.3V variant — power it from the 3.3V rail.");
      } else if (isStrip) {
        add(pin, "5V", "LED strip/ring power: +5V to the board 5V rail.");
        add(pin, "3.3V", "Also works dimmer on 3.3V for a few LEDs; 5V is the normal choice.");
      } else {
        add(pin, "5V", `Power pin: ${pin} takes the board 5V rail.`);
      }
    } else if (pin === "3V3" && (comp.type === "microwave_rcwl0516" || comp.type === "tcs34725_color" || comp.type === "fingerprint_sensor")) {
      // Regulator/touch-supply OUTPUT on these named modules: never
      // suggest feeding power into it.
    } else if (pin === "3V3") {
      add(pin, "3.3V", "3.3V-only part: power from the 3.3V rail, never 5V.");
    } else if (pin === "GND" || pin === "GND2") {
      // Duplicate GND holes: suggest one ground wire only. If either
      // hole is already wired the module is grounded; the second
      // hole stays optional and is not nagged in Quick connect.
      if (!groundSuggested && !wired.has("GND") && !wired.has("GND2")) {
        groundSuggested = true;
        add(pin, "GND", "Ground pin: every part needs a common GND with the board. Either GND hole works.");
      }
    } else if (pin === "WIPER") {
      addOptions(pin, analog, 2, "Pot WIPER to an analog pin; end A takes 5V and end B GND (a real pot has no VCC/GND silk).");
    } else if ((pin === "A" || pin === "B") && (comp.type === "potentiometer" || comp.type === "slide_potentiometer" || comp.type === "trimmer_potentiometer")) {
      if (pin === "A") add(pin, "5V", "Pot end A to 5V (divider supply).");
      else add(pin, "GND", "Pot end B to GND (divider ground).");
    } else if (pin === "VOUT" || pin === "Vo" || (pin === "S" && (comp.type === "water_level" || comp.type === "knock_sensor"))) {
      addOptions(pin, analog, 2, "Analog output to an analog pin (A0-A3) so analogRead() sees the real value.");
    } else if (pin === "+" && (comp.type === "water_level" || comp.type === "knock_sensor" || comp.type === "flame_smoke")) {
      add(pin, "5V", "Module + pin takes the board 5V rail.");
    } else if (pin === "SDO" && comp.type === "keypad") {
      add(pin, "D11", "TTP229 SDO serial data read on D11 (SCL/SDO is 2-wire serial, NOT I2C).");
    } else if (pin === "SCL" && comp.type === "keypad") {
      add(pin, "D12", "TTP229 SCL clock driven by D12 (not the I2C bus).");
    } else if (pin === "SIOD") {
      add(pin, "A4", "OV7670 SCCB data SIOD to board A4 (I2C-like control only; image data is D0-D7).");
    } else if (pin === "SIOC") {
      add(pin, "A5", "OV7670 SCCB clock SIOC to board A5.");
    } else if (pin === "SDI") {
      add(pin, "D11", "ILI9341 SDI is SPI data in (MOSI) — board D11, never I2C SDA.");
    } else if (pin === "LED" && comp.type === "tft_display") {
      add(pin, "3.3V", "TFT backlight LED pin to 3.3V through the module resistor path.");
    } else if ((/^[a-g]$/.test(pin) || pin === "dp") && comp.type === "seven_segment") {
      addOptions(pin, pwm, 2, "Segment drive through 220Ω from a digital/PWM pin.", true);
    } else if (pin === "COM" && comp.type === "seven_segment") {
      if ((comp.props.variant ?? "").includes("anode")) add(pin, "5V", "Common-anode COM takes 5V; segments sink to pins.");
      else add(pin, "GND", "Common-cathode COM grounds the digit; segments drive through 220Ω.");
    } else if (/^A(?:[1-9]|10)$/.test(pin) && comp.type === "led_bar_graph") {
      addOptions(pin, pwm, 2, "LED bar anode through 220Ω from a digital/PWM pin.", true);
    } else if (/^K(?:[1-9]|10)$/.test(pin) && comp.type === "led_bar_graph") {
      add(pin, "GND", "LED bar cathode returns to GND.");
    } else if (pin === "S-GND") {
      add(pin, "GND", "Sensor ground S-GND to board GND (LED-GND joins it at the supply).");
    } else if (pin === "M0" || pin === "M1") {
      add(pin, "GND", "E32 mode pin LOW = normal transparent UART mode.");
    } else if (pin === "AUX" || pin === "PPS" || pin === "TOUCH" || pin === "ALR") {
      add(pin, "D2", "Status output read on digital pin D2.");
    } else if (pin === "SDA" && comp.type === "rfid_rc522") {
      add(pin, "D10", "On this RFID module SDA is the SPI chip-select — board D10.");
    } else if (pin === "SDA" && comp.type === "tft_st7735") {
      add(pin, "D11", "On this TFT, SDA is SPI data (MOSI) — board D11.");
    } else if (pin === "SDA") {
      const sda = BOARD_LAYOUTS[board.type]?.i2c.sda ?? "A4";
      add(pin, sda, `I2C data: SDA goes to the board I2C SDA pin (${sda}).`);
    } else if (pin === "SCL") {
      const scl = BOARD_LAYOUTS[board.type]?.i2c.scl ?? "A5";
      add(pin, scl, `I2C clock: SCL goes to the board I2C SCL pin (${scl}).`);
    } else if (pin === "anode") {
      // LED anode is NEVER wired straight to a pin: clicking inserts a
      // real 220Ω resistor in series (pin → resistor → anode).
      addOptions(pin, pwm, 3, comp.type === "led"
        ? "Adds a 220Ω resistor in series between the PWM pin and the LED anode (+) so the LED cannot burn out; PWM lets code dim it."
        : "Anode (+) is the forward direction — drive it from a PWM/digital pin.",
        comp.type === "led");
    } else if (pin === "cathode") {
      add(pin, "GND", "Cathode (−, shorter leg) returns to GND.");
    } else if (comp.type === "resistor" && (pin === "A" || pin === "B")) {
      // Classic resistor destinations; the other leg completes the path.
      if (pin === "A") addOptions(pin, pwm, 2, "Resistor leg A to a digital/PWM pin; leg B completes the path to the part.");
      else add(pin, "GND", "Resistor leg B to GND (LED cathode side or pull-down); leg A goes to the pin/part.");
    } else if ((pin === "A" || pin === "B") && AB_SWITCH_TYPES.has(comp.type)) {
      if (pin === "A") addOptions(pin, digIn, 2, "Button/switch leg to a digital INPUT pin (use INPUT_PULLUP in code).");
      else add(pin, "GND", "Other switch leg to GND — pressing it pulls the input LOW.");
    } else if ((pin === "A" || pin === "B") && !TRANSISTOR_TYPES.has(comp.type) && comp.type !== "optocoupler_pc817" && comp.type !== "rgb_led") {
      if (pin === "A") add(pin, "5V", "Sensor/passive leg A to 5V (divider supply).");
      else addOptions(pin, analog, 2, "Leg B to an analog pin so code can read the divider voltage.");
    } else if (pin === "+") {
      if (BATTERY_TYPES.has(comp.type) || comp.type === "solar_panel") {
        addOptions(pin, analog, 1, "Measure the supply voltage on an analog pin (optional).");
      } else if (comp.type === "capacitor_electrolytic_100uf") {
        add(pin, "5V", "Electrolytic + leg to 5V (mind the polarity stripe).");
      } else if (comp.type === "buzzer" || comp.type === "speaker") {
        addOptions(pin, prefer(["D8", "D9", "D3"], fwWrite), 3, "Buzzer/speaker + to a digital pin; tone() makes the sound.");
      } else {
        const driver = project.components.find((c) =>
          (c.type === "motor_driver" || c.type === "motor_driver_l298n") &&
          !project.wires.some((w) =>
            (w.from.comp === c.id && w.from.pin === "OUT1") || (w.to.comp === c.id && w.to.pin === "OUT1")));
        if (driver) {
          push(pin, driver, "OUT1", pinLabel(pin),
            "Driver output OUT1 feeds the motor — the board only sends logic to IN1/IN2, the driver carries the motor current (the safe real-life wiring).");
        }
        // No direct board-pin suggestion: motors/pumps/fans run
        // through a driver module (L298N OUT1/OUT2), never straight
        // from a controller pin. quickConnectNote says so.
      }
    } else if (pin === "-") {
      const driver = project.components.find((c) =>
        (c.type === "motor_driver" || c.type === "motor_driver_l298n") &&
        project.wires.some((w) =>
          (w.from.comp === comp.id && w.from.pin === "+" && w.to.comp === c.id) ||
          (w.to.comp === comp.id && w.to.pin === "+" && w.from.comp === c.id)));
      if (driver) {
        push(pin, driver, "OUT2", pinLabel(pin),
          "Motor − returns to driver OUT2, completing the H-bridge path (swap OUT1/OUT2 to reverse direction).");
      }
      add(pin, "GND", "Return leg to common GND.");
    } else if (pin === "SIG" || pin === "DIN" || pin === "DIO") {
      addOptions(pin, pwm, 3, SERVO_TYPES.has(comp.type)
        ? "Servo signal (SIG) to a PWM pin — Servo.attach() that pin in code."
        : "Signal input to a PWM pin so code can control brightness/speed.");
    } else if (pin === "DATA" && (comp.type === "dht11" || comp.type === "ds18b20" || comp.type === "temp_humidity")) {
      addOptions(pin, digIn, 2, "Sensor DATA to a digital pin the sketch reads.");
    } else if (pin === "DATA" || pin === "DT") {
      addOptions(pin, digOut, 1, "Data line driven/read by a digital pin.");
    } else if (pin === "TRIG") {
      addOptions(pin, prefer(["D9", "D7", "D4"], fwWrite), 2, "TRIG is driven by a digital OUTPUT pin (10µs pulse).");
    } else if (pin === "ECHO") {
      addOptions(pin, prefer(["D10", "D8", "D2"], fwRead), 2, "ECHO is read with pulseIn() on a digital INPUT pin; 0 means UNKNOWN.");
    } else if (pin === "OUT" && comp.type === "timer_ne555") {
      // 555 OUT is a digital square wave — digital/PWM-appropriate
      // targets only, never an analog pin.
      addOptions(pin, digIn, 2, "555 OUT is digital: read it on a digital INPUT pin, or drive an LED through 220Ω.");
    } else if (pin === "AO" || pin === "OUT" || pin === "OUTPUT" || pin === "IO") {
      if (kind === "sensor" || kind === "module" || comp.type === "potentiometer"
        || comp.type === "slide_potentiometer" || comp.type === "trimmer_potentiometer") {
        addOptions(pin, analog, 2, "Sensor output to an analog pin (A0–A3) so analogRead() sees the real value.");
      }
    } else if (pin === "DO") {
      addOptions(pin, digIn, 2, "Digital output to a digital INPUT pin.");
    } else if (pin === "TX" || pin === "TXD") {
      add(pin, "D10", "Module TX talks to a board input pin (SoftwareSerial RX on D10 keeps USB Serial free).");
    } else if (pin === "RX" || pin === "RXD") {
      add(pin, "D11", "Module RX listens to a board output pin (SoftwareSerial TX on D11).");
    } else if (pin === "CLK" || pin === "SCK" || pin === "CLOCK") {
      add(pin, "D13", "SPI/clock line to board D13 (SCK).");
    } else if (pin === "MOSI" || pin === "SI") {
      add(pin, "D11", "SPI MOSI to board D11.");
    } else if (pin === "MISO" || pin === "SO") {
      add(pin, "D12", "SPI MISO to board D12.");
    } else if (pin === "CS" || pin === "CSN" || pin === "SS") {
      add(pin, "D10", "Chip-select to board D10.");
    } else if (pin === "CE") {
      add(pin, "D9", "Chip-enable to board D9.");
    } else if (pin === "RST" || pin === "RESET" || pin === "DC") {
      add(pin, "D9", "Reset/control line to a digital pin (D9).");
    } else if (pin === "INT" || pin === "IRQ" || pin === "BUSY" || pin === "STATE") {
      add(pin, "D2", "Status/interrupt output read on digital pin D2.");
    } else if (pin === "OE") {
      add(pin, "GND", "Output-enable is active LOW — GND turns the outputs on.");
    } else if (pin === "CH_PD") {
      add(pin, "3.3V", "CH_PD must be HIGH (3.3V) for the module to run.");
    } else if (pin === "LOAD" || pin === "LATCH") {
      add(pin, "D10", "Latch/load line pulsed by a digital pin (D10).");
    } else if (/^(IN[1-4]|AIN[12]|BIN[12])$/.test(pin)) {
      const idx = Number(pin.slice(-1)) - 1;
      add(pin, digOut[(idx + digOut.length) % digOut.length] ?? "D4", "Driver input controlled by a digital OUTPUT pin.");
    } else if (pin === "PWMA" || pin === "PWMB" || pin === "ENA" || pin === "ENB" || pin === "STEP") {
      addOptions(pin, pwm, 2, "Speed/step control needs a PWM pin.");
    } else if (pin === "DIR" || pin === "EN" || pin === "STBY" || pin === "DE" || pin === "RE" || pin === "DI" || pin === "RO") {
      addOptions(pin, digOut, 1, "Control line driven by a digital OUTPUT pin.");
    } else if ((pin === "R" || pin === "G" || pin === "B" || pin === "Y") && (comp.type === "rgb_led" || comp.type === "traffic_light_module")) {
      addOptions(pin, pwm, 3, "Adds a 220Ω resistor in series: PWM pin → resistor → colour channel, for mixing colours.", true);
    } else if (/^R[1-4]$/.test(pin) && (comp.type === "keypad_4x4" || comp.type === "membrane_keypad_4x3")) {
      add(pin, digOut[Number(pin.slice(1)) - 1] ?? "D4", "Keypad row scanned by a digital OUTPUT pin.");
    } else if (/^C[1-4]$/.test(pin) && (comp.type === "keypad_4x4" || comp.type === "membrane_keypad_4x3")) {
      add(pin, digIn[Number(pin.slice(1)) - 1] ?? "D2", "Keypad column read by a digital INPUT pin.");
    } else if (pin === "COM" && (comp.type === "toggle_switch" || comp.type === "microswitch")) {
      addOptions(pin, digIn, 1, "Switch common to a digital INPUT pin (INPUT_PULLUP).");
    } else if (pin === "NO" && (comp.type === "toggle_switch" || comp.type === "microswitch")) {
      add(pin, "GND", "Normally-open contact to GND — closing the switch pulls the input LOW.");
    } else if (pin === "B" && TRANSISTOR_TYPES.has(comp.type)) {
      addOptions(pin, pwm, 2, "Adds a resistor in series: digital pin → resistor → transistor base (never drive the base direct).", true);
    } else if (pin === "E" && TRANSISTOR_TYPES.has(comp.type)) {
      add(pin, "GND", "Transistor emitter to GND (low-side switch).");
    } else if (pin === "G" && MOSFET_TYPES.has(comp.type)) {
      addOptions(pin, pwm, 2, "MOSFET gate driven by a PWM pin (through ~220Ω).");
    } else if (pin === "S" && MOSFET_TYPES.has(comp.type)) {
      add(pin, "GND", "MOSFET source to GND (low-side switch).");
    } else if (pin === "VRx" && comp.type === "joystick") {
      add(pin, "A0", "Joystick VRx axis to analog A0.");
    } else if (pin === "VRy" && comp.type === "joystick") {
      add(pin, "A1", "Joystick VRy axis to analog A1.");
    } else if (pin === "SW") {
      add(pin, "D2", "Joystick/encoder switch to digital D2 (INPUT_PULLUP).");
    } else if (pin === "DT" && comp.type === "rotary_encoder") {
      add(pin, "D3", "Encoder DT to digital D3.");
    } else if (/^[1-8]$/.test(pin) && comp.type === "dip_switch") {
      add(pin, digIn[(Number(pin) - 1) % digIn.length] ?? "D2", "DIP switch leg read by a digital INPUT pin (paired leg 17-n to GND).");
    } else if (/^(?:9|1[0-6])$/.test(pin) && comp.type === "dip_switch") {
      add(pin, "GND", "DIP paired leg to GND — closing the switch pulls its input LOW.");
    } else if (pin === "IN" && comp.type === "regulator_ams1117_33") {
      add(pin, "5V", "AMS1117 input takes 5V and makes clean 3.3V on OUT.");
    } else if (/^S[0-3]$/.test(pin)) {
      add(pin, digOut[Number(pin.slice(1)) % digOut.length] ?? "D4", "Select line driven by a digital OUTPUT pin.");
    } else if (/^[1-4][AB]$/.test(pin) || pin === "IN1+" || pin === "IN1-" || pin === "SH/LD") {
      addOptions(pin, digOut, 1, "Logic input driven by a digital OUTPUT pin.");
    } else if (/^[1-4]Y$/.test(pin) || pin === "QH" || pin === "OUT1") {
      addOptions(pin, digIn, 1, "Logic output read by a digital INPUT pin.");
    } else if (/^[AB][12]$/.test(pin) && kind === "module") {
      addOptions(pin, digOut, 1, "Logic input driven by a digital OUTPUT pin.");
    } else if (comp.type === "rotary_switch" && pin === "COM") {
      add(pin, "GND", "Rotary switch common to GND; each position then pulls its input LOW.");
    } else if (comp.type === "rotary_switch" && /^[1-4]$/.test(pin)) {
      add(pin, digIn[Number(pin) - 1] ?? "D2", "Rotary position read by a digital INPUT pin (INPUT_PULLUP).");
    } else if (comp.type === "optocoupler_pc817" && pin === "A") {
      addOptions(pin, pwm, 2, "Adds a 220Ω resistor in series: digital pin → resistor → optocoupler LED anode (+).", true);
    } else if (comp.type === "optocoupler_pc817" && pin === "K") {
      add(pin, "GND", "Optocoupler LED cathode (−) to GND.");
    } else if (comp.type === "optocoupler_pc817" && pin === "C") {
      addOptions(pin, digIn, 1, "Phototransistor collector read by a digital INPUT pin (INPUT_PULLUP).");
    } else if (comp.type === "optocoupler_pc817" && pin === "E") {
      add(pin, "GND", "Phototransistor emitter to GND.");
    } else if ((comp.type === "buck_lm2596" || comp.type === "boost_mt3608" || comp.type === "tp4056_charger") && (pin === "IN+" || pin === "IN")) {
      add(pin, "5V", comp.type === "tp4056_charger"
        ? "Charger input from USB 5V."
        : "Converter input from the 5V rail (check the module's input range in real life).");
    } else if ((comp.type === "buck_lm2596" || comp.type === "boost_mt3608" || comp.type === "tp4056_charger") && (pin === "IN-" || pin === "OUT-" || pin === "BAT-")) {
      add(pin, "GND", "Common ground for the power module.");
    } else if ((comp.type === "buck_lm2596" || comp.type === "boost_mt3608" || comp.type === "tp4056_charger") && (pin === "OUT+" || pin === "BAT+")) {
      addOptions(pin, analog, 1, "Measure the output/battery voltage on an analog pin (use a divider if it can exceed 5V).");
    }
    else if (/^OUT[1-4]$/.test(pin) || /^[AB]O[12]$/.test(pin)) {
      const load = project.components.find((c) =>
        (c.type === "dc_motor" || c.type === "dc_gear_motor" || c.type === "fan" || c.type === "water_pump") &&
        !project.wires.some((w) =>
          (w.from.comp === c.id && w.from.pin === "+") || (w.to.comp === c.id && w.to.pin === "+")));
      if (load && /1$/.test(pin)) {
        push(pin, load, "+", pinLabel(pin),
          "Driver output feeds the motor + terminal — logic pins (IN1/IN2) only tell the driver what to do.");
      }
    }
    // stepper_nema17 coils (A+/A-/B+/B-) deliberately get NO board-pin
    // suggestion: coils must go through a stepper driver, never
    // straight to controller pins. quickConnectNote explains this.
    // Pins with no safe generic destination (relay COM/NO load side,
    // stepper coils, regulator outputs…) get no suggestion — wire
    // those by hand for the actual load.
  }
  return out.slice(0, 24);
}

/**
 * Honest explanation when a part (or some of its pins) has no safe
 * one-click suggestion — shown in the part card instead of silence.
 */
export function quickConnectNote(project: Project, compId: string): string | null {
  const comp = project.components.find((c) => c.id === compId);
  if (!comp) return null;
  if (comp.type === "breadboard" && (comp.props.variant ?? "").includes("perfboard")) {
    return "Perfboard pads are isolated — there are no power rails or connected rows. Wire each pad you use by hand; a pad with no wire connects to nothing.";
  }
  if (["dc_motor", "dc_gear_motor", "fan", "water_pump", "vibration_motor"].includes(comp.type)) {
    return "Motors, pumps and fans run through a driver module (L298N OUT1/OUT2) — never straight from a controller pin. Add the driver, wire its IN pins to the board, then + / − to OUT1 / OUT2.";
  }
  if (comp.type === "stepper_nema17") {
    return "Stepper coils must connect through a stepper driver module (e.g. A4988/TB6612) — never straight to controller pins. Common lead colours: A+ black · A− green · B+ red · B− blue (check your motor label; colours vary). Wire STEP/DIR from the board, then coil pairs to the driver outputs.";
  }
  if (comp.type === "stepper_motor") {
    return "28BYJ-48 lead colours: IN1 blue · IN2 pink · IN3 yellow · IN4 orange · VCC red common. IN1–IN4 go to digital OUTPUT pins through the ULN2003 driver model.";
  }
  if (comp.type === "pca9685_servo_driver") {
    return "PCA9685 I2C address 0x40 (chained second board 0x41). Wire VCC/GND/SDA/SCL, OE to GND to enable outputs, then each servo SIG to a CH0–CH15 channel; servo VCC/GND still need a proper 5V supply and common GND.";
  }
  if (comp.type === "relay" || comp.type === "relay_2channel" || comp.type === "relay_4channel") {
    return "Relay COM/NO/NC are the load side: wire COM to the load supply and NO (on when triggered) or NC (on while idle) to your lamp/motor by hand — the right choice depends on the load, so Quick connect does not guess it.";
  }
  const rated = ratedVolts(comp);
  if (rated !== null && rated > 5.5) {
    const batt = project.components.find((c) => BATTERY_TYPES.has(c.type) && supplyVolts(c) >= rated - 0.5);
    if (!batt) {
      return `This is the ${rated}V variant: power it from a ${rated}V supply through a driver/relay, not the board 5V rail — so Quick connect does not suggest a wrong-voltage power wire.`;
    }
  }
  return null;
}

/** Strip comments and string/char literals before scanning code for
 *  pin references — a digitalWrite() mentioned in a comment or printed
 *  in a Serial string is not a wiring requirement. */
function stripCodeForPinScan(code: string): string {
  let out = "";
  let i = 0;
  while (i < code.length) {
    const two = code.slice(i, i + 2);
    if (two === "//") {
      while (i < code.length && code[i] !== "\n") { out += " "; i++; }
    } else if (two === "/*") {
      out += "  "; i += 2;
      while (i < code.length && code.slice(i, i + 2) !== "*/") {
        out += code[i] === "\n" ? "\n" : " "; i++;
      }
      if (i < code.length) { out += "  "; i += 2; }
    } else if (code[i] === '"' || code[i] === "'") {
      const quote = code[i];
      out += " "; i++;
      while (i < code.length && code[i] !== quote) {
        if (code[i] === "\\") { out += "  "; i += 2; continue; }
        out += code[i] === "\n" ? "\n" : " "; i++;
      }
      if (i < code.length) { out += " "; i++; }
    } else {
      out += code[i]; i++;
    }
  }
  return out;
}

/** Pin constants declared in the sketch: const int LED = 9 / = A0 / =
 *  D9 / = GPIO9 / = LED_BUILTIN, and #define equivalents. */
function pinConsts(code: string): Map<string, number> {
  const consts = new Map<string, number>();
  const valueOf = (val: string): number =>
    val === "LED_BUILTIN" ? 13
    : val.startsWith("A") ? 14 + Number(val[1])
    : val.startsWith("GPIO") ? Number(val.slice(4))
    : val.startsWith("D") ? Number(val.slice(1))
    : Number(val);
  for (const m of code.matchAll(/(?:const\s+)?(?:int|byte|long|uint8_t)\s+(\w+)\s*=\s*(LED_BUILTIN|A[0-7]|D\d{1,2}|GPIO\d{1,2}|\d+)\s*;/g)) {
    if (m[1] && m[2]) consts.set(m[1], valueOf(m[2]));
  }
  for (const m of code.matchAll(/#\s*define\s+(\w+)\s+(LED_BUILTIN|A[0-7]|D\d{1,2}|GPIO\d{1,2}|\d+)\b/g)) {
    if (m[1] && m[2] && !consts.has(m[1])) consts.set(m[1], valueOf(m[2]));
  }
  return consts;
}

/** Resolve one pin argument (9, A0, D9, GPIO9, LED_BUILTIN, a declared
 *  constant) to a board pin name. analogRead(0) means A0 on Arduino,
 *  not D0 — the classic false-alarm this fixes. */
function resolvePinArg(arg: string, consts: Map<string, number>, analog: boolean): string | null {
  const pinName = (n: number) =>
    analog && n >= 0 && n < 14 ? `A${n}` : n >= 14 && n <= 19 ? `A${n - 14}` : `D${n}`;
  if (/^\d+$/.test(arg)) return pinName(Number(arg));
  if (/^A[0-7]$/.test(arg)) return arg;
  if (/^D\d{1,2}$/.test(arg)) return arg;
  if (/^GPIO\d{1,2}$/.test(arg)) return pinName(Number(arg.slice(4)));
  if (arg === "LED_BUILTIN") return "D13";
  if (consts.has(arg)) return pinName(consts.get(arg) ?? 0);
  return null;
}

/** Board pins the sketch reads (digitalRead/analogRead/pulseIn). */
export function readPins(code: string): Set<string> {
  return firmwarePinsFor(code, ["digitalRead", "analogRead", "pulseIn"]);
}
/** Board pins the sketch drives (digitalWrite/analogWrite/tone/servo attach). */
export function writePins(code: string): Set<string> {
  const pins = firmwarePinsFor(code, ["digitalWrite", "analogWrite", "tone", "noTone"]);
  const clean = stripCodeForPinScan(code);
  const consts = pinConsts(clean);
  for (const m of clean.matchAll(/\.attach\s*\(\s*([A-Za-z_]\w*|A[0-7]|D\d{1,2}|GPIO\d{1,2}|\d+)\s*\)/g)) {
    const pin = resolvePinArg(m[1] ?? "", consts, false);
    if (pin) pins.add(pin);
  }
  // pinMode(pin, OUTPUT) drives the pin LOW from setup even with no
  // write yet (lane13 B1: D9-D10 wired + pinMode only was CLEAN).
  for (const m of clean.matchAll(/\bpinMode\s*\(\s*([A-Za-z_]\w*|A[0-7]|D\d{1,2}|GPIO\d{1,2}|\d+)\s*,\s*OUTPUT\s*\)/g)) {
    const pin = resolvePinArg(m[1] ?? "", consts, false);
    if (pin) pins.add(pin);
  }
  // Array-index writes: int pins[]={9,10}; digitalWrite(pins[i],…)
  // drives every element.
  const arrays = new Map<string, number[]>();
  for (const m of clean.matchAll(/(?:const\s+)?(?:int|byte|uint8_t)\s+(\w+)\s*\[\s*\]\s*=\s*\{([^}]*)\}/g)) {
    if (m[1] && m[2]) arrays.set(m[1], m[2].split(",").map((x) => Number(x.trim())).filter(Number.isFinite));
  }
  for (const m of clean.matchAll(/\b(?:digitalWrite|analogWrite|pinMode|tone)\s*\(\s*(\w+)\s*\[[^\]]*\]/g)) {
    for (const n of arrays.get(m[1] ?? "") ?? []) {
      const pin = resolvePinArg(String(n), consts, false);
      if (pin) pins.add(pin);
    }
  }
  // Simple for-loop output ranges: for (i=11;i<=13;i++) pinMode(i,OUTPUT)
  for (const m of clean.matchAll(/\bfor\s*\(\s*(?:int\s+)?(\w+)\s*=\s*(\d+)\s*;\s*\1\s*(<=|<)\s*(\d+)\s*;[^)]*\)\s*(\{[^}]*\}|[^;]*;)/g)) {
    const body = m[5] ?? "";
    const varName = m[1] ?? "";
    if (!new RegExp(`\\b(?:pinMode|digitalWrite|analogWrite)\\s*\\(\\s*${varName}\\b`).test(body)) continue;
    const lo = Number(m[2]), hi = m[3] === "<=" ? Number(m[4]) : Number(m[4]) - 1;
    if (hi - lo > 40) continue;
    for (let n = lo; n <= hi; n++) {
      const pin = resolvePinArg(String(n), consts, false);
      if (pin) pins.add(pin);
    }
  }
  return pins;
}
function firmwarePinsFor(code: string, fns: string[]): Set<string> {
  const clean = stripCodeForPinScan(code);
  const consts = pinConsts(clean);
  const pins = new Set<string>();
  const re = new RegExp(`\\b(${fns.join("|")})\\s*\\(\\s*([A-Za-z_]\\w*|A[0-7]|D\\d{1,2}|GPIO\\d{1,2}|\\d+)`, "g");
  for (const m of clean.matchAll(re)) {
    const pin = resolvePinArg(m[2] ?? "", consts, m[1] === "analogRead");
    if (pin) pins.add(pin);
  }
  return pins;
}

/** One catalogue entry per palette part: the classic mistake + fix.
 *  Exactly one entry for each of the 206 component types. */
export interface MistakeEntry {
  type: CompType;
  part: string;
  mistake: string;
  fix: string;
}
export function mistakeCatalogue(): MistakeEntry[] {
  return (Object.keys(COMP_META) as CompType[]).map((type) => {
    const meta = COMP_META[type];
    const pins = pinDefs(type);
    const wiring = pins
      .filter((pin) => !pin.match(/^\d+[a-j]$/) && !pin.match(/^[+-]\d+$/))
      .slice(0, 6)
      .map((pin) => `${pin} → ${expectedConnection(pin)}`)
      .join(" · ");
    const mistake =
      type === "led" ? "LED reversed or wired without a 220Ω resistor — it stays dark or burns out."
      : ULTRASONIC_TYPES.has(type) ? "TRIG/ECHO swapped or VCC/GND missing — pulseIn returns 0 = UNKNOWN, never a fake distance."
      : SERVO_TYPES.has(type) ? "Servo SIG wired but VCC/GND missing — the horn never moves."
      : meta.kind === "sensor" || meta.kind === "module"
        ? `${meta.name} signal wired but VCC/GND missing or swapped — Serial must show UNKNOWN/0, not the slider value.`
      : meta.kind === "actuator" || meta.kind === "display"
        ? `${meta.name} driven from code but power/GND missing — it stays OFF even though code says ON.`
      : meta.kind === "board" ? "Code uses a pin with no wire on it, or 5V is shorted to GND — outputs do nothing / board is at risk."
      : `${meta.name} left unwired or wired to the wrong rail — it does nothing in the circuit.`;
    return { type, part: meta.name, mistake, fix: wiring || "Wire it pin to pin as labelled." };
  });
}

/** Arduino pin names referenced by the sketch. */
/** BCM GPIO pins named by Pi Python (gpiozero constructors + kwargs).
 *  Returns native pin names ("GPIO17") so Checks can flag a Python
 *  program driving a GPIO with no wire — wrong-pin moves included. */
export function piGpioPins(code: string): Set<string> {
  const pins = new Set<string>();
  const noComments = code.split("\n").map((l) => l.replace(/(^|\s)#.*$/, "")).join("\n");
  for (const m of noComments.matchAll(/\b(?:LED|PWMLED|RGBLED|Buzzer|Button|MotionSensor|AngularServo|Servo|DigitalInputDevice|DigitalOutputDevice)\s*\(\s*(\d{1,2})\b/g)) {
    pins.add(`GPIO${m[1]}`);
  }
  for (const m of noComments.matchAll(/\b(?:echo|trigger|pin|gpio)\s*=\s*(\d{1,2})\b/g)) {
    pins.add(`GPIO${m[1]}`);
  }
  for (const m of noComments.matchAll(/\bDistanceSensor\s*\(\s*(\d{1,2})\s*,\s*(\d{1,2})\b/g)) {
    pins.add(`GPIO${m[1]}`);
    pins.add(`GPIO${m[2]}`);
  }
  // Pi I2C helpers (OLED/BMP280/BME280/Camera in kriyaavid_sim)
  // really use SDA=GPIO2, SCL=GPIO3 — report those native pins,
  // never the Arduino A4/A5 alias (2026-12-24 shared fix).
  if (/\b(?:OLED|BMP280|BME280|Camera)\s*\(/.test(noComments)) {
    pins.add("GPIO2");
    pins.add("GPIO3");
  }
  return pins;
}

export function firmwarePins(code: string): Set<string> {
  // Pi Python is not an Arduino sketch: report native BCM GPIO
  // pins (I2C OLED = GPIO2/GPIO3), never A4/A5.
  if (/from\s+gpiozero|import\s+gpiozero|kriyaavid_sim|\bOLED\s*\(/.test(code)) {
    return piGpioPins(code);
  }
  const clean = stripCodeForPinScan(code);
  const consts = pinConsts(clean);
  const pins = new Set<string>();
  const arrayVals = new Map<string, number[]>();
  for (const m of clean.matchAll(/(?:const\s+)?(?:int|byte)\s+(\w+)\s*\[\s*\]\s*=\s*\{([^}]*)\}/g)) {
    if (m[1] && m[2]) {
      arrayVals.set(m[1], m[2].split(",").map((x) => {
        const t = x.trim();
        return /^A[0-7]$/.test(t) ? 14 + Number(t[1]) : Number(t);
      }).filter((n) => !Number.isNaN(n)));
    }
  }
  for (const m of clean.matchAll(/\b(pinMode|digitalWrite|digitalRead|analogWrite|analogRead|pulseIn|tone|noTone)\s*\(\s*([A-Za-z_]\w*(?:\s*\[[^\]]*\])?|A[0-7]|D\d{1,2}|GPIO\d{1,2}|\d+)/g)) {
    const fn = m[1] ?? "";
    const arg = (m[2] ?? "").replace(/\s+/g, "");
    const arr = /^(\w+)\[/.exec(arg);
    if (arr && arrayVals.has(arr[1] ?? "")) {
      for (const n of arrayVals.get(arr[1] ?? "") ?? []) {
        const pin = resolvePinArg(String(n), consts, fn === "analogRead");
        if (pin) pins.add(pin);
      }
      continue;
    }
    const pin = resolvePinArg(arg, consts, fn === "analogRead");
    if (pin) pins.add(pin);
  }
  for (const m of clean.matchAll(/\.attach\s*\(\s*([A-Za-z_]\w*|A[0-7]|D\d{1,2}|GPIO\d{1,2}|\d+)\s*\)/g)) {
    const pin = resolvePinArg(m[1] ?? "", consts, false);
    if (pin) pins.add(pin);
  }
  if (/\b(?:display|oled|u8g2|lcd)\s*\./.test(clean)) {
    pins.add("A4");
    pins.add("A5");
  }
  return pins;
}

// ---------------------------------------------------------------------------
// Project builders (examples + generator share these)
// ---------------------------------------------------------------------------

export class Builder {
  components: Comp[] = [];
  wires: Wire[] = [];
  private n = 0;

  add(type: CompType, x: number, z: number, props: Comp["props"] = {}): Comp {
    this.n += 1;
    const c: Comp = { id: `${type}-${this.n}`, type, x, z, props };
    this.components.push(c);
    return c;
  }

  wire(from: Comp, fromPin: string, to: Comp, toPin: string, color: string): void {
    this.n += 1;
    this.wires.push({
      id: `wire-${this.n}`,
      from: { comp: from.id, pin: canonicalPinId(from.type, fromPin) },
      to: { comp: to.id, pin: canonicalPinId(to.type, toPin) },
      color,
    });
  }

  /** LED + 220Ω resistor driven from a digital pin, cathode to breadboard − rail. */
  ledCircuit(
    arduino: Comp,
    breadboard: Comp,
    pin: string,
    ledX: number,
    ledZ: number,
    color: string,
    railIndex: number,
    label?: string,
  ): Comp {
    const led = this.add("led", ledX, ledZ, { color, label });
    const res = this.add("resistor", ledX - 1.35, ledZ, { resistance: 220 });
    // Wire-colour truth: red = power, black = ground ONLY. Signal
    // wires cycle blue/green/yellow/orange/purple, never red/black.
    const SIGNAL_COLORS = ["#2d7bff", "#2ec46b", "#ffd60a", "#f4a261", "#9b5de5"];
    this.wire(arduino, pin, res, "A", SIGNAL_COLORS[railIndex % SIGNAL_COLORS.length] ?? "#2d7bff");
    this.wire(res, "B", led, "anode", "#f4a261");
    this.wire(led, "cathode", breadboard, `-${railIndex}`, "#111111");
    return led;
  }

  base(): { arduino: Comp; breadboard: Comp } {
    const arduino = this.add("arduino_uno", -2.75, -1.15, { label: "Controller Board" });
    const breadboard = this.add("breadboard", -0.65, 1.75, { label: "Breadboard" });
    this.wire(arduino, "GND", breadboard, "-1", "#111111");
    this.wire(arduino, "5V", breadboard, "+1", "#e63946");
    return { arduino, breadboard };
  }

  finish(name: string, code: string, explanation: string[]): Project {
    return { name, components: this.components, wires: this.wires, code, explanation };
  }
}

const TRAFFIC_CODE = `// Traffic Light + Pedestrian Button — KRIYAAVID Circuit Lab
const int RED = 8;
const int AMBER = 9;
const int GREEN = 10;
const int BUTTON = 2;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(AMBER, OUTPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
  Serial.println("Traffic light ready");
}

void loop() {
  // GREEN phase — watch for a pedestrian press
  digitalWrite(GREEN, HIGH);
  digitalWrite(AMBER, LOW);
  digitalWrite(RED, LOW);
  Serial.println("GREEN - traffic go");
  bool pedestrian = false;
  for (int i = 0; i < 40; i++) {
    if (digitalRead(BUTTON) == LOW && !pedestrian) {
      pedestrian = true;
      Serial.println("Pedestrian button pressed - crossing after amber");
    }
    delay(100);
  }
  if (pedestrian) {
    Serial.println("Pedestrian waiting - stopping traffic early");
  }
  // AMBER phase
  digitalWrite(GREEN, LOW);
  digitalWrite(AMBER, HIGH);
  Serial.println("AMBER - slow down");
  delay(1000);
  // RED phase — longer when a pedestrian is crossing
  digitalWrite(AMBER, LOW);
  digitalWrite(RED, HIGH);
  Serial.println("RED - stop");
  if (pedestrian) {
    Serial.println("Pedestrian crossing now");
    delay(5000);
  } else {
    delay(3000);
  }
}
`;

export function trafficLightProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  b.ledCircuit(arduino, breadboard, "D8", 4.15, -1.95, "red", 4, "Red LED");
  b.ledCircuit(arduino, breadboard, "D9", 4.15, -0.7, "amber", 6, "Amber LED");
  b.ledCircuit(arduino, breadboard, "D10", 4.15, 0.55, "green", 8, "Green LED");
  const button = b.add("pushbutton", 4.15, 1.95, { label: "Pedestrian Button" });
  b.wire(arduino, "D2", button, "A", "#2d7bff");
  b.wire(button, "B", breadboard, "-11", "#111111");
  return b.finish("Traffic Light + Pedestrian Button", TRAFFIC_CODE, [
    "Red LED: D8 → 220Ω resistor → anode; cathode → breadboard − rail → GND.",
    "Amber LED on D9 and Green LED on D10, each with its own 220Ω resistor.",
    "Pedestrian button connects D2 to GND when pressed; INPUT_PULLUP keeps D2 HIGH at rest.",
    "Press Play, then press the pedestrian button on the bench — the green phase ends early and red stays on longer for crossing.",
  ]);
}

export function blinkButtonProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  b.ledCircuit(arduino, breadboard, "D9", 4.15, -1.15, "blue", 5, "Blue LED");
  const button = b.add("pushbutton", 4.15, 0.95, { label: "Button" });
  b.wire(arduino, "D2", button, "A", "#2d7bff");
  b.wire(button, "B", breadboard, "-8", "#111111");
  const code = `// Button LED — KRIYAAVID Circuit Lab
const int LED_PIN = 9;
const int BUTTON = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
  Serial.println("LED blinking - hold the button under the bench to keep it ON");
}

bool wasPressed = false;
void loop() {
  bool pressed = digitalRead(BUTTON) == LOW;
  if (pressed) {
    digitalWrite(LED_PIN, HIGH);
    if (!wasPressed) { Serial.println("Button held - LED ON steady"); }
    delay(120);
  } else {
    if (wasPressed) { Serial.println("Button released - blinking again"); }
    digitalWrite(LED_PIN, HIGH);
    delay(500);
    digitalWrite(LED_PIN, LOW);
    delay(500);
  }
  wasPressed = pressed;
}
`;
  return b.finish("Button LED", code, [
    "Blue LED: D9 → 220Ω resistor → anode; cathode → − rail → GND.",
    "Button pulls D2 to GND when pressed (INPUT_PULLUP).",
    "At rest the LED blinks every 500 ms; hold the button and it stays on.",
  ]);
}

export function pwmDimmerProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  b.ledCircuit(arduino, breadboard, "D9", 4.15, -1.25, "white", 5, "White LED");
  const pot = b.add("potentiometer", 4.05, 1.05, { label: "Dimmer Knob", value: 560 });
  b.wire(breadboard, "+9", pot, "VCC", "#e63946");
  b.wire(pot, "OUT", arduino, "A0", "#ffd60a");
  b.wire(pot, "GND", breadboard, "-10", "#111111");
  const code = `// PWM Dimmer — KRIYAAVID Circuit Lab
const int LED_PIN = 9;
const int POT = A0;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Turn the potentiometer to dim the LED");
}

int lastBrightness = -1;
void loop() {
  int reading = analogRead(POT);
  int brightness = map(reading, 0, 1023, 0, 255);
  analogWrite(LED_PIN, brightness);
  if (brightness != lastBrightness) {
    lastBrightness = brightness;
    Serial.print("Pot: ");
    Serial.print(reading);
    Serial.print("  PWM: ");
    Serial.println(brightness);
  }
  delay(150);
}
`;
  return b.finish("PWM Dimmer", code, [
    "Potentiometer: VCC → + rail (5V), GND → − rail, centre OUT → A0.",
    "White LED on D9 (a PWM pin ~) through a 220Ω resistor.",
    "Drag the knob slider under the bench — analogRead gives 0–1023, map() scales it to PWM 0–255.",
  ]);
}

export function ultrasonicOledProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  const ultra = b.add("ultrasonic_hcsr04", 3.95, -1.85, { label: "HC-SR04", distance: 90 });
  b.wire(breadboard, "+11", ultra, "VCC", "#e63946");
  b.wire(arduino, "D7", ultra, "TRIG", "#ffd60a");
  b.wire(ultra, "ECHO", arduino, "D6", "#2ec46b");
  b.wire(ultra, "GND", breadboard, "-12", "#111111");
  const oled = b.add("oled_ssd1306", 4.0, -0.1, { label: "OLED Display" });
  b.wire(breadboard, "+13", oled, "VCC", "#e63946");
  b.wire(oled, "GND", breadboard, "-14", "#111111");
  b.wire(arduino, "A5", oled, "SCL", "#9b5de5");
  b.wire(arduino, "A4", oled, "SDA", "#2d7bff");
  b.ledCircuit(arduino, breadboard, "D9", 4.15, 1.75, "red", 7, "Alert LED");
  const code = `// Ultrasonic + OLED — KRIYAAVID Circuit Lab
// OLED on I2C: SDA = A4, SCL = A5 (SSD1306)
const int TRIG = 7;
const int ECHO = 6;
const int ALERT = 9;
${OLED_DECLS}
int lastDistance = -9999;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(ALERT, OUTPUT);
  Serial.begin(9600);
  ${OLED_SETUP}
  display.println("KRIYAAVID");
  display.println("Distance meter");
  display.display();
  Serial.println("Clear now - slide distance below 20 cm");
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long duration = pulseIn(ECHO, HIGH, 30000);
  display.clearDisplay(); display.setCursor(0, 0);
  if (duration == 0) {
    digitalWrite(ALERT, HIGH);
    display.println("UNKNOWN");
    display.println("Check HC-SR04 wiring");
    if (lastDistance != -1) { lastDistance = -1; Serial.println("Distance UNKNOWN - no echo (check TRIG/ECHO/VCC/GND)"); }
  } else {
    int distance = duration * 0.034 / 2;
    display.print("Distance: ");
    display.print(distance);
    display.println(" cm");
    if (distance < 20) {
      digitalWrite(ALERT, HIGH);
      display.println("TOO CLOSE!");
    } else {
      digitalWrite(ALERT, LOW);
      display.println("All clear");
    }
    if (distance != lastDistance) {
      lastDistance = distance;
      Serial.print("Distance: ");
      Serial.print(distance);
      Serial.println(distance < 20 ? " cm TOO CLOSE" : " cm all clear");
    }
  }
  display.display();
  delay(350);
}
`;
  return b.finish("Ultrasonic + OLED", code, [
    "HC-SR04: VCC → + rail, GND → − rail, TRIG → D7, ECHO → D6.",
    "OLED (I2C): SDA → A4, SCL → A5, powered from the rails.",
    "Move the distance slider under the bench — under 20 cm the red alert LED lights and the OLED warns.",
  ]);
}

export function ledChaserProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  const colors = ["red", "amber", "green", "blue", "white"];
  colors.forEach((color, i) => {
    b.ledCircuit(arduino, breadboard, `D${4 + i}`, 4.15, -2.25 + i * 1.12, color, 3 + i * 2, `${cap(color)} LED`);
  });
  const code = `// LED Chaser — KRIYAAVID Circuit Lab
int leds[] = {4, 5, 6, 7, 8};

void setup() {
  for (int i = 0; i < 5; i++) {
    pinMode(leds[i], OUTPUT);
  }
  Serial.begin(9600);
  Serial.println("LED chaser running");
}

void loop() {
  for (int i = 0; i < 5; i++) {
    digitalWrite(leds[i], HIGH);
    delay(140);
    digitalWrite(leds[i], LOW);
  }
  for (int i = 3; i > 0; i--) {
    digitalWrite(leds[i], HIGH);
    delay(140);
    digitalWrite(leds[i], LOW);
  }
}
`;
  return b.finish("LED Chaser", code, [
    "Five LEDs on D4–D8, each in series with its own 220Ω resistor.",
    "All cathodes share the breadboard − rail back to GND.",
    "The sketch sweeps the light forward, then back — a Knight-Rider style chase.",
  ]);
}


export function blinkProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  b.ledCircuit(arduino, breadboard, "D9", 4.15, -0.95, "red", 5, "Red LED");
  const code = `// Blink — KRIYAAVID Circuit Lab
const int LED_PIN = 9;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Blink ready - watch the red LED");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED ON");
  delay(500);
  digitalWrite(LED_PIN, LOW);
  Serial.println("LED OFF");
  delay(500);
}
`;
  return b.finish("Blink", code, [
    "Red LED: D9 → 220Ω resistor → anode (long leg); cathode → breadboard − rail → GND.",
    "Press ▶ Run — the LED wired to D9 blinks every 500 ms and the Serial Monitor prints LED ON / LED OFF.",
    "Try it: change delay(500) to delay(150), then Run again.",
  ]);
}

export function servoSweepProject(): Project {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  const servo = b.add("servo", 4.0, -1.25, { label: "Servo", angle: 90 });
  b.wire(arduino, "D9", servo, "SIG", "#ffd60a");
  b.wire(breadboard, "+8", servo, "VCC", "#e63946");
  b.wire(servo, "GND", breadboard, "-9", "#111111");
  const buzzer = b.add("buzzer", 4.15, 1.15, { label: "Buzzer" });
  b.wire(arduino, "D8", buzzer, "+", "#2ec46b");
  b.wire(buzzer, "-", breadboard, "-11", "#111111");
  const code = `// Servo Sweep + Buzzer — KRIYAAVID Circuit Lab
#include <Servo.h>
Servo arm;

void setup() {
  arm.attach(9);
  pinMode(8, OUTPUT);
  Serial.begin(9600);
  Serial.println("Servo sweeping 0 to 180 degrees");
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 15) {
    arm.write(angle);
    if (angle == 0 || angle == 90 || angle == 180) { Serial.print("Angle: "); Serial.println(angle); }
    delay(220);
  }
  tone(8, 880);
  delay(250);
  noTone(8);
  for (int angle = 180; angle >= 0; angle -= 15) {
    arm.write(angle);
    if (angle == 0 || angle == 90 || angle == 180) { Serial.print("Angle: "); Serial.println(angle); }
    delay(220);
  }
  tone(8, 660);
  delay(250);
  noTone(8);
}
`;
  return b.finish("Servo Sweep", code, [
    "Servo: SIG → D9, VCC → + rail (5V), GND → − rail. The arm sweeps 0°→180°→0°.",
    "Buzzer: + → D8, − → − rail. tone(8, 880) beeps at each end of the sweep.",
    "Real servo note: a loaded servo wants its own 5V supply — teacher checks before powering real hardware.",
  ]);
}

export const EXAMPLES: Array<{ name: string; build: () => Project }> = [
  { name: "Blink", build: blinkProject },
  { name: "Button LED", build: blinkButtonProject },
  { name: "PWM Dimmer", build: pwmDimmerProject },
  { name: "Traffic Light", build: trafficLightProject },
  { name: "Ultrasonic + Display", build: ultrasonicOledProject },
  { name: "Servo Sweep", build: servoSweepProject },
  { name: "LED Chaser", build: ledChaserProject },
];

// ---------------------------------------------------------------------------
// BOM
// ---------------------------------------------------------------------------

export interface BomRow {
  item: string;
  spec: string;
  qty: number;
}

export function billOfMaterials(project: Project): BomRow[] {
  const counts = new Map<string, BomRow>();
  for (const c of project.components) {
    if (!COMP_META[c.type]) continue;
    // Variant is part of the truth: a DHT22-variant tile must never
    // list (or merge) as a DHT11 on the buy list (Arena P0).
    const ohms = c.props.resistance ?? 220;
    const ohmsText = ohms >= 1000
      ? `${Number((ohms / 1000).toFixed(2))}kΩ`
      : `${ohms}Ω`;
    const spec =
      c.type === "led"
        ? `${c.props.color ?? "red"} 5mm`
        : c.type === "resistor"
          ? `${ohmsText} ±5%`
          : c.type === "dht11" && (c.props.variant ?? "").startsWith("DHT22")
            // The base spec describes the DHT11 (blue, 0–50°C); a
            // DHT22 row must not carry it onto the buy list.
            ? "DHT22 (AM2302) white vented block · −40–80°C · DATA pin · starts 25°C · 50% RH"
            : c.props.variant
              ? `${c.props.variant} · ${COMP_META[c.type].spec}`
              : COMP_META[c.type].spec;
    const item =
      c.type === "dht11" && (c.props.variant ?? "").startsWith("DHT22")
        ? "DHT22 Temp + Humidity"
        : c.type === "breadboard" && (c.props.variant ?? "").includes("perfboard")
          // Perfboard is a different buy item from a breadboard
          // (Arena BOM-02): never list/merge it as "Breadboard".
          ? "Perfboard"
          : COMP_META[c.type].name;
    const key = `${item}|${spec}`;
    const row = counts.get(key) ?? { item, spec, qty: 0 };
    row.qty += 1;
    counts.set(key, row);
  }
  const rows = [...counts.values()].sort((a, b) => a.item.localeCompare(b.item));
  if (project.wires.length) {
    rows.push({ item: "Jumper wire", spec: "Male–male, assorted colours", qty: project.wires.length });
  }
  return rows;
}

export function bomCsv(project: Project): string {
  // RFC-4180 quoting (specs contain inch marks, e.g. OLED 1.3") plus a
  // spreadsheet formula-injection guard for text from imported props.
  const cell = (v: string) => {
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = ["Item,Specification,Quantity"];
  for (const r of billOfMaterials(project)) {
    lines.push(`${cell(r.item)},${cell(r.spec)},${r.qty}`);
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// No-microcontroller / no-computer circuits (boss 2026-12-23: add 250
// projects without microcontrollers or computers). A battery/solar
// circuit with no controller board runs by physics, not code: Run
// powers it, switches/buttons/sliders change the output live, and the
// solvers above (LED/buzzer/actuator/RGB + transistor/relay/sensor
// logic in buildGraph) decide what is ON. Serial lines here are the
// lab naming the observed output — never a fake sketch.
// ---------------------------------------------------------------------------

/** True for a battery/solar circuit with no controller board. */
export function isNoCodeProject(project: Project): boolean {
  return project.components.length > 0
    && !project.components.some((c) => BOARD_TYPES.has(c.type))
    && project.components.some((c) => BATTERY_TYPES.has(c.type) || c.type === "solar_panel");
}

export interface NoCodeOutput { id: string; label: string; on: boolean; level: number }

/** Every visible/audible output of a no-code circuit right now.
 *  nowMs drives the NE555 blink phase (default 0 = HIGH half cycle,
 *  so QA/state lines are deterministic). */
export function noCodeOutputs(project: Project, pressed: ReadonlySet<string>, nowMs = 0): NoCodeOutput[] {
  const out: NoCodeOutput[] = [];
  for (const [id, st] of solveLeds(project, {}, pressed, nowMs)) {
    const c = project.components.find((x) => x.id === id);
    if (c) out.push({ id, label: compLabel(c), on: st.brightness > 0.04, level: st.brightness });
  }
  for (const [id, st] of solveBuzzers(project, {}, pressed, new Map(), nowMs)) {
    const c = project.components.find((x) => x.id === id);
    if (c) out.push({ id, label: compLabel(c), on: st.on, level: st.on ? 1 : 0 });
  }
  for (const [id, st] of solveActuators(project, {}, pressed, nowMs)) {
    const c = project.components.find((x) => x.id === id);
    if (c && c.type !== "relay") out.push({ id, label: compLabel(c), on: st.on, level: st.level });
  }
  for (const [id, st] of solveRgb(project, {}, pressed, nowMs)) {
    const c = project.components.find((x) => x.id === id);
    if (c) {
      const level = Math.max(st.r, st.g, st.b) / 255;
      out.push({ id, label: compLabel(c), on: level > 0.04, level });
    }
  }
  return out;
}

/** One honest Serial line naming every output state. */
export function noCodeStateLine(project: Project, pressed: ReadonlySet<string>): string {
  const outs = noCodeOutputs(project, pressed);
  if (!outs.length) return "Power ON — no output part is wired yet (add an LED, buzzer or motor).";
  return outs.map((o) => `${o.label}: ${o.on ? `ON${o.level < 0.98 ? ` ${Math.round(o.level * 100)}%` : ""}` : "OFF"}`).join(" · ");
}
