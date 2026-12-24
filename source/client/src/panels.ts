// KRIYAAVID Circuit Lab — safer student panel logic (#63 / #44 / #48)
// and the circuit teaching check. Ported 2026-12-19 from the frozen
// final-build-fast/app safer modules (safer-smart-parking.js,
// safer-line-follower.js, safer-plant-watering.js, validator-panel.js).
// Pure, deterministic, no network, no student data. Illustrative only.
//
// Safety rules that must not weaken:
//  #63 no-echo / invalid = UNKNOWN, never FREE; gate CLOSED + inhibited;
//      opens only known-free + vehicle waiting + single-use token after
//      3 held readings; dropping to UNKNOWN is immediate.
//  #44 line lost = STOP, PWM 0/0, fault; broken sensor = FAULT — STOP;
//      both sensors dark = junction, slow straight.
//  #48 starts OFF; dry <30% starts, wet >=55% stops, 10s max cutoff,
//      60s cooldown after max/manual/wet stop that toggling cannot evade;
//      invalid sensor / tank unknown = OFF + FAULT; simulated clock only.

export const RUNNABLE = new Set([44, 48, 63]);

const HELD_IDS: Record<number, { id: string; fn: string }> = {
  1: { id: "breadboard-intro", fn: "breadboardIntro" },
  2: { id: "glowing-eyes", fn: "glowingEyes" },
  4: { id: "torch", fn: "torch" },
  5: { id: "doorbell", fn: "doorbell" },
  6: { id: "blinking-code", fn: "blinkingCode" },
  14: { id: "photo-sensitive", fn: "photoSensitiveLight" },
  15: { id: "intro-sensors", fn: "introSensors" },
  16: { id: "soil-moisture", fn: "soilMoisture" },
  18: { id: "smart-dustbin", fn: "smartDustbin" },
  22: { id: "height-measurement", fn: "heightMeasurement" },
  24: { id: "street-light", fn: "streetLight" },
  26: { id: "obstacle-alert", fn: "obstacleAlert" },
  30: { id: "temperature-monitor", fn: "temperatureMonitor" },
  32: { id: "emergency-alarm", fn: "emergencyAlarm" },
  33: { id: "night-light", fn: "nightLight" },
  34: { id: "motion-detection", fn: "motionDetection" },
  35: { id: "visitor-counter", fn: "visitorCounter" },
  40: { id: "distance-measurement", fn: "distanceMeasurement" },
};

/** Dispatch line shown beside the catalogue model status for every lesson. */
export function dispatchText(no: number): string {
  if (RUNNABLE.has(no)) {
    return `wired in this app via safer module (safer #${no} panel below)`;
  }
  const held = HELD_IDS[no];
  const blocker = held
    ? `BLOCKER: P0 #${no} (${held.id}) needs scenarios.js export ${held.fn}; scenarios.js was not found by relative path or global.`
    : `BLOCKER: P0 #${no} scenario not bundled.`;
  return `held in this app — ${blocker} Lesson is fully readable; no unsafe fallback is used.`;
}

// ---------------------------------------------------------------------------
// #63 Smart Parking
// ---------------------------------------------------------------------------

export type SlotState = "FREE" | "OCCUPIED" | "UNKNOWN";

export interface ParkingState {
  slot: SlotState;
  pending: SlotState | null;
  pendingCount: number;
  usedTokens: string[];
  episodeToken: string | null;
  readings: number;
}

export interface ParkingOutput {
  sign: "UNKNOWN" | "FULL" | "FREE: 1";
  slot: SlotState;
  quality: string;
  gateOpen: boolean;
  gateInhibited: boolean;
  gateReason: string;
  vehicleWaiting: boolean;
  buzzerOn: boolean;
  pendingCount: number;
}

export function parkingInitial(): ParkingState {
  return {
    slot: "UNKNOWN",
    pending: null,
    pendingCount: 0,
    usedTokens: [],
    episodeToken: null,
    readings: 0,
  };
}

const OCCUPIED_ENTER_CM = 30;
const OCCUPIED_EXIT_CM = 40;
const HOLD_SAMPLES = 3;
const GATE_OPEN_BELOW_CM = 30;

function classifySlot(distanceCm: number | null): { quality: string; candidate: SlotState | null } {
  if (distanceCm === null) return { quality: "no-echo", candidate: "UNKNOWN" };
  if (typeof distanceCm !== "number" || Number.isNaN(distanceCm)) {
    return { quality: "invalid", candidate: "UNKNOWN" };
  }
  if (!Number.isFinite(distanceCm)) return { quality: "no-echo", candidate: "UNKNOWN" };
  if (distanceCm < 2 || distanceCm > 400) return { quality: "out-of-range", candidate: "UNKNOWN" };
  if (distanceCm <= OCCUPIED_ENTER_CM) return { quality: "valid", candidate: "OCCUPIED" };
  if (distanceCm >= OCCUPIED_EXIT_CM) return { quality: "valid", candidate: "FREE" };
  return { quality: "valid", candidate: null }; // hysteresis band: hold known state
}

export function parkingStep(
  prev: ParkingState,
  input: { slotCm: number | null; gateCm: number; tokenId: string | null },
): { state: ParkingState; out: ParkingOutput } {
  const { quality, candidate } = classifySlot(input.slotCm);
  let slot = prev.slot;
  let pending = prev.pending;
  let pendingCount = prev.pendingCount;

  if (candidate === "UNKNOWN") {
    // Fail safe immediately: no hold delay on the way to UNKNOWN.
    slot = "UNKNOWN";
    pending = null;
    pendingCount = 0;
  } else if (candidate === null) {
    // Hysteresis band proves nothing from UNKNOWN; cancels pending progress.
    pending = null;
    pendingCount = 0;
  } else if (candidate === slot) {
    pending = null;
    pendingCount = 0;
  } else {
    if (pending === candidate) pendingCount += 1;
    else {
      pending = candidate;
      pendingCount = 1;
    }
    if (pendingCount >= HOLD_SAMPLES) {
      slot = candidate;
      pending = null;
      pendingCount = 0;
    }
  }

  const gateKnown =
    typeof input.gateCm === "number" &&
    Number.isFinite(input.gateCm) &&
    input.gateCm >= 2 &&
    input.gateCm <= 400;
  const vehicleWaiting = gateKnown && input.gateCm < GATE_OPEN_BELOW_CM;
  const tokenKey = input.tokenId;

  const usedTokens = [...prev.usedTokens];
  let episodeToken = prev.episodeToken;
  const canOpen =
    slot === "FREE" && gateKnown && vehicleWaiting && tokenKey !== null;

  // Token is consumed when the opening episode ends, for any reason.
  if (episodeToken !== null && !(canOpen && tokenKey === episodeToken)) {
    if (!usedTokens.includes(episodeToken)) usedTokens.push(episodeToken);
    episodeToken = null;
  }

  let gateOpen = false;
  let gateInhibited = true;
  let gateReason: string;
  if (canOpen && episodeToken === tokenKey) {
    gateOpen = true;
    gateInhibited = false;
    gateReason = "SLOT_FREE";
  } else if (canOpen && tokenKey !== null && !usedTokens.includes(tokenKey)) {
    episodeToken = tokenKey;
    gateOpen = true;
    gateInhibited = false;
    gateReason = "SLOT_FREE";
  } else if (slot === "UNKNOWN") {
    gateReason = "SLOT_UNKNOWN";
  } else if (!gateKnown) {
    gateReason = "GATE_SENSOR_UNKNOWN";
  } else if (slot === "OCCUPIED") {
    // Known FULL is a normal closed gate, not a fault inhibition.
    gateInhibited = false;
    gateReason = "FULL";
  } else if (!vehicleWaiting) {
    gateReason = "NO_VEHICLE";
  } else if (tokenKey === null) {
    gateReason = "TOKEN_REQUIRED";
  } else {
    gateReason = "TOKEN_USED";
  }

  const sign = slot === "UNKNOWN" ? "UNKNOWN" : slot === "FREE" ? "FREE: 1" : "FULL";
  return {
    state: {
      slot,
      pending,
      pendingCount,
      usedTokens,
      episodeToken,
      readings: prev.readings + 1,
    },
    out: {
      sign,
      slot,
      quality,
      gateOpen,
      gateInhibited,
      gateReason,
      vehicleWaiting,
      buzzerOn: vehicleWaiting && !gateOpen,
      pendingCount,
    },
  };
}

// ---------------------------------------------------------------------------
// #44 Line Follower
// ---------------------------------------------------------------------------

export interface LineOutput {
  mode: "tracking" | "junction" | "line-lost-stop" | "fault-stop";
  sign: string;
  fault: boolean;
  error: number;
  leftOnLine: boolean;
  rightOnLine: boolean;
  leftPwm: number;
  rightPwm: number;
  steering: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Reflectance 0..1 per sensor (low = black line). Invalid input fails closed. */
export function lineStep(leftReflectance: unknown, rightReflectance: unknown): LineOutput {
  // Reflectance is a physical 0..1 quantity: out-of-range readings are
  // a sensor fault, not "very dark" — fail closed and stop.
  const valid = (v: unknown): v is number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;
  if (!valid(leftReflectance) || !valid(rightReflectance)) {
    return {
      mode: "fault-stop",
      sign: "FAULT — STOP",
      fault: true,
      error: 0,
      leftOnLine: false,
      rightOnLine: false,
      leftPwm: 0,
      rightPwm: 0,
      steering: "stopped",
    };
  }
  const leftR = clamp(leftReflectance, 0, 1);
  const rightR = clamp(rightReflectance, 0, 1);
  const darknessLeft = 1 - leftR;
  const darknessRight = 1 - rightR;
  // Reflectance at or below 50% (darkness >= 0.5) counts as on the black line.
  const leftOnLine = darknessLeft >= 0.5;
  const rightOnLine = darknessRight >= 0.5;
  const error = Math.round((darknessRight - darknessLeft) * 100) / 100;
  const basePwm = 160;
  const kp = 120;

  if (leftOnLine && rightOnLine) {
    const pwm = Math.round(basePwm * 0.6); // junction: slow straight (96/96)
    return {
      mode: "junction",
      sign: "JUNCTION — SLOW",
      fault: false,
      error,
      leftOnLine,
      rightOnLine,
      leftPwm: pwm,
      rightPwm: pwm,
      steering: "straight",
    };
  }
  if (!leftOnLine && !rightOnLine) {
    return {
      mode: "line-lost-stop",
      sign: "LINE LOST — STOP",
      fault: true,
      error,
      leftOnLine,
      rightOnLine,
      leftPwm: 0,
      rightPwm: 0,
      steering: "stopped",
    };
  }
  const correction = kp * (darknessRight - darknessLeft);
  const leftPwm = Math.round(clamp(basePwm + correction, 0, 255));
  const rightPwm = Math.round(clamp(basePwm - correction, 0, 255));
  return {
    mode: "tracking",
    sign: "TRACKING",
    fault: false,
    error,
    leftOnLine,
    rightOnLine,
    leftPwm,
    rightPwm,
    steering: leftPwm > rightPwm ? "right" : rightPwm > leftPwm ? "left" : "straight",
  };
}

export const LINE_PRESETS: Array<{ key: string; label: string; left: number; right: number }> = [
  { key: "both", label: "Both on line", left: 10, right: 10 },
  { key: "left", label: "Line left", left: 10, right: 90 },
  { key: "right", label: "Line right", left: 90, right: 10 },
  { key: "edge", label: "Line edge", left: 45, right: 55 },
  { key: "junction", label: "Junction", left: 5, right: 5 },
  { key: "lost", label: "Line lost", left: 90, right: 90 },
];

// ---------------------------------------------------------------------------
// #48 Plant Watering (simulated clock — time advances only via buttons)
// ---------------------------------------------------------------------------

export type PumpOverride = "auto" | "on" | "off";

export interface PumpState {
  pumpOn: boolean;
  pumpStartedMs: number | null;
  cooldownUntilMs: number | null;
  cycleCount: number;
  totalRunMs: number;
  lastTickMs: number | null;
}

export interface PumpOutput {
  pumpOn: boolean;
  status: "ON" | "OFF" | "COOLDOWN" | "FAULT";
  reason: string;
  fault: boolean;
  moisturePct: number | null;
  tankLevelPct: number | null;
  cooldownRemainingMs: number;
  runElapsedMs: number;
  cycleCount: number;
}

export const PUMP = {
  dryStartBelowPct: 30,
  wetStopAtPct: 55,
  maxRunMs: 10000,
  cooldownMs: 60000,
  tankMinPct: 10,
} as const;

export function pumpInitial(): PumpState {
  return {
    pumpOn: false,
    pumpStartedMs: null,
    cooldownUntilMs: null,
    cycleCount: 0,
    totalRunMs: 0,
    lastTickMs: null,
  };
}

const isPct = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100;

export function pumpStep(
  prev: PumpState,
  input: {
    moisturePct: number | null;
    tankLevelPct: number | null;
    manualOverride: PumpOverride;
    nowMs: number;
  },
): { state: PumpState; out: PumpOutput } {
  const nowMs = input.nowMs;
  const sensorValid = isPct(input.moisturePct);
  const moisturePct = sensorValid ? (input.moisturePct as number) : null;
  const tankValid = isPct(input.tankLevelPct);
  const tankLevelPct = tankValid ? (input.tankLevelPct as number) : null;
  const tankEmpty = tankValid && (tankLevelPct as number) <= PUMP.tankMinPct;

  let pumpOn = prev.pumpOn;
  let pumpStartedMs = prev.pumpStartedMs;
  let cooldownUntilMs = prev.cooldownUntilMs;
  let cycleCount = prev.cycleCount;
  let totalRunMs = prev.totalRunMs;
  const wasOn = pumpOn;
  const clockRollback = prev.lastTickMs !== null && nowMs < prev.lastTickMs;
  const stateInvalid =
    pumpOn &&
    (pumpStartedMs === null ||
      prev.lastTickMs === null ||
      pumpStartedMs > nowMs ||
      clockRollback ||
      (cooldownUntilMs !== null && nowMs < cooldownUntilMs));
  if (pumpOn && !stateInvalid && prev.lastTickMs !== null && nowMs > prev.lastTickMs) {
    totalRunMs += Math.min(nowMs - prev.lastTickMs, PUMP.maxRunMs);
  }

  let reason: string;
  let fault = false;
  const stopWithCooldown = () => {
    pumpOn = false;
    pumpStartedMs = null;
    cooldownUntilMs = nowMs + PUMP.cooldownMs;
  };

  if (input.manualOverride === "off") {
    // Always wins instantly; stopping a running pump still starts cooldown.
    if (wasOn) stopWithCooldown();
    else {
      pumpOn = false;
      pumpStartedMs = null;
    }
    reason = "manual-off";
  } else if (!sensorValid) {
    if (wasOn) stopWithCooldown();
    else {
      pumpOn = false;
      pumpStartedMs = null;
    }
    reason = "sensor-invalid";
    fault = true;
  } else if (!tankValid) {
    if (wasOn) stopWithCooldown();
    else {
      pumpOn = false;
      pumpStartedMs = null;
    }
    reason = "tank-unknown"; // never assumed full
    fault = true;
  } else if (tankEmpty) {
    if (wasOn) stopWithCooldown();
    else {
      pumpOn = false;
      pumpStartedMs = null;
    }
    reason = "tank-empty";
    fault = true;
  } else if (stateInvalid || clockRollback) {
    stopWithCooldown();
    reason = "state-invalid";
    fault = true;
  } else if (pumpOn && pumpStartedMs !== null && nowMs - pumpStartedMs >= PUMP.maxRunMs) {
    stopWithCooldown();
    reason = "max-run-cutoff";
    fault = true;
  } else if (pumpOn && (moisturePct as number) >= PUMP.wetStopAtPct) {
    stopWithCooldown();
    reason = "moisture-reached";
  } else if (pumpOn) {
    reason = input.manualOverride === "on" ? "manual-on" : "watering";
  } else if (cooldownUntilMs !== null && nowMs < cooldownUntilMs) {
    reason = "cooldown"; // blocks auto AND manual-on; toggling cannot evade
  } else if (input.manualOverride === "on" && (moisturePct as number) >= PUMP.wetStopAtPct) {
    reason = "manual-on-denied-wet";
  } else if (input.manualOverride === "on") {
    pumpOn = true;
    pumpStartedMs = nowMs;
    cycleCount += 1;
    reason = "manual-on";
  } else if ((moisturePct as number) < PUMP.dryStartBelowPct) {
    pumpOn = true;
    pumpStartedMs = nowMs;
    cycleCount += 1;
    reason = "started-dry-soil";
  } else {
    reason = "moisture-ok";
  }

  const inCooldown = cooldownUntilMs !== null && nowMs < cooldownUntilMs;
  const status = fault ? "FAULT" : pumpOn ? "ON" : inCooldown ? "COOLDOWN" : "OFF";
  return {
    state: {
      pumpOn,
      pumpStartedMs,
      cooldownUntilMs,
      cycleCount,
      totalRunMs,
      lastTickMs: nowMs,
    },
    out: {
      pumpOn,
      status,
      reason,
      fault,
      moisturePct,
      tankLevelPct,
      cooldownRemainingMs: inCooldown ? (cooldownUntilMs as number) - nowMs : 0,
      runElapsedMs: pumpOn && pumpStartedMs !== null ? nowMs - pumpStartedMs : 0,
      cycleCount,
    },
  };
}

// ---------------------------------------------------------------------------
// Circuit teaching check (preset examples only — never a safety certification)
// ---------------------------------------------------------------------------

export interface ValidatorResult {
  sign: string;
  readout: string;
  ok: boolean;
}

export const VALIDATOR_PRESETS: Array<{ key: string; label: string }> = [
  { key: "good", label: "Plant watering example" },
  { key: "led", label: "LED, no resistor" },
  { key: "pump", label: "Pump from logic pin" },
  { key: "short", label: "5V straight to GND" },
];

export function validatorRun(key: string): ValidatorResult {
  switch (key) {
    case "good":
      return {
        ok: true,
        sign: "NO FAULTS FOUND — TEACHER STILL CHECKS",
        readout:
          "Plant watering example (#48): no wiring faults found by the teaching check " +
          "(4 components, 9 wires). This is not a safety certification — teacher verifies " +
          "real wiring before power.",
      };
    case "led":
      return {
        ok: false,
        sign: "FAULT FOUND — DO NOT POWER",
        readout:
          "LED with no resistor: KV-CKT-E14 LED \"led\" (anode_plus) has no series resistor. " +
          "An LED needs a resistor in series to limit its current. Add a resistor in the " +
          "anode or cathode leg. Teaching check only — teacher verifies real wiring.",
      };
    case "pump":
      return {
        ok: false,
        sign: "FAULT FOUND — DO NOT POWER",
        readout:
          "Pump powered from a logic pin: KV-CKT-E16 Pump \"pump\" is powered or returned through a controller pin (PUMP+ leg). " +
          "Never power a pump directly from a GPIO pin. Switch it with a relay or driver " +
          "and a suitable supply. Teaching check only — teacher verifies real wiring.",
      };
    case "short":
      return {
        ok: false,
        sign: "FAULT FOUND — DO NOT POWER",
        readout:
          "5V wired straight to GND: KV-CKT-E12 Power (uno.5V) is wired to ground (uno.GND). Power is " +
          "wired straight to ground — that is a short circuit. Remove that wire and check " +
          "the red and black rails. Teaching check only — teacher verifies real wiring.",
      };
    default:
      return {
        ok: false,
        sign: "CHECK UNAVAILABLE — DO NOT POWER",
        readout:
          "Teaching check unavailable. Teacher must check wiring; do not power the circuit.",
      };
  }
}
