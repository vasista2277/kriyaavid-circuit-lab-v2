// Catalogue71 lesson metadata — ported 2026-12-19 from the user's own
// ~/workspace/kriyaavid/catalogue71/catalogue71.json (71 projects, Std 3-12).
// 2026-12-23 output-truth pass: parts regenerated from the ACTUAL bench
// build of each lesson (catalogue = bench), status made honest
// (ready 43 wired / sim-only 28 simulated model / not-simulator 0;
// 2026-12-23 fix-all: Lesson 12 direct solar drive is wired-ready,
// Lesson 41 shoebox projector is now a thin-lens optics simulator), false titles retitled (17 beam-break not laser, 41 optics
// not-simulator, 45 no Telegram, 63/71 no IoT claim). Device/bench
// proof remains HOLD 0/29 — simulation proof only.

export interface CatalogueLesson {
  no: number; title: string; band: string; kriyaavidBand: string;
  priority: string; status: string; safety: string; note: string; parts: string[];
}

export const CATALOGUE71: CatalogueLesson[] = [
 {
  "no": 1,
  "title": "Introduction to Breadboards",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "low-voltage only; no mains/soldering",
  "note": "Foundation lesson",
  "parts": [
   "Controller Board",
   "Breadboard",
   "220Ω Resistor",
   "Red LED"
  ]
 },
 {
  "no": 2,
  "title": "Two-Colour Glowing Eyes",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "LED polarity/current limit",
  "note": "Use 2 LEDs or RGB virtual",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Left Eye LED",
   "220Ω Resistor",
   "Right Eye LED"
  ]
 },
 {
  "no": 3,
  "title": "Electromagnetic Crane",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P2",
  "status": "sim-only",
  "safety": "coil heating/short risk; teacher-supervised low voltage, timed bursts",
  "note": "Magnet behaviour needed",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Crane Button",
   "Copper Coil + Iron Core (model)",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Crane Swing Servo",
   "Paperclips Lifted LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 4,
  "title": "Simple Torch Circuit",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "low voltage",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Torch Switch Button",
   "Torch LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 5,
  "title": "Buzzer / Doorbell Circuit",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "sound level",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Doorbell Button",
   "Doorbell Buzzer",
   "Indicator LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 6,
  "title": "Secret Blinking-Code Light",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "flashing-light sensitivity: slow rate/opt-out",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Red LED",
   "220Ω Resistor",
   "Code Button"
  ]
 },
 {
  "no": 7,
  "title": "Spinning Mini Fan",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P1",
  "status": "ready",
  "safety": "guard blade, hair/fingers, motor stall current",
  "note": "DC motor virtual exists",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Fan Button",
   "Mini Fan",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Indicator LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 8,
  "title": "Smart Safety Circuit",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P1",
  "status": "ready",
  "safety": "define hazard; no real safety claim",
  "note": "Rename specific scenario",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Light Sensor",
   "Silence Button",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 9,
  "title": "Sound-Controlled Light",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P1",
  "status": "ready",
  "safety": "no audio recording/privacy",
  "note": "Sound sensor procedural",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Sound Sensor",
   "Lamp LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 10,
  "title": "Smoke Sensor Using a Breadboard",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "HOLD-redesign",
  "status": "sim-only",
  "safety": "NO real smoke/fire for young students; sensor warm-up/calibration, no life-safety claim",
  "note": "Simulate only / move Std 9+ demo",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Smoke Sensor MQ-2 (sim)",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 11,
  "title": "Automatic Barking System Using an IR Sensor",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P1",
  "status": "ready",
  "safety": "sound level; animal-welfare: not for teasing animals",
  "note": "IR virtual exists",
  "parts": [
   "Controller Board",
   "Breadboard",
   "IR Visitor Sensor",
   "Alert LED",
   "220Ω Resistor",
   "Speaker Module"
  ]
 },
 {
  "no": 12,
  "title": "Solar-Powered DC Car",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P1",
  "status": "ready",
  "safety": "moving parts; outdoor supervision",
  "note": "Direct solar drive wired: panel → switch → motor; divider reports energy",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Solar Panel",
   "Power Switch",
   "Car Motor + Wheels",
   "Divider 10k",
   "Power LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 13,
  "title": "Automatic Tap",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P2",
  "status": "ready",
  "safety": "water+electronics separation, hygiene, slip, pump current/driver",
  "note": "Dry model first",
  "parts": [
   "Controller Board",
   "Breadboard",
   "IR Hand Sensor",
   "Dispenser Servo",
   "Water Pump + Reservoir",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Ready LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 14,
  "title": "Photo-Sensitive Light",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "low voltage",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "LDR Light Sensor",
   "Night Lamp LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 15,
  "title": "Introduction to Sensors",
  "band": "3-6",
  "kriyaavidBand": "Explore Std 3-5 (+Std6 bridge)",
  "priority": "P0",
  "status": "ready",
  "safety": "low voltage",
  "note": "Sensor explorer hub",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Light Sensor",
   "Ultrasonic Sensor",
   "Test Button",
   "Sensor LED",
   "220Ω Resistor",
   "Buzzer",
   "OLED Display"
  ]
 },
 {
  "no": 16,
  "title": "Soil Moisture Sensor",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P0",
  "status": "ready",
  "safety": "corrosion/calibration; no mains pump",
  "note": "Behaviour spec exists in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Soil Moisture",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 17,
  "title": "Beam-Break Security Alarm (LDR Receiver, Safe Model)",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "HOLD-redesign",
  "status": "sim-only",
  "safety": "LASER eye hazard: no student laser alignment; use LED+photodiode redesign",
  "note": "Replace laser with IR beam",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Beam Receiver LDR (safe model)",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 18,
  "title": "Smart Dustbin",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P0",
  "status": "ready",
  "safety": "pinch point, hygiene",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Ultrasonic Sensor",
   "Dustbin Lid Servo",
   "Ready LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 19,
  "title": "Smart Door Lock",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P1",
  "status": "ready",
  "safety": "never real door/security reliance; fail-safe exit",
  "note": "Keypad procedural",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Keypad (key slider)",
   "Enter Button",
   "Lock Servo",
   "Buzzer",
   "OLED Display"
  ]
 },
 {
  "no": 20,
  "title": "Touch-Sensor LED",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P1",
  "status": "ready",
  "safety": "low voltage",
  "note": "Capacitive touch behaviour",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Touch Pad MPR121",
   "Indicator LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 21,
  "title": "Automatic Water Dispenser",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P2",
  "status": "ready",
  "safety": "water separation/hygiene/driver current",
  "note": "Dry simulation first",
  "parts": [
   "Controller Board",
   "Breadboard",
   "IR Hand Sensor",
   "Dispenser Servo",
   "Water Pump + Reservoir",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Ready LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 22,
  "title": "Ultrasonic Height-Measurement System",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P0",
  "status": "ready",
  "safety": "accuracy limits, no medical claim",
  "note": "Reuse HC-SR04",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Ultrasonic Sensor",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 23,
  "title": "Smart Stairs Model",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P1",
  "status": "ready",
  "safety": "model only, trip hazard if real stairs",
  "note": "IR+LED sequence",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Light Sensor",
   "Motion Sensor",
   "Step Light 1",
   "220Ω Resistor",
   "Step Light 2",
   "Step Light 3"
  ]
 },
 {
  "no": 24,
  "title": "Automatic Street-Light System",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P0",
  "status": "ready",
  "safety": "model low-voltage, no mains lamp",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "LDR Light Sensor",
   "Street Light LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 25,
  "title": "Rain-Detection and Alert System",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P1",
  "status": "ready",
  "safety": "water separation, corrosion",
  "note": "Rain sensor procedural",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Rain Sensor",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 26,
  "title": "Obstacle-Detection and Alert System",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P0",
  "status": "ready",
  "safety": "not a mobility/safety device claim",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Ultrasonic Sensor",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 27,
  "title": "Water-Level Indicator",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P1",
  "status": "ready",
  "safety": "water separation, corrosion",
  "note": "Level behaviour",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Water Level",
   "Level Low LED",
   "220Ω Resistor",
   "Level Mid LED",
   "Tank Full LED",
   "Buzzer",
   "OLED Display"
  ]
 },
 {
  "no": 28,
  "title": "Automatic Hand-Sanitizer Dispenser",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P2",
  "status": "ready",
  "safety": "chemical hygiene, eye splash, teacher handling",
  "note": "Water-only classroom model",
  "parts": [
   "Controller Board",
   "Breadboard",
   "IR Hand Sensor",
   "Dispenser Servo",
   "Ready LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 29,
  "title": "Electronic Voting Machine",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P1",
  "status": "ready",
  "safety": "privacy/fairness; classroom mock only, no real election claim",
  "note": "Debounce+counter reuse",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Vote A Button",
   "Vote B Button",
   "OLED Display",
   "Count LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 30,
  "title": "Digital Temperature-Monitoring System",
  "band": "6-7",
  "kriyaavidBand": "Build Std 6-8",
  "priority": "P0",
  "status": "ready",
  "safety": "sensor accuracy, no medical use",
  "note": "Temp virtual exists",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Temperature",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 31,
  "title": "Wind-Powered Mini Vehicle",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P2",
  "status": "sim-only",
  "safety": "guard propeller, moving vehicle area",
  "note": "Energy conversion",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Wind Turbine (sim)",
   "Power Switch",
   "Vehicle Motor + Wheels",
   "Divider 10k",
   "Power LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 32,
  "title": "Emergency Alarm System",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P0",
  "status": "ready",
  "safety": "sound level; model not real alarm",
  "note": "Reuse logic",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Emergency Button",
   "Alarm LED",
   "220Ω Resistor",
   "Buzzer",
   "OLED Display"
  ]
 },
 {
  "no": 33,
  "title": "Automatic Night-Light",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P0",
  "status": "ready",
  "safety": "low-voltage model",
  "note": "Duplicate of #14 progression",
  "parts": [
   "Controller Board",
   "Breadboard",
   "LDR Light Sensor",
   "Night Lamp LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 34,
  "title": "Motion-Detection Sensor System",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P0",
  "status": "ready",
  "safety": "privacy: no camera/recording",
  "note": "PIR virtual exists",
  "parts": [
   "Controller Board",
   "Breadboard",
   "PIR Motion",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 35,
  "title": "Visitor Counter",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P0",
  "status": "ready",
  "safety": "count accuracy, privacy aggregate only",
  "note": "IR counter",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Door Beam Sensor",
   "OLED Display",
   "Count LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 36,
  "title": "Weather Station",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P1",
  "status": "ready",
  "safety": "outdoor waterproofing, calibration",
  "note": "Add humidity/pressure",
  "parts": [
   "Controller Board",
   "Breadboard",
   "DHT22 Weather",
   "BMP280 Pressure",
   "OLED Display",
   "Status LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 37,
  "title": "Robotic Arm",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P1",
  "status": "ready",
  "safety": "pinch, servo current, load limits",
  "note": "2-link in 50 is Std12; simpler 8-9 version",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Joystick",
   "Base Servo",
   "Arm Servo",
   "Gripper LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 38,
  "title": "Object Launcher Model",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "HOLD-redesign",
  "status": "sim-only",
  "safety": "PROJECTILE hazard: soft object, exclusion zone, eye protection, teacher approval",
  "note": "Physics sim preferred",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Launch Angle Knob",
   "Launch Button",
   "Launcher Arm (sim)",
   "Countdown LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 39,
  "title": "Water-Turbidity Sensor",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P1",
  "status": "ready",
  "safety": "sample hygiene, calibration, no drinking-water safety claim",
  "note": "Optical sensing",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Turbidity Optical Sensor (model)",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 40,
  "title": "Digital Distance-Measurement System",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P0",
  "status": "ready",
  "safety": "accuracy/beam limits",
  "note": "Duplicate progression #22",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Ultrasonic Sensor",
   "OLED Display"
  ]
 },
 {
  "no": 41,
  "title": "Shoebox Projector — Optics Simulator (Lens Model)",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P3",
  "status": "sim-only",
  "safety": "phone heat/screen, dark room, no laser; device equity/privacy",
  "note": "Thin-lens optics simulated (f=8cm, magnification, focus, brightness); real shoebox craft teacher-led",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Smartphone (virtual)",
   "Brightness Knob",
   "Lens Distance Knob",
   "Projector Lamp LED",
   "220Ω Resistor",
   "Projection Screen (model)"
  ]
 },
 {
  "no": 42,
  "title": "Digital Password-Based Security Lock",
  "band": "8-9",
  "kriyaavidBand": "Build/Engineer Std 8-9",
  "priority": "P1",
  "status": "ready",
  "safety": "mock lock only, password privacy, fail-safe",
  "note": "Keypad behaviour",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Keypad (key slider)",
   "Lock Servo",
   "Buzzer",
   "OLED Display"
  ]
 },
 {
  "no": 43,
  "title": "Smart Waste-Segregation System",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P1",
  "status": "ready",
  "safety": "hygiene, classification limits, pinch",
  "note": "Multi-sensor sorting",
  "parts": [
   "Controller Board",
   "Breadboard",
   "IR Hand Sensor",
   "Moisture Probe",
   "Metal Sensor (hall model)",
   "Sorter Servo",
   "Ready LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 44,
  "title": "Line-Following Robot",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P0",
  "status": "ready",
  "safety": "battery/motor current, floor area",
  "note": "Already in 50 earlier band",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Left Line Sensor",
   "Right Line Sensor",
   "Motor Driver",
   "Motor Battery Pack (separate)",
   "Left Motor + Wheel",
   "Right Motor + Wheel",
   "OLED Display"
  ]
 },
 {
  "no": 45,
  "title": "Fire-Detection Alarm Simulator (Offline, No Telegram)",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "HOLD-redesign",
  "status": "sim-only",
  "safety": "FIRE + network/privacy/credentials; no real fire test, no life-safety claim, no student accounts",
  "note": "Local alert simulation only",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Flame Sensor (sim)",
   "Alert Module (virtual, offline)",
   "GSM 4V Supply (sim)",
   "Fire Alert LED",
   "220Ω Resistor",
   "Buzzer",
   "OLED Display"
  ]
 },
 {
  "no": 46,
  "title": "App-Controlled Four-Wheel Rover",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P2",
  "status": "sim-only",
  "safety": "radio pairing privacy, motor current, driving area",
  "note": "Bluetooth behaviour",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Bluetooth App Command (virtual)",
   "Motor Driver",
   "Motor Battery Pack (separate)",
   "Left Motor + Wheel",
   "Right Motor + Wheel"
  ]
 },
 {
  "no": 47,
  "title": "Obstacle-Avoiding Car",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P1",
  "status": "ready",
  "safety": "collision area, battery current",
  "note": "Reuse distance+motor",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Ultrasonic Sensor",
   "Scanner Servo",
   "Motor Driver",
   "Motor Battery Pack (separate)",
   "Left Motor + Wheel",
   "Right Motor + Wheel"
  ]
 },
 {
  "no": 48,
  "title": "Arduino-Based Automatic Plant-Watering System",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P0",
  "status": "ready",
  "safety": "water separation, pump driver, overflow",
  "note": "Already in 50",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Soil Moisture",
   "Pump Relay",
   "Pump Battery Pack (separate)",
   "Water Pump + Reservoir",
   "Watering LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 49,
  "title": "Mini Solar Power Station",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P2",
  "status": "sim-only",
  "safety": "battery charging/fire, polarity, no mains inverter",
  "note": "Low-voltage DC only",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Solar Panel",
   "Battery Pack",
   "Charge Controller (relay model)",
   "Charge Current ACS712",
   "Divider 10k",
   "Charging LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 50,
  "title": "Automatic Greenhouse-Ventilation System",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P1",
  "status": "ready",
  "safety": "water/heat, fan guard, plant care",
  "note": "Climate control",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Greenhouse DHT22",
   "Ventilation Fan",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Vent Servo",
   "OLED Display"
  ]
 },
 {
  "no": 51,
  "title": "Regenerative-Braking Demonstration Model",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P2",
  "status": "sim-only",
  "safety": "rotating flywheel guard, capacitor discharge",
  "note": "Energy recovery",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Brake Button",
   "Storage Capacitor",
   "Flywheel Motor",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Energy LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 52,
  "title": "Electric Vehicle Model",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P1",
  "status": "sim-only",
  "safety": "battery short/current, moving model",
  "note": "EV systems model",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Throttle Knob",
   "EV Battery Pack",
   "Motor Current ACS712",
   "MOSFET Driver",
   "EV Motor + Wheel",
   "Divider 10k",
   "OLED Display"
  ]
 },
 {
  "no": 53,
  "title": "Smart Classroom Energy-Saving System",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P1",
  "status": "ready",
  "safety": "NO mains switching by students; low-voltage model only",
  "note": "Relay sim only",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Light Sensor",
   "Motion Sensor",
   "Step Light 1",
   "220Ω Resistor",
   "Room Light Relay",
   "Step Light 2 (relay-switched)"
  ]
 },
 {
  "no": 54,
  "title": "Arduino-Based Footstep Power-Generation System",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P2",
  "status": "sim-only",
  "safety": "trip/slip, piezo voltage spikes, realistic tiny energy claim",
  "note": "Honest energy audit",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Footstep Pad Button",
   "Storage Capacitor",
   "Energy LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 55,
  "title": "Voice-Controlled Home Assistant",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P2",
  "status": "sim-only",
  "safety": "voice privacy/consent, no cloud recording, no mains control",
  "note": "Offline keyword sim",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Microphone (voice level)",
   "Room DHT22",
   "Light Relay",
   "Room LED",
   "220Ω Resistor",
   "Speaker"
  ]
 },
 {
  "no": 56,
  "title": "Solar-Powered Device Charger",
  "band": "10",
  "kriyaavidBand": "Engineer Std 10",
  "priority": "P2",
  "status": "sim-only",
  "safety": "charging safety, device damage, battery fire; regulated module only",
  "note": "Teacher-checked module",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Solar Panel",
   "Battery Pack",
   "USB Regulator (relay model)",
   "Charge Current ACS712",
   "Divider 10k",
   "Charging LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 57,
  "title": "Bluetooth-Controlled Smart Rover",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P1",
  "status": "sim-only",
  "safety": "pairing privacy, motor current, driving area",
  "note": "Advanced rover",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Bluetooth App Command (virtual)",
   "Motor Driver",
   "Motor Battery Pack (separate)",
   "Left Motor + Wheel",
   "Right Motor + Wheel",
   "Ultrasonic Sensor",
   "ECHO Divider 1k",
   "ECHO Divider 2k"
  ]
 },
 {
  "no": 58,
  "title": "Basic Remote-Controlled Drone",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "HOLD-redesign",
  "status": "sim-only",
  "safety": "DRONE: prop injury, LiPo fire, aviation/school rules; no unsupervised flight",
  "note": "Simulator + guarded tethered demo only if policy permits",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "IMU / Gyro (sim)",
   "Controller App (virtual)",
   "Rotor 1 (sim)",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Rotor 2 (sim)",
   "Rotor 3 (sim)",
   "Rotor 4 (sim)"
  ]
 },
 {
  "no": 59,
  "title": "GPS-Based Smart Vehicle-Tracking System",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "LOCATION PRIVACY consent, SIM/data cost, no tracking people",
  "note": "Synthetic coordinates sim",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "GPS (virtual)",
   "GSM Alert (virtual)",
   "GSM 4V Supply (sim)",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 60,
  "title": "Accident-Detection and Alert System",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "false alarms, location privacy, no emergency-service claim",
  "note": "Impact simulation",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Crash Sensor IMU (sim)",
   "GPS (virtual)",
   "GSM Alert (virtual)",
   "GSM 4V Supply (sim)",
   "OLED Display",
   "Alert LED",
   "220Ω Resistor",
   "Buzzer"
  ]
 },
 {
  "no": 61,
  "title": "ESP32-Based Drone Prototype",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "HOLD-redesign",
  "status": "sim-only",
  "safety": "same drone/LiPo/aviation hazards as #58",
  "note": "Merge with #58",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "IMU / Gyro (sim)",
   "Controller App (virtual)",
   "Rotor 1 (sim)",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Rotor 2 (sim)",
   "Rotor 3 (sim)",
   "Rotor 4 (sim)"
  ]
 },
 {
  "no": 62,
  "title": "Digital Twin of a Mini Factory",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P1",
  "status": "sim-only",
  "safety": "pinch/conveyor guard, model only",
  "note": "Strong simulator flagship",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Conveyor Item Sensor",
   "Conveyor Motor",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Sorter Arm Servo",
   "OLED Display",
   "Factory Status LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 63,
  "title": "Smart Parking Gate Simulator (No IoT)",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P0",
  "status": "ready",
  "safety": "network security/privacy, gate pinch, model only",
  "note": "Direct extension of current demo",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Ultrasonic Sensor",
   "ECHO Divider 1k",
   "ECHO Divider 2k",
   "Access Token Button",
   "Gate Servo",
   "FREE LED",
   "220Ω Resistor",
   "FULL LED",
   "OLED Display"
  ]
 },
 {
  "no": 64,
  "title": "Wireless Environmental Monitoring Using LoRa",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "radio band/regulatory check India, antenna, data privacy",
  "note": "LoRa behaviour",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "DHT22 Weather",
   "LoRa Radio (virtual)",
   "OLED Display",
   "Status LED",
   "220Ω Resistor"
  ]
 },
 {
  "no": 65,
  "title": "Smart Device Control and Monitoring Using a Mobile Application",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P1",
  "status": "sim-only",
  "safety": "account/security, no mains, no student personal data",
  "note": "Local app sim",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Mobile App (virtual)",
   "Room DHT22",
   "Light Relay",
   "Room LED",
   "220Ω Resistor",
   "Speaker"
  ]
 },
 {
  "no": 66,
  "title": "Battery Management and Range-Monitoring System for a Miniature Electric Vehicle",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "battery thermal/short, charging supervision",
  "note": "BMS data lab",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Throttle Knob",
   "EV Battery Pack (voltage slider)",
   "Motor Current ACS712",
   "MOSFET Driver",
   "EV Motor + Wheel",
   "Divider 10k",
   "Battery Temp DHT22",
   "OLED Display"
  ]
 },
 {
  "no": 67,
  "title": "Arduino-Based Footstep Energy Harvesting and Power Monitoring System",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "trip/slip, voltage spikes, honest tiny-energy",
  "note": "Merge #54+#67 progression",
  "parts": [
   "Controller Board",
   "Breadboard",
   "Footstep Pad Button",
   "Storage Capacitor",
   "Energy LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 68,
  "title": "IoT-Based Smart Energy-Monitoring System",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "NO student mains measurement; isolated low-voltage model/CT teacher demo only",
  "note": "Energy dashboard sim",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "INA219 Energy Monitor",
   "Load Battery Pack",
   "Monitored Load LED",
   "220Ω Resistor",
   "IoT Link (virtual)",
   "OLED Display",
   "High Usage LED"
  ]
 },
 {
  "no": 69,
  "title": "LoRa-Based Long-Range Emergency Communication System",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "radio regulations, no real emergency reliance, message privacy",
  "note": "Offline mesh sim",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "SOS Button",
   "LoRa Radio (virtual)",
   "Buzzer",
   "SOS LED",
   "220Ω Resistor",
   "OLED Display"
  ]
 },
 {
  "no": 70,
  "title": "LiDAR-Based Autonomous Obstacle-Avoidance and Mapping Robot",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P2",
  "status": "sim-only",
  "safety": "laser class verification, cost/availability, moving robot",
  "note": "Simulated scan first; HC-SR04 fallback",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "LiDAR TFmini (virtual)",
   "Scanner Servo",
   "Motor Driver",
   "Motor Battery Pack (separate)",
   "Left Motor + Wheel",
   "Right Motor + Wheel"
  ]
 },
 {
  "no": 71,
  "title": "Smart Agriculture Rover Simulator (No IoT, No Autonomy Claim)",
  "band": "11-12",
  "kriyaavidBand": "Engineer Std 11-12",
  "priority": "P1",
  "status": "sim-only",
  "safety": "water+electronics, outdoor terrain, battery, plant/soil hygiene",
  "note": "Capstone integration",
  "parts": [
   "ESP32 Board (virtual)",
   "Breadboard",
   "5V Supply Pack (separate)",
   "Soil Moisture",
   "Ultrasonic Sensor",
   "ECHO Divider 1k",
   "ECHO Divider 2k",
   "Irrigation Pump",
   "MOSFET Driver",
   "Load Battery Pack (separate)",
   "Motor Driver",
   "Motor Battery Pack (separate)",
   "Left Motor + Wheel",
   "Right Motor + Wheel"
  ]
 }
];
