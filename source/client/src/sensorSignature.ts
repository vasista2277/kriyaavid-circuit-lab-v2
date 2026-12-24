// Sensor signature geometry registry — render-time only.
// partId -> family -> variant. Every sensor that used to share the generic
// "sensor_module" silhouette (plus its close siblings) now names a sensing
// organ with its own outline: twin ultrasonic eyes, PIR faceted dome, flame
// teardrop, LDR serpentine disc, soil fork, load-cell bar, RFID loop…
// Pins, anchors, footprints, saves, lessons, Checks, Simulate and Serial
// are untouched — this file only decides how a part LOOKS, consistently in
// the palette tile, the 2D bench, the 3D bench and the 360° inspector.
// Sensing edge up, pin edge down, natural real colours/materials.
// Original clean-room drawings from generic factual form factors.

import { COMP_META, type CompType } from "./circuit";

/** One raised organ feature for the 3D builder (bench units, centre origin,
 *  sensing edge = -z, pin edge = +z). */
export interface SignatureTop {
  kind: "cyl" | "box" | "dome" | "disc" | "ring" | "cone";
  x: number;
  z: number;
  /** radius for cyl/dome/disc/ring/cone */
  r?: number;
  /** width/depth for box */
  w?: number;
  d?: number;
  /** height above the board */
  h: number;
  color: string;
  metal?: boolean;
}

export type SignatureBoard =
  | "rect" | "round" | "narrow" | "wide" | "tall" | "strip" | "fork" | "bar" | "none";

export interface PartSignature {
  /** Named organ builder family, e.g. "twin-eyes". */
  family: string;
  /** Variant within the family — geometry differs, not just colour/text. */
  variant: string;
  /** Plain-words organ description for the contact sheet / inspector. */
  organ: string;
  board: SignatureBoard;
  /** Board/body colour override; default is the part's natural PCB colour. */
  boardColor?: string;
  tops: SignatureTop[];
}

const cyl = (x: number, z: number, r: number, h: number, color: string, metal = false): SignatureTop =>
  ({ kind: "cyl", x, z, r, h, color, metal });
const box = (x: number, z: number, w: number, d: number, h: number, color: string): SignatureTop =>
  ({ kind: "box", x, z, w, d, h, color });
const dome = (x: number, z: number, r: number, h: number, color: string): SignatureTop =>
  ({ kind: "dome", x, z, r, h, color });
const disc = (x: number, z: number, r: number, h: number, color: string, metal = false): SignatureTop =>
  ({ kind: "disc", x, z, r, h, color, metal });
const ring = (x: number, z: number, r: number, h: number, color: string): SignatureTop =>
  ({ kind: "ring", x, z, r, h, color });

const SILVER = "#c8ccd4";
const cone = (x: number, z: number, r: number, h: number, color: string): SignatureTop =>
  ({ kind: "cone", x, z, r, h, color });
const DARK = "#1c2027";
const GOLD = "#d4a017";
const COPPER = "#b87333";

export const SIGNATURES: Partial<Record<CompType, PartSignature>> = {
  // ---- distance / obstacle -------------------------------------------------
  ultrasonic_hcsr04: {
    family: "twin-eyes", variant: "big-eyes", organ: "twin big silver ultrasonic cylinders",
    board: "wide", boardColor: "#1450a0",
    tops: [cyl(-0.42, -0.08, 0.3, 0.34, SILVER, true), cyl(0.42, -0.08, 0.3, 0.34, SILVER, true),
      disc(-0.42, -0.08, 0.2, 0.38, "#5a6270", true), disc(0.42, -0.08, 0.2, 0.38, "#5a6270", true)],
  },
  ultrasonic_us100: {
    family: "twin-eyes", variant: "small-eyes-temp-dot", organ: "twin smaller eyes + temperature dot between",
    board: "rect", boardColor: "#7a1e2b",
    tops: [cyl(-0.34, -0.1, 0.23, 0.3, SILVER, true), cyl(0.34, -0.1, 0.23, 0.3, SILVER, true),
      cyl(0, 0.16, 0.09, 0.16, DARK)],
  },
  ultrasonic_jsnsr04t: {
    family: "single-eye-probe", variant: "waterproof-disc", organ: "one big black waterproof disc probe + cable",
    board: "none",
    tops: [cyl(0, -0.12, 0.42, 0.3, "#232833"), disc(0, -0.12, 0.3, 0.34, "#39415a"),
      box(0, 0.38, 0.16, 0.34, 0.12, "#232833")],
  },
  vl53l0x_tof: {
    family: "tof-frame", variant: "stacked-pair", organ: "stacked emitter/receiver pair inside a raised frame",
    board: "narrow", boardColor: "#3b2a6b",
    tops: [box(0, -0.14, 0.52, 0.52, 0.2, DARK), box(0, -0.26, 0.3, 0.16, 0.3, "#101418"),
      box(0, -0.02, 0.3, 0.16, 0.3, "#1d4e89")],
  },
  lidar: {
    family: "lidar-turret", variant: "round-turret-slit", organ: "round turret with a window slit",
    board: "round", boardColor: "#39415a",
    tops: [cyl(0, -0.05, 0.42, 0.5, "#232833"), box(0, -0.44, 0.44, 0.1, 0.2, "#7ee2ff")],
  },
  ir_sensor: {
    family: "ir-corner-dots", variant: "twin-corner", organ: "twin IR dots at the top corners + two pots",
    board: "rect", boardColor: "#232833",
    tops: [cyl(-0.38, -0.3, 0.13, 0.26, "#3a6ad9"), cyl(0.38, -0.3, 0.13, 0.26, "#101418"),
      cyl(-0.2, 0.18, 0.11, 0.14, "#2456c8"), cyl(0.2, 0.18, 0.11, 0.14, "#2456c8")],
  },
  tcrt5000_line: {
    family: "line-track", variant: "edge-semicircles", organ: "long narrow board, twin semicircles on the sensing edge",
    board: "strip", boardColor: "#232833",
    tops: [cyl(-0.24, -0.3, 0.14, 0.18, "#3a6ad9"), cyl(0.24, -0.3, 0.14, 0.18, "#101418")],
  },
  break_beam_sensor: {
    family: "break-beam-fork", variant: "facing-dots", organ: "U-fork with facing emitter/receiver dots",
    board: "fork", boardColor: "#17233b",
    tops: [cyl(-0.34, -0.34, 0.12, 0.3, "#ff5a76"), cyl(0.34, -0.34, 0.12, 0.3, "#101418")],
  },
  photodiode_sensor: {
    family: "photodiode-dome", variant: "clear-dome-legs", organ: "small clear dome on two legs",
    board: "none",
    tops: [dome(0, -0.14, 0.26, 0.34, "#bcd8f5"), box(-0.12, 0.3, 0.06, 0.4, 0.05, SILVER),
      box(0.12, 0.3, 0.06, 0.4, 0.05, SILVER)],
  },
  ir_receiver: {
    family: "ir-dome", variant: "bulge-dome", organ: "dark bulging receiver dome on three legs",
    board: "none",
    tops: [dome(0, -0.12, 0.32, 0.4, "#2b1a2e"), box(0, 0.22, 0.56, 0.2, 0.22, "#2b1a2e")],
  },

  // ---- motion / magnet / tilt / vibration ----------------------------------
  pir_sensor: {
    family: "pir-dome", variant: "faceted-big", organ: "big faceted white Fresnel dome",
    board: "rect", boardColor: "#1e7a46",
    tops: [dome(0, -0.1, 0.46, 0.5, "#f5f7ff"), cyl(-0.34, 0.3, 0.1, 0.14, "#f5c518"),
      cyl(0.34, 0.3, 0.1, 0.14, "#f5c518")],
  },
  pir_hcsr505: {
    family: "pir-dome", variant: "mini-round", organ: "mini dome on a round board, no pots",
    board: "round", boardColor: "#2456c8",
    tops: [dome(0, -0.06, 0.34, 0.42, "#f5f7ff")],
  },
  microwave_rcwl0516: {
    family: "microwave-patch", variant: "copper-patch", organ: "big copper patch antenna square, corner notch",
    board: "rect", boardColor: "#1e7a46",
    tops: [box(-0.08, -0.1, 0.72, 0.56, 0.06, COPPER), box(0.34, 0.28, 0.24, 0.18, 0.14, DARK)],
  },
  hall_sensor: {
    family: "hall-tab", variant: "upright-bevel", organ: "upright black tab with bevelled corner + dot",
    board: "none",
    tops: [box(0, -0.16, 0.52, 0.42, 0.34, DARK), disc(0.14, -0.28, 0.07, 0.38, "#ffd60a")],
  },
  tilt_switch: {
    family: "tilt-tube", variant: "lying-ball", organ: "lying metal tube with a loose ball inside",
    board: "none",
    tops: [cyl(0, -0.05, 0.3, 0.3, SILVER, true), disc(0.22, -0.05, 0.13, 0.34, "#46536e", true)],
  },
  reed_switch: {
    family: "reed-glass", variant: "glass-blades", organ: "glass capsule with two overlapping reed blades",
    board: "none",
    tops: [box(0, -0.05, 0.9, 0.34, 0.16, "#dbeafe"), box(-0.2, -0.05, 0.44, 0.08, 0.2, "#46536e"),
      box(0.2, -0.12, 0.44, 0.08, 0.2, "#46536e")],
  },
  vibration_sensor_sw420: {
    family: "vibration-spring", variant: "helix-tube", organ: "spring helix standing in a tube",
    board: "rect", boardColor: "#1d4e89",
    tops: [cyl(-0.18, -0.12, 0.2, 0.52, SILVER, true), ring(-0.18, -0.12, 0.13, 0.56, COPPER),
      cyl(0.3, 0.16, 0.11, 0.14, "#2456c8")],
  },
  knock_sensor: {
    family: "knock-disc", variant: "brass-disc", organ: "brass piezo disc with ceramic centre",
    board: "none",
    tops: [disc(0, -0.1, 0.42, 0.1, "#c9a227", true), disc(0, -0.1, 0.26, 0.14, "#e8cf9e")],
  },

  // ---- light / colour / gesture ---------------------------------------------
  ldr: {
    family: "ldr-serpentine", variant: "serpentine-disc", organ: "tan disc with a serpentine light track + legs",
    board: "none",
    tops: [disc(0, -0.16, 0.36, 0.12, "#d9b380"), ring(0, -0.16, 0.24, 0.16, "#8a5a12"),
      box(-0.14, 0.32, 0.06, 0.36, 0.05, SILVER), box(0.14, 0.32, 0.06, 0.36, 0.05, SILVER)],
  },
  uv_sensor: {
    family: "uv-disc", variant: "plain-pale", organ: "one plain pale disc, nothing else on top",
    board: "rect", boardColor: "#4a2d82",
    tops: [disc(0, -0.12, 0.34, 0.1, "#e8e4f5")],
  },
  tcs3200: {
    family: "colour-window", variant: "window-4-leds", organ: "square window with 4 white LED dots at corners",
    board: "rect", boardColor: "#14666b",
    tops: [box(0, -0.08, 0.44, 0.44, 0.18, DARK),
      cyl(-0.42, -0.38, 0.09, 0.16, "#f5f7ff"), cyl(0.42, -0.38, 0.09, 0.16, "#f5f7ff"),
      cyl(-0.42, 0.24, 0.09, 0.16, "#f5f7ff"), cyl(0.42, 0.24, 0.09, 0.16, "#f5f7ff")],
  },
  tcs34725_color: {
    family: "colour-window", variant: "window-2-dots", organ: "small square window + twin dots below",
    board: "narrow", boardColor: "#232833",
    tops: [box(0, -0.18, 0.36, 0.36, 0.18, DARK), cyl(-0.18, 0.22, 0.08, 0.14, "#f5f7ff"),
      cyl(0.18, 0.22, 0.08, 0.14, "#ff5a76")],
  },
  as7341_spectral: {
    family: "spectral-slit", variant: "slit-rainbow-ticks", organ: "narrow slit window with rainbow tick row",
    board: "narrow", boardColor: "#4a2d82",
    tops: [box(0, -0.2, 0.5, 0.18, 0.18, DARK), box(0, 0.12, 0.56, 0.12, 0.08, "#7b3fa0")],
  },
  apds9960_gesture: {
    family: "gesture-window", variant: "window-l-dots", organ: "window with L-shaped dot trio + centre IR dot",
    board: "rect", boardColor: "#5b3a8a",
    tops: [box(-0.1, -0.12, 0.48, 0.48, 0.18, DARK), cyl(0.38, -0.36, 0.08, 0.14, "#ff5a76"),
      cyl(0.38, 0.12, 0.08, 0.14, "#7ee2ff"), cyl(-0.38, 0.28, 0.08, 0.14, "#ffd60a")],
  },
  tsl2561_lux: {
    family: "lux-twin", variant: "twin-rectangles", organ: "twin side-by-side photodiode rectangles",
    board: "rect", boardColor: "#2456c8",
    tops: [box(-0.22, -0.14, 0.32, 0.44, 0.16, "#101418"), box(0.22, -0.14, 0.32, 0.44, 0.16, "#1d4e89")],
  },
  veml7700_lux: {
    family: "lux-single", variant: "pale-window-dot", organ: "single pale window rectangle + one dot",
    board: "narrow", boardColor: "#4a2d82",
    tops: [box(-0.08, -0.14, 0.44, 0.4, 0.16, "#e8ecf4"), cyl(0.36, 0.2, 0.08, 0.12, "#ffd60a")],
  },
  flame_smoke: {
    family: "flame-teardrop", variant: "teardrop-window", organ: "teardrop flame window pointing up",
    board: "rect", boardColor: "#7a1e2b",
    tops: [{ kind: "cone", x: 0, z: -0.14, r: 0.3, h: 0.34, color: "#2b1a2e" },
      cyl(-0.36, 0.24, 0.1, 0.14, "#2456c8"), cyl(0.36, 0.24, 0.08, 0.12, "#ff2d20")],
  },

  // ---- temperature / humidity / pressure ------------------------------------
  dht11: {
    family: "dht-vents", variant: "blue-4-slots", organ: "tall blue vented block, 4 slots",
    board: "none", boardColor: "#2456c8",
    tops: [box(0, -0.14, 0.66, 0.72, 0.52, "#5db9ff")],
  },
  temp_humidity: {
    family: "dht-vents", variant: "white-6-slots", organ: "taller white vented block, 6 slots",
    board: "none", boardColor: "#f2f0e9",
    tops: [box(0, -0.16, 0.6, 0.78, 0.58, "#f2f0e9")],
  },
  sht31_temp_humidity: {
    family: "humidity-window", variant: "white-mesh-window", organ: "white square window with mesh dots",
    board: "rect", boardColor: "#2456c8",
    tops: [box(0, -0.12, 0.5, 0.5, 0.16, "#f2f0e9"), disc(0, -0.12, 0.14, 0.2, "#9aa3b2")],
  },
  bmp280: {
    family: "baro-lid", variant: "silver-lid-1-hole", organ: "small silver lid with one pinhole",
    board: "narrow", boardColor: "#4a2d82",
    tops: [box(-0.1, -0.14, 0.46, 0.46, 0.2, SILVER), cyl(-0.1, -0.14, 0.06, 0.24, DARK)],
  },
  bme280_env: {
    family: "baro-lid", variant: "silver-lid-2-holes-wide", organ: "wider silver lid, two pinholes, chip beside",
    board: "wide", boardColor: "#5b3a8a",
    tops: [box(-0.24, -0.12, 0.56, 0.5, 0.2, SILVER), cyl(-0.36, -0.12, 0.06, 0.24, DARK),
      cyl(-0.12, -0.12, 0.06, 0.24, DARK), box(0.38, 0.1, 0.3, 0.3, 0.16, DARK)],
  },
  mlx90614_ir_thermometer: {
    family: "mlx-can", variant: "metal-can-window", organ: "round metal can with a dark round window",
    board: "rect", boardColor: "#7a1e2b",
    tops: [cyl(0, -0.12, 0.34, 0.36, SILVER, true), disc(0, -0.12, 0.18, 0.4, "#101418")],
  },
  ds18b20: {
    family: "probe-capsule", variant: "steel-capsule-cable", organ: "steel capsule probe with a cable tail",
    board: "none",
    tops: [cyl(-0.3, -0.18, 0.18, 0.3, SILVER, true), box(0.28, 0.18, 0.7, 0.14, 0.1, "#232833")],
  },
  thermocouple_max6675: {
    family: "thermocouple-probe", variant: "rod-ring-terminal", organ: "thin probe rod ending in a ring terminal",
    board: "rect", boardColor: "#7a1e2b",
    tops: [box(-0.1, -0.3, 0.1, 0.62, 0.12, SILVER), ring(-0.1, -0.62, 0.14, 0.1, GOLD),
      box(0.32, 0.18, 0.36, 0.3, 0.16, DARK)],
  },

  // ---- gas / air / sound ------------------------------------------------------
  mq2_gas: {
    family: "mq-can", variant: "tall-can", organ: "tall mesh gas can on a small board",
    board: "rect", boardColor: "#232833",
    tops: [cyl(0, -0.14, 0.34, 0.62, SILVER, true), ring(0, -0.14, 0.36, 0.4, "#5a6270")],
  },
  mq135_air: {
    family: "mq-can", variant: "wide-can", organ: "wide short mesh can, board wider than tall",
    board: "wide", boardColor: "#17233b",
    tops: [cyl(-0.16, -0.1, 0.4, 0.42, SILVER, true), cyl(0.42, 0.22, 0.1, 0.14, "#2456c8")],
  },
  alcohol_mq3: {
    family: "mq-can", variant: "short-offset-can", organ: "short can offset left, pot right",
    board: "rect", boardColor: "#39415a",
    tops: [cyl(-0.26, -0.16, 0.28, 0.36, SILVER, true), cyl(0.34, 0.14, 0.13, 0.16, "#2456c8")],
  },
  methane_mq4: {
    family: "mq-can", variant: "ring-chimney-can", organ: "can with a raised ring chimney on top",
    board: "rect", boardColor: "#2b3448",
    tops: [cyl(0, -0.12, 0.32, 0.44, SILVER, true), ring(0, -0.12, 0.2, 0.58, "#8a8d91")],
  },
  co2_sensor: {
    family: "co2-grille", variant: "wide-ring-grille", organ: "wide box with a ring grille",
    board: "wide", boardColor: "#8a6d1a",
    tops: [box(0, -0.08, 0.96, 0.62, 0.42, "#39415a"), ring(-0.2, -0.08, 0.24, 0.48, "#c8ccd4"),
      ring(0.34, -0.08, 0.14, 0.48, "#8a8d91")],
  },
  sgp30_air: {
    family: "air-slot", variant: "tiny-slot-chip", organ: "tiny chip with one slot grille",
    board: "narrow", boardColor: "#4a2d82",
    tops: [box(0, -0.16, 0.44, 0.44, 0.18, "#c8ccd4"), box(0, -0.16, 0.3, 0.1, 0.22, DARK)],
  },
  dust_sensor: {
    family: "dust-fan", variant: "offset-fan-vent", organ: "box with an offset fan vent circle",
    board: "rect", boardColor: "#6b7280",
    tops: [box(0, -0.06, 0.84, 0.66, 0.4, "#39415a"), disc(-0.2, -0.1, 0.24, 0.46, "#101418"),
      box(0.3, 0.14, 0.24, 0.2, 0.44, "#232833")],
  },
  pm25_pms5003: {
    family: "pm-vent", variant: "side-slits-fan", organ: "wide box, side vent slits + fan circle right",
    board: "wide", boardColor: "#39415a",
    tops: [box(0, -0.06, 1.0, 0.64, 0.44, "#2b3448"), disc(0.3, -0.08, 0.22, 0.5, "#101418"),
      box(-0.32, -0.08, 0.3, 0.4, 0.48, "#46536e")],
  },
  sound_sensor: {
    family: "sound-well", variant: "ringed-well", organ: "ringed microphone well, chip below",
    board: "rect", boardColor: "#1450a0",
    tops: [cyl(-0.16, -0.18, 0.28, 0.3, SILVER, true), ring(-0.16, -0.18, 0.18, 0.36, "#5a6270"),
      box(0.32, 0.2, 0.34, 0.24, 0.14, DARK)],
  },
  sound_ky038: {
    family: "sound-well", variant: "well-pot-leds", organ: "mic well + blue pot + twin LED dots",
    board: "wide", boardColor: "#1d4e89",
    tops: [cyl(-0.36, -0.16, 0.24, 0.3, SILVER, true), cyl(0.16, -0.1, 0.15, 0.18, "#2456c8"),
      cyl(0.44, 0.18, 0.07, 0.12, "#ff2d20"), cyl(0.44, -0.14, 0.07, 0.12, "#22e06c")],
  },

  // ---- soil / water / rain -----------------------------------------------------
  soil_moisture: {
    family: "soil-fork", variant: "twin-prongs", organ: "long twin fork prongs with gold stripes",
    board: "fork", boardColor: "#17233b",
    tops: [box(-0.22, -0.3, 0.2, 0.66, 0.1, "#17233b"), box(0.22, -0.3, 0.2, 0.66, 0.1, "#17233b")],
  },
  capacitive_soil_v2: {
    family: "soil-paddle", variant: "wide-rounded-paddle", organ: "one wide paddle with a rounded tip",
    board: "tall", boardColor: "#232833",
    tops: [box(0, -0.24, 0.56, 0.7, 0.1, "#232833"), disc(0, -0.56, 0.28, 0.1, "#232833")],
  },
  water_level: {
    family: "water-strip", variant: "wide-lined-strip", organ: "wide strip with horizontal level lines",
    board: "wide", boardColor: "#1450a0",
    tops: [box(0, -0.18, 0.92, 0.44, 0.08, "#17233b")],
  },
  rain_sensor: {
    family: "rain-comb", variant: "comb-plate", organ: "plate with interleaved comb fingers",
    board: "wide", boardColor: "#17233b",
    tops: [box(0, -0.2, 0.96, 0.5, 0.08, "#17233b")],
  },

  // ---- inertial / compass / position -------------------------------------------
  imu: {
    family: "imu-chip", variant: "chip-corner-dot", organ: "black chip + corner dot, square board",
    board: "rect", boardColor: "#4a2d82",
    tops: [box(0, -0.1, 0.52, 0.52, 0.18, DARK), cyl(-0.18, -0.28, 0.06, 0.22, "#ffd60a")],
  },
  mpu6050: {
    family: "imu-chip", variant: "chip-crystal-wide", organ: "wide board, chip left + silver crystal oval right",
    board: "wide", boardColor: "#4a2d82",
    tops: [box(-0.26, -0.1, 0.48, 0.48, 0.18, DARK), cyl(0.36, -0.08, 0.14, 0.14, SILVER, true)],
  },
  compass_hmc5883l: {
    family: "compass-chip", variant: "chip-north-notch", organ: "chip centre with a north notch arrow",
    board: "rect", boardColor: "#2456c8",
    tops: [box(0, 0.02, 0.46, 0.46, 0.18, DARK), { kind: "cone", x: 0, z: -0.42, r: 0.14, h: 0.14, color: "#ff5a76" }],
  },
  accel_adxl345: {
    family: "accel-chip", variant: "narrow-chip-ticks", organ: "narrow board, chip right + three axis ticks",
    board: "narrow", boardColor: "#2456c8",
    tops: [box(0.14, -0.1, 0.44, 0.44, 0.18, DARK), box(-0.36, -0.1, 0.1, 0.5, 0.08, "#e63946")],
  },
  gps_module: {
    family: "gps-patch", variant: "ceramic-patch-centre", organ: "ceramic patch square centre + shield can",
    board: "rect", boardColor: "#1450a0",
    tops: [box(-0.14, -0.14, 0.52, 0.52, 0.22, "#d9c9a3"), box(0.4, 0.18, 0.34, 0.3, 0.18, SILVER)],
  },
  gps_neo6m: {
    family: "gps-patch", variant: "patch-offset-battery", organ: "patch offset left + round backup battery right",
    board: "wide", boardColor: "#1d4e89",
    tops: [box(-0.3, -0.12, 0.5, 0.5, 0.22, "#d9c9a3"), cyl(0.4, 0.12, 0.18, 0.16, SILVER, true)],
  },

  // ---- identity / health ---------------------------------------------------------
  rfid_rc522: {
    family: "rfid-loop", variant: "square-antenna-loop", organ: "square board with concentric antenna loop traces",
    board: "wide", boardColor: "#1450a0",
    tops: [ring(-0.16, -0.06, 0.42, 0.08, COPPER), ring(-0.16, -0.06, 0.3, 0.1, COPPER),
      box(0.52, 0.14, 0.3, 0.3, 0.16, DARK)],
  },
  fingerprint_sensor: {
    family: "fingerprint-ridges", variant: "ridged-square", organ: "ridged square fingerprint window",
    board: "rect", boardColor: "#232833",
    tops: [box(0, -0.14, 0.62, 0.62, 0.24, "#101418"), ring(0, -0.14, 0.2, 0.28, "#46536e")],
  },
  pulse_sensor: {
    family: "pulse-pad", variant: "round-pad-twin-dots", organ: "round pad with twin LED dots below",
    board: "round", boardColor: "#232833",
    tops: [disc(0, -0.14, 0.34, 0.12, "#101418"), cyl(-0.2, 0.3, 0.08, 0.14, "#22e06c"),
      cyl(0.2, 0.3, 0.08, 0.14, "#ff2d20")],
  },
  max30102_spo2: {
    family: "spo2-pad", variant: "rect-pad-offset-dots", organ: "rectangular optical pad, dots offset right",
    board: "rect", boardColor: "#232833",
    tops: [box(-0.12, -0.1, 0.56, 0.52, 0.18, "#101418"), cyl(0.38, -0.24, 0.08, 0.14, "#ff2d20"),
      cyl(0.38, 0.08, 0.08, 0.14, "#ff5a76")],
  },
  ecg_ad8232: {
    family: "ecg-snaps", variant: "three-snap-studs", organ: "board with three round electrode snap studs",
    board: "wide", boardColor: "#a41623",
    tops: [cyl(-0.44, -0.16, 0.14, 0.18, SILVER, true), cyl(0, -0.24, 0.14, 0.18, SILVER, true),
      cyl(0.44, -0.16, 0.14, 0.18, SILVER, true)],
  },
  gsr_sensor: {
    family: "gsr-pads", variant: "twin-oval-pads", organ: "twin oval finger pads side by side",
    board: "rect", boardColor: "#14666b",
    tops: [disc(-0.26, -0.14, 0.2, 0.1, GOLD, true), disc(0.26, -0.14, 0.2, 0.1, GOLD, true)],
  },

  // ---- weight / force / flex / touch / current -----------------------------------
  load_cell_hx711: {
    family: "load-bar", variant: "long-holed-bar", organ: "long aluminium bar with holes at both ends",
    board: "bar", boardColor: "#c8ccd4",
    tops: [box(0, -0.06, 1.5, 0.34, 0.3, "#c8ccd4"), cyl(-0.6, -0.06, 0.09, 0.34, DARK),
      cyl(0.6, -0.06, 0.09, 0.34, DARK), box(0.52, 0.32, 0.44, 0.3, 0.14, "#14666b")],
  },
  force_sensor_fsr: {
    family: "fsr-pad", variant: "round-pad-tail", organ: "round sensing pad with a flat tail",
    board: "none",
    tops: [disc(0, -0.22, 0.36, 0.08, "#39415a"), ring(0, -0.22, 0.24, 0.12, "#8a8d91"),
      box(0, 0.34, 0.3, 0.44, 0.06, "#39415a")],
  },
  flex_sensor: {
    family: "flex-strip", variant: "bend-strip-lines", organ: "long bend strip with cross lines",
    board: "strip", boardColor: "#d9c9a3",
    tops: [box(0, -0.1, 0.44, 0.86, 0.08, "#e8cf9e")],
  },
  touch_sensor: {
    family: "touch-ring", variant: "empty-ring-red", organ: "empty gold ring on a red square",
    board: "rect", boardColor: "#a41623",
    tops: [ring(0, -0.12, 0.3, 0.08, GOLD)],
  },
  ttp223_touch: {
    family: "touch-ring", variant: "small-ring-notch", organ: "smaller ring, corner notch, narrow board",
    board: "narrow", boardColor: "#a41623",
    tops: [ring(-0.06, -0.16, 0.22, 0.08, GOLD), box(0.34, 0.28, 0.18, 0.18, 0.12, DARK)],
  },
  capacitive_button: {
    family: "touch-ring", variant: "solid-disc-ring", organ: "solid gold disc inside a ring",
    board: "rect", boardColor: "#2456c8",
    tops: [disc(0, -0.12, 0.26, 0.1, GOLD, true), ring(0, -0.12, 0.36, 0.08, "#102a5c")],
  },
  current_sensor: {
    family: "current-cring", variant: "see-through-c-ring", organ: "see-through C-ring the wire passes through",
    board: "wide", boardColor: "#7a1e2b",
    tops: [ring(-0.18, -0.1, 0.34, 0.3, "#232833"), box(0.44, 0.16, 0.36, 0.28, 0.16, DARK)],
  },
  ina219_current: {
    family: "terminal-pair", variant: "twin-screw-terminals", organ: "twin screw terminal blocks on top edge",
    board: "rect", boardColor: "#2456c8",
    tops: [box(-0.3, -0.3, 0.34, 0.3, 0.34, "#14666b"), box(0.3, -0.3, 0.34, 0.3, 0.34, "#14666b"),
      box(0, 0.2, 0.4, 0.3, 0.16, DARK)],
  },
  ads1115_adc: {
    family: "adc-pads", variant: "chip-4-pads", organ: "chip with a row of 4 input pads",
    board: "rect", boardColor: "#2456c8",
    tops: [box(0, -0.2, 0.5, 0.4, 0.18, DARK),
      disc(-0.36, 0.26, 0.08, 0.08, GOLD, true), disc(-0.12, 0.26, 0.08, 0.08, GOLD, true),
      disc(0.12, 0.26, 0.08, 0.08, GOLD, true), disc(0.36, 0.26, 0.08, 0.08, GOLD, true)],
  },
  dac_mcp4725: {
    family: "dac-pad", variant: "chip-1-pad-notch", organ: "chip with one output pad + edge notch",
    board: "narrow", boardColor: "#4a2d82",
    tops: [box(-0.08, -0.16, 0.44, 0.44, 0.18, DARK), disc(0.3, 0.26, 0.11, 0.08, GOLD, true)],
  },
  // ---- sibling separators: same real package, different organ ----
  opamp_lm358: { family: "dip-notch", variant: "opamp-twin-triangle", organ: "DIP chip with twin amplifier marks", board: "none",
    tops: [box(0, 0, 0.62, 0.5, 0.22, DARK), disc(-0.16, -0.08, 0.07, 0.26, "#f2f0e9"), disc(0.16, 0.1, 0.07, 0.26, "#f2f0e9")] },
  timer_ne555: { family: "dip-notch", variant: "timer-single-dot", organ: "DIP chip with one pin-1 dot", board: "none",
    tops: [box(0, 0, 0.62, 0.5, 0.22, DARK), disc(-0.2, -0.14, 0.08, 0.26, "#f2f0e9")] },
  buck_lm2596: { family: "converter-coil", variant: "buck-big-coil", organ: "big toroidal coil + two tall capacitors (step-down)", board: "rect", boardColor: "#2456c8",
    tops: [ring(-0.28, -0.12, 0.3, 0.34, "#b87333"), cyl(0.34, -0.24, 0.16, 0.44, "#232833"), cyl(0.34, 0.16, 0.16, 0.44, "#232833")] },
  boost_mt3608: { family: "converter-coil", variant: "boost-small-coil-diode", organ: "small coil + diode bar + one capacitor (step-up)", board: "rect", boardColor: "#1d7a3a",
    tops: [ring(-0.34, -0.16, 0.2, 0.26, "#b87333"), box(0.05, -0.2, 0.34, 0.16, 0.2, DARK), cyl(0.42, 0.08, 0.14, 0.36, "#232833")] },
  lora_module: { family: "radio-antenna", variant: "lora-coil-spring", organ: "small coil-spring antenna on shield can", board: "rect", boardColor: "#1d7a3a",
    tops: [box(0, 0.08, 0.72, 0.5, 0.18, "#c8ccd4"), ring(-0.42, -0.34, 0.13, 0.3, "#b87333"), ring(-0.42, -0.34, 0.08, 0.42, "#b87333")] },
  gsm_module: { family: "radio-antenna", variant: "gsm-sim-slot", organ: "wide shield can + SIM slot + stub antenna", board: "wide", boardColor: "#7a1e2b",
    tops: [box(-0.18, -0.05, 0.78, 0.56, 0.2, "#c8ccd4"), box(0.44, 0.12, 0.3, 0.42, 0.12, DARK), cyl(0.52, -0.34, 0.07, 0.5, DARK)] },
  motor_driver_l298n: { family: "driver-heatsink", variant: "l298n-tall-fins", organ: "tall finned heatsink + screw terminals", board: "rect", boardColor: "#c62828",
    tops: [box(0, -0.18, 0.9, 0.34, 0.62, "#8a8d91"), box(-0.42, 0.26, 0.3, 0.26, 0.3, "#14666b"), box(0.42, 0.26, 0.3, 0.26, 0.3, "#14666b")] },
  motor_driver_a4988: { family: "driver-heatsink", variant: "a4988-carrier-pot", organ: "small carrier chip + trim potentiometer", board: "rect", boardColor: "#4a2d82",
    tops: [box(-0.14, -0.08, 0.52, 0.52, 0.18, DARK), cyl(0.42, -0.3, 0.13, 0.22, "#c8ccd4"), disc(0.42, 0.22, 0.09, 0.1, GOLD, true)] },
  water_pump_12v: { family: "pump-ports", variant: "water-barbed-pair", organ: "pump body with twin barbed hose ports", board: "none",
    tops: [cyl(0, 0.05, 0.42, 0.5, "#2456c8"), cyl(-0.3, -0.42, 0.11, 0.34, "#f2f0e9"), cyl(0.3, -0.42, 0.11, 0.34, "#f2f0e9")] },
  air_pump: { family: "pump-ports", variant: "air-diaphragm-single", organ: "diaphragm pump with single round air port", board: "none",
    tops: [box(0, 0.08, 0.78, 0.6, 0.44, "#e8a100"), cyl(0, -0.42, 0.14, 0.3, "#8a8d91")] },
  tmp36_temp: { family: "to92-tab", variant: "tmp36-flat-face", organ: "TO-92 with wide flat sensing face", board: "none",
    tops: [box(0, -0.08, 0.56, 0.34, 0.5, DARK)] },
  transistor_bc547: { family: "to92-tab", variant: "bc547-round-back", organ: "TO-92 round back, flat front", board: "none",
    tops: [cyl(0, -0.1, 0.26, 0.52, DARK), box(0, 0.08, 0.52, 0.18, 0.52, DARK)] },
  mosfet_2n7000: { family: "to92-tab", variant: "2n7000-notch", organ: "TO-92 with gate notch mark", board: "none",
    tops: [cyl(0, -0.1, 0.26, 0.52, "#232833"), disc(0, -0.1, 0.09, 0.56, GOLD, true)] },
  transistor_tip120: { family: "to220-tab", variant: "tip120-holed-tab", organ: "TO-220 with holed metal tab", board: "none",
    tops: [box(0, 0.12, 0.58, 0.4, 0.5, DARK), box(0, -0.34, 0.5, 0.24, 0.14, "#c8ccd4"), disc(0, -0.34, 0.09, 0.18, "#46536e", true)] },
  regulator_ams1117_33: { family: "to220-tab", variant: "ams1117-small-tab", organ: "small-tab regulator, no mounting hole", board: "none",
    tops: [box(0, 0.1, 0.52, 0.38, 0.42, DARK), box(0, -0.26, 0.34, 0.16, 0.12, "#c8ccd4")] },
  diode_1n4148: { family: "axial-diode", variant: "glass-orange", organ: "small orange glass axial diode", board: "none",
    tops: [cyl(0, 0, 0.16, 0.3, "#e07b2a")] },
  diode_zener_5v1: { family: "axial-diode", variant: "black-band", organ: "black axial diode with silver cathode band", board: "none",
    tops: [cyl(-0.08, 0, 0.19, 0.34, DARK), disc(0.22, 0, 0.19, 0.36, "#c8ccd4", true)] },
  optocoupler_pc817: { family: "dip-notch", variant: "opto-window", organ: "DIP with isolation window slot", board: "none",
    tops: [box(0, 0, 0.72, 0.5, 0.24, DARK), box(0, 0, 0.14, 0.54, 0.28, "#f2f0e9")] },
  ic_74hc04_not: { family: "dip-notch", variant: "logic-end-notch", organ: "logic DIP with end notch", board: "none",
    tops: [box(0.06, 0, 0.72, 0.5, 0.22, DARK), disc(-0.38, 0, 0.14, 0.24, "#f2f0e9")] },
  eeprom_at24c32: { family: "dip-notch", variant: "eeprom-corner-dot", organ: "memory DIP with corner dot + centre stripe", board: "none",
    tops: [box(0, 0, 0.72, 0.5, 0.22, "#232833"), disc(-0.26, -0.14, 0.07, 0.26, "#f2f0e9"), box(0.1, 0, 0.4, 0.1, 0.25, "#46536e")] },
  ic_74hc165: { family: "dip-wide", variant: "shift-in-arrow", organ: "wide DIP, arrow toward pin 1", board: "none",
    tops: [box(0, 0, 0.95, 0.56, 0.22, DARK), cone(-0.34, 0, 0.13, 0.26, "#f2f0e9")] },
  ic_74hc08_and: { family: "dip-wide", variant: "and-gate-d", organ: "wide DIP with D-shaped gate mark", board: "none",
    tops: [box(0, 0, 0.95, 0.56, 0.22, DARK), disc(0, 0, 0.18, 0.26, "#f2f0e9"), box(-0.16, 0, 0.1, 0.36, 0.26, "#f2f0e9")] },
  ic_cd4017_counter: { family: "dip-wide", variant: "counter-ten-dots", organ: "wide DIP with row of ten count dots", board: "none",
    tops: [box(0, 0, 0.95, 0.56, 0.22, "#232833"),
      ...Array.from({ length: 5 }, (_, i) => disc(-0.36 + i * 0.18, -0.12, 0.045, 0.26, "#ffd60a")),
      ...Array.from({ length: 5 }, (_, i) => disc(-0.36 + i * 0.18, 0.12, 0.045, 0.26, "#ffd60a"))] },
};

export function signatureOf(type: CompType): PartSignature | null {
  return SIGNATURES[type] ?? null;
}

/** Silhouette identity ignoring all printed text: signature family+variant
 *  when the part has one, else its shape archetype + footprint. Two parts
 *  with the same key are honest same-silhouette look-alikes. */
export function silhouetteKey(type: CompType, shape: string): string {
  const sig = SIGNATURES[type];
  if (sig) return `${sig.family}/${sig.variant}`;
  const meta = COMP_META[type];
  return `${shape}:${meta.w}x${meta.d}`;
}
