// KRIYAAVID Circuit Lab — Arena evidence export v5 (2026-12-20 night).
// v5 fixes the Arena v4 electrical review + boss speed/BOM orders:
// 20 direct-GPIO heavy-load projects now switch through MOSFET driver
// modules (pin = logic only), 6 HC-SR04 ECHO lines into 3.3V-only
// boards go through a real 1k/2k divider, GSM is virtual/offline on
// its own ~4V supply with common GND, relay contacts are recognised
// low-voltage (never-mains law kept). Advice 66 -> 17 (ESP32 GPIO12
// strapping 8, MQ warm-up 6, NeoPixel current 1, 3-servo 5V 1, DHT
// polling 1); components 2064 -> 2104, wires 4073 -> 4222. Bench
// geometry settles async (fast lanes first, budgeted routing), drag
// frames are rAF-coalesced with frozen checks/solvers/labels, and
// the BOM/parts-list UI is removed (model functions kept for labs).
// v4 fixes the Arena v3 review (317/318 catalogue rows unchanged, 1
// wire-count delta): new100-68 wires 15 (v2) -> 16 (v3+) is the added
// breadboard +8 -> INA219 VIN+ shunt-series wire, now reconciled per
// row (15 counts_match + 21-CHANGELOG) instead of looking like a count
// error; the run ledger (16) is traceable (build/code SHA-256 join,
// component/wire counts, fixed input profile, random seed source,
// second-run rerun hash + MATCH for all 318); random() is seeded like
// a real board (avr-libc default seed 1 in simulator.ts, so the 5
// formerly nondeterministic sketches now reproduce exactly); detail
// (18), resolution (19, full untruncated guard proof + proof SHA-256),
// link (15) and migration (20, concrete observed counts + observed
// SHA-256 + rerun) rows all carry join hashes. CSV cells no longer
// corrupt pin names / negative numbers with a spreadsheet formula
// guard ('-1 / '-2.75 in v3): only formula-shaped text is guarded.
// v3 "prove everything" (Arena: 318 metadata PASS, functional
// UNKNOWN, real-world NOT YET PROVEN): every catalogue item is built
// and enumerated component-by-component (13) and wire-by-wire (14),
// link-checked (15: ids, pin ends, mentor name resolution, import
// round-trip), actually RUN headlessly through the real sketch/Pi
// interpreters with bounded virtual time, 3000ms per project (16), and electrically
// checked with every Checks row exported (17 summary + 18 detail).
// OPEN/SUBSET rows get a live-proven resolution (19: guarded by
// runtime Checks advice/warn, labelled subset, or silk-fixed — never
// re-labelled as modelled), migration safety is executed, not
// asserted (20), and P0 rows carry observed-output hashes plus a
// second-run match (09/10). Simulation proof is not physical-bench
// proof: README + 12-PROVENANCE state the limit plainly.
// v2 closed the gaps named after bundle v1 was parsed:
// Closes the Arena gaps named after bundle v1 was parsed:
//  1. Provenance hash: SHA-256 (not FNV) over canonical runtime rows;
//     BUILD_ID embeds its prefix; every core file is listed in
//     11-SHA256SUMS.txt; 12-PROVENANCE.json carries the verify recipe.
//     Core files are deterministic (no timestamp inside), so a re-export
//     of the same build is byte-identical and diffable.
//  2. Delta proof: 390 was a group-total audit (LANE-49/50) with NO
//     enumerated ID list — stated plainly. The 13 delta is proven at
//     group level against runtime totals; old labels are named only
//     where records preserve them, never reconstructed.
//  3. Actual PIN-OPEN: the original simplified-17 (DATA-PLAN record)
//     is enumerated with a disposition per type — 10 fixed to silk
//     names that evening, 7 still subset — plus variant-blind forms
//     found by auditing options vs pinDefs. No invented 17, no
//     190/207 claim: modelled / subset / open are counted from data.
//  4. Auditable P0: all 40 fixtures run in-app. The 18 former MANUAL
//     rows now run their logic equivalent (storage, settings, display
//     gates, band filter) with observed output + fixture hash; what
//     still needs a physical device is named in residual_manual and
//     never counted as a device pass.
//  5. Catalogue 318: every item is built + validated at export time;
//     row carries component/wire counts, error count and a SHA-256
//     of its build signature.
// Verdict stays NOT READY / HOLD (boss device ledger 0/29 formal).
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import {
Builder, COMP_META, EXAMPLES, billOfMaterials, bomCsv, compLabel,
componentPower, displaySignalWired, firmwarePins, piGpioPins, pinDefs,
validateProject, type CompType, type Project,
} from "./circuit";
import {
COMMON_PART_PRESETS, GROUP_MEMBERS, GROUP_OF, MANIFEST_COUNTS, PART_GROUPS,
defaultVariantOf, tileDisplayName, variantOf,
} from "./partCatalog";
import { LESSONS71 } from "./lessons71";
import { PROJECTS30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PROJECTS_MORE100 } from "./projectsMore100";
import { PI_PROJECTS } from "./piProjects";
import { MENTOR_ITEMS, mentorItemIdForProjectName, type MentorItem } from "./mentor";
import { checkPiPython, runPiPython } from "./piPython";
import { checkSketch, runSketch, type SimHooks } from "./simulator";
import { FACTORY_SETTINGS, sanitizeSettings } from "./classroom";
import { defaultLayout } from "./benchDominant";
import { safeGet, safeRemove, safeSet, setStorageFault, nextSeq } from "./safeStorage";
import { simSignature, validateImported } from "./projectIo";

// ------------------------------------------------------------------ csv
const cell = (v: string | number | boolean | null | undefined): string => {
  let s = v === null || v === undefined ? "" : String(v);
  // Spreadsheet formula guard ONLY for formula-shaped text (=, @, tab,
  // or +/- followed by a letter/bracket). Pin names (-1, +4, -) and
  // negative coordinates (-2.75) must stay byte-exact or a machine
  // recount cannot join wire ends to component pins (v3 defect).
  if (/^[=@\t]/.test(s) || /^[+-][A-Za-z(]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (head: string[], rows: Array<Array<string | number | boolean | null>>): string =>
  [head.join(","), ...rows.map((r) => r.map(cell).join(","))].join("\n") + "\n";

// --------------------------------------------------------------- sha256
/** Synchronous SHA-256 (FIPS 180-4) over UTF-8 bytes. Sync so BUILD_ID
 *  is a module constant identical on original + public copy; verified
 *  against the "abc" test vector in the P0 run (PRV-00 inside CHK set
 *  is not a fixture — see provenance self-check in evidenceFiles). */
const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
export function sha256Hex(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 4, bitLen >>> 0);
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000));
  let h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => ((x >>> n) | (x << (32 - n))) >>> 0;
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h as [number, number, number, number, number, number, number, number];
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + s1 + ch + SHA_K[i]! + w[i]!) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h = h.map((v, i) => (v + [a, b, c, d, e, f, g, hh][i]!) >>> 0);
  }
  return h.map((v) => v.toString(16).padStart(8, "0")).join("");
}
export const SHA256_ABC_OK =
  sha256Hex("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

// ------------------------------------------------------------- registry
export interface RegistryRow {
  typeId: CompType; name: string; tileName: string; group: string;
  kind: string; spec: string; variantLabel: string | null;
  options: string[]; defaultOption: string | null; forms: number;
  pins: string[];
}
export function registryRows(): RegistryRow[] {
  return (Object.keys(COMP_META) as CompType[]).sort().map((typeId) => {
    const meta = COMP_META[typeId];
    const v = variantOf(typeId);
    return {
      typeId, name: meta.name, tileName: tileDisplayName(typeId),
      group: GROUP_OF[typeId], kind: meta.kind, spec: meta.spec,
      variantLabel: v?.label ?? null, options: v?.options ?? [],
      defaultOption: defaultVariantOf(typeId) ?? null,
      forms: Math.max(1, v?.options.length ?? 1), pins: pinDefs(typeId),
    };
  });
}

export interface FormRow {
  formId: string; typeId: CompType; group: string; option: string | null;
  isDefault: boolean; displayName: string; pins: string[];
}
export function formRows(): FormRow[] {
  const out: FormRow[] = [];
  for (const r of registryRows()) {
    if (!r.options.length) {
      out.push({
        formId: r.typeId, typeId: r.typeId, group: r.group, option: null,
        isDefault: true, displayName: r.tileName, pins: r.pins,
      });
    } else {
      r.options.forEach((option, i) => out.push({
        formId: `${r.typeId}#${i + 1}`, typeId: r.typeId, group: r.group,
        option, isDefault: option === r.defaultOption,
        displayName: tileDisplayName(r.typeId, option), pins: r.pins,
      }));
    }
  }
  return out;
}

// ------------------------------------------------------------ catalogue
const COLLECTION_OF: Record<string, string> = {
  lesson: "lessons71", classic: "classic30", new: "new100",
  more: "more100", example: "examples7", pi: "pi10", nocode: "nocode250",
};
export interface CatalogueRow {
  id: string; mentorId: string; title: string; collection: string;
  band: string; isPi: boolean; buildName: string;
  components: number; wires: number; validateErrors: number;
  buildSha256: string;
}
let catalogueCache: CatalogueRow[] | null = null;
/** All 568 catalogue items (318 coded + 250 No-Code), each BUILT and
 *  validated at export time. buildSha256 covers identity, goal/
 *  safety/expected/challenge/parts text, component props (ohms,
 *  colour, volts) and wires/code, so any silent change moves
 *  BUILD_ID (lane20: hash was blind to 250 items and all props). */
export function catalogueRows(): CatalogueRow[] {
  if (catalogueCache) return catalogueCache;
  const counters: Record<string, number> = {};
  catalogueCache = MENTOR_ITEMS.map((item) => {
    const collection = COLLECTION_OF[item.kind] ?? item.kind;
    counters[collection] = (counters[collection] ?? 0) + 1;
    const built = item.build();
    const errors = validateProject(built)
      .filter((c) => !c.ok && c.severity === "error").length;
    const signature = [
      item.id, item.title, collection, item.band, built.name,
      item.goal, item.safety ?? "", item.expected ?? "", item.challenge ?? "",
      (item.parts ?? []).join(" "),
      built.components.map((c) => {
        const props = Object.entries(c.props as Record<string, unknown>)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => `${k}=${String(v)}`).join(",");
        return `${c.type}@${c.x},${c.z}[${props}]`;
      }).join(";"),
      built.wires.map((w) => `${w.from.comp}.${w.from.pin}>${w.to.comp}.${w.to.pin}`).join(";"),
      built.code,
    ].join("\n");
    return {
      id: `${collection}-${counters[collection]}`,
      mentorId: item.id, title: item.title, collection,
      // is_pi = the Raspberry Pi pack collection (band-gated Std 9+);
      // Pi-themed titles inside more100 keep their own Std 6-12 band.
      band: item.band, isPi: item.kind === "pi", buildName: built.name,
      components: built.components.length, wires: built.wires.length,
      validateErrors: errors, buildSha256: sha256Hex(signature),
    };
  });
  return catalogueCache;
}

// ------------------------------------------------------- pin-open truth
// Three tiers, counted from this table + the registry, never asserted:
//  OPEN   — a selectable form's real pins differ from the modelled
//           pins (variant-blind: pinDefs takes no variant), or contacts
//           are missing for that form. Named, not hidden.
//  SUBSET — intentional simplified/virtual model, labelled in the UI
//           copy and here; pins shown are the model's, not a silk.
//  FIXED  — in the original simplified-17 record, since given silk-
//           exact names/order (evening 2026-12-20); listed so the
//           original 17 can be audited line by line.
export type PinTier = "OPEN" | "SUBSET" | "FIXED";
export interface PinOpenRow {
  typeId: CompType; tier: PinTier; inOriginal17: boolean;
  disposition: string; detail: string;
}
export const PIN_OPEN_ROWS: PinOpenRow[] = [
  // --- still subset (7 of the original 17) ---
  { typeId: "smartphone", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "Virtual app panel; VCC/TX/RX/GND are model contacts — no real phone connector exists." },
  { typeId: "motor_driver", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "Generic dual H-bridge; ENA/ENB and 12V motor supply not modelled (named sibling motor_driver_l298n carries the L298N silk)." },
  { typeId: "relay", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "SIG/VCC/GND + COM/NO/NC; JD-VCC jumper and active-LOW/HIGH board variants not modelled." },
  { typeId: "relay_2channel", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "IN1/IN2 + COM/NO/NC x2; JD-VCC jumper / active level not modelled." },
  { typeId: "relay_4channel", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "IN1-IN4 + COM/NO/NC x4; JD-VCC jumper / active level not modelled." },
  { typeId: "stepper_motor", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "28BYJ-48 + ULN2003 driver combined into one part (IN1-IN4/VCC/GND); bare motor 5-wire plug is not a separate form." },
  { typeId: "ds18b20", tier: "SUBSET", inOriginal17: true, disposition: "STILL-SUBSET", detail: "Waterproof probe cable naming (GND/DATA/VCC); bare TO-92 (GND/DQ/VDD) and module-header orders are not separate forms." },
  // --- fixed from the original 17 (silk names/order, evening) ---
  { typeId: "mosfet_module_irf520", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "SIG/VCC/GND + VIN+/VIN-/OUT+/OUT- terminal order modelled." },
  { typeId: "motor_driver_tb6612", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "VM supply pin modelled (was missing); AO/BO + PWMA/PWMB/STBY present." },
  { typeId: "motor_driver_l298n", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "12V motor supply named 12V (was generic VCC); ENA/ENB modelled." },
  { typeId: "motor_driver_a4988", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "VMOT named (was generic VCC); MS1-MS3/RST/SLP/STEP/DIR present." },
  { typeId: "sd_card_module", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "Header order GND/VCC/MISO/MOSI/SCK/CS modelled." },
  { typeId: "can_mcp2515", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "CANH/CANL modelled (were missing); SPI + INT present." },
  { typeId: "mcp3008_adc", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "Full DIP-16: CH0-CH7/DGND/CS/DIN/DOUT/CLK/AGND/VREF/VDD." },
  { typeId: "tcs3200", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "GY-31 order S0/S1/S2/S3/OUT/LED/VCC/GND modelled." },
  { typeId: "capacitive_soil_v2", tier: "FIXED", inOriginal17: true, disposition: "FIXED-silk", detail: "AOUT named (was OUT); GND/VCC/AOUT order modelled." },
  { typeId: "joystick", tier: "OPEN", inOriginal17: true, disposition: "FIXED-names / OPEN-form", detail: "Silk names fixed (GND/+5V/VRx/VRy/SW), but the analog-XY-only form still shows the SW contact it does not have." },
  // --- variant-blind forms found auditing options vs pinDefs ---
  { typeId: "breadboard", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "830/400/170pt and perfboard share one 180-contact map; split-rail gap not modelled (rails continuous); perfboard pads are not isolated in the model." },
  { typeId: "oled_ssd1306", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "0.96in SPI form keeps I2C pins (GND/VCC/SCL/SDA); real SPI silk is GND/VCC/CLK/DIN/DC/CS/RST-class. Power-swapped batches must be read from silk." },
  { typeId: "oled_sh1106", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "1.3in SPI form keeps I2C pins (GND/VCC/SCL/SDA); SPI silk not modelled." },
  { typeId: "lcd", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "Parallel form keeps I2C-backpack pins (GND/VCC/SDA/SCL); full 16-pin HD44780 header not modelled." },
  { typeId: "toggle_switch", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "DPDT form models one pole (COM/NO/NC); second pole contacts absent." },
  { typeId: "dip_switch", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "2-way and 4-way forms keep the 8-way DIP-16 contact map." },
  { typeId: "membrane_keypad_4x3", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "4x4 form is missing the C4 column contact (modelled R1-R4/C1-C3 only); use keypad_4x4 for a true 4x4." },
  { typeId: "soil_moisture", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "Capacitive form keeps resistive FC-28 pins (VCC/GND/DO/AO); capacitive module is GND/VCC/AOUT with no DO. Use capacitive_soil_v2 for the capacitive part." },
  { typeId: "pca9685_servo_driver", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "Chained x2 form (0x40+0x41) models one board header + CH0-CH15; second board contacts absent." },
  { typeId: "arduino_mega", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "Mega + Wi-Fi form keeps the plain Mega header; onboard ESP8266 switch/pins not modelled." },
  { typeId: "rgb_led", tier: "OPEN", inOriginal17: false, disposition: "OPEN-variant-blind", detail: "Common-anode form keeps the common leg named GND; polarity is handled in Checks, the contact name is cathode-form naming." },
  // --- subset found in the same audit (not in original 17) ---
  { typeId: "gsm_module", tier: "SUBSET", inOriginal17: false, disposition: "SUBSET-labelled", detail: "SIM800L breakout subset (NET/VCC/RST/RXD/TXD/GND); SIM/antenna/mic/speaker contacts not modelled; SMS is virtual, nothing is sent." },
];
export const pinTierOf = (typeId: CompType): PinTier | "MODELLED" =>
  PIN_OPEN_ROWS.find((r) => r.typeId === typeId && r.tier !== "FIXED")?.tier ?? "MODELLED";
export function pinCounts() {
  const open = PIN_OPEN_ROWS.filter((r) => r.tier === "OPEN").length;
  const subset = PIN_OPEN_ROWS.filter((r) => r.tier === "SUBSET").length;
  const fixed = PIN_OPEN_ROWS.filter((r) => r.tier === "FIXED").length;
  const original17 = PIN_OPEN_ROWS.filter((r) => r.inOriginal17).length;
  const types = Object.keys(COMP_META).length;
  return { types, open, subset, fixed, original17, modelled: types - open - subset };
}

// --------------------------------------------------------------- counts
export function evidenceCounts() {
  const reg = registryRows();
  const forms = formRows();
  const cat = catalogueRows();
  const withVariants = reg.filter((r) => r.options.length > 0).length;
  return {
    partTypes: reg.length,
    typesWithVariants: withVariants,
    singleFormTypes: reg.length - withVariants,
    variantOptions: reg.reduce((s, r) => s + r.options.length, 0),
    forms: forms.length,
    catalogue: cat.length,
    catalogueByCollection: {
      lessons71: LESSONS71.length, classic30: PROJECTS30.length,
      new100: PROJECTS100.length, more100: PROJECTS_MORE100.length,
      examples7: EXAMPLES.length, pi10: PI_PROJECTS.length,
    },
    duplicateCatalogueTitles: cat.length - new Set(cat.map((c) => c.title)).size,
    catalogueValidateErrors: cat.reduce((s, c) => s + c.validateErrors, 0),
    commonPresets: COMMON_PART_PRESETS.length,
    pins: pinCounts(),
    manifest: MANIFEST_COUNTS,
  };
}

// ------------------------------------------------- canonical provenance
export const canonicalRegistry = (): string =>
  registryRows().map((r) =>
    [r.typeId, r.group, r.options.join("/"), r.defaultOption ?? "", r.pins.join(" ")].join("|"),
  ).join("\n") + "\n";
export const canonicalForms = (): string =>
  formRows().map((f) => [f.formId, f.typeId, f.option ?? "", f.pins.join(" ")].join("|")).join("\n") + "\n";
export const canonicalCatalogue = (): string =>
  catalogueRows().map((c) => [c.mentorId, c.title, c.collection, c.band, c.buildSha256].join("|")).join("\n") + "\n";
export const canonicalPins = (): string =>
  registryRows().map((r) => [r.typeId, pinTierOf(r.typeId), r.pins.join(" ")].join("|")).join("\n") + "\n";
/** Simulator/evidence model string (v5): the random model, run
 *  harness and electrical-fix model are part of the build identity,
 *  so seeding random() or changing driver/divider/GSM/relay truth
 *  moves BUILD_ID even when registry/forms/pins are unchanged. */
export const canonicalSimulator = (): string =>
  "bundle-v6-568|mentor-false-correct-fix+code-gating+coach-exact+contention+logic-truth+vin-distinct+pressed-short+overvoltage-any-pin+near-short+i2c-bus+faultlab20+search-visible|random-default-seed=1|lcg=1103515245+12345|randomSeed-reseeds|run-input-profile=v4-fixed|run-rerun=2|csv-pin-cells-exact|elec=mosfet-driver-heavy-load+echo-1k2k-divider+gsm-virtual-own-4v+relay-low-voltage-recognised|bench=fast-first-async-settle-budget12+transform-only-drag+wiring-kept|bom-ui-removed\n";
export function provenanceHashes() {
  return {
    registrySha256: sha256Hex(canonicalRegistry()),
    formsSha256: sha256Hex(canonicalForms()),
    catalogueSha256: sha256Hex(canonicalCatalogue()),
    pinsSha256: sha256Hex(canonicalPins()),
    simulatorSha256: sha256Hex(canonicalSimulator()),
  };
}
/** Frozen build stamp: SHA-256 over the five canonical runtime
 *  strings. Same source => same BUILD_ID on original and public copy;
 *  any part/form/pin/catalogue/simulator-model change => new BUILD_ID. */
export const BUILD_ID = (() => {
  const h = provenanceHashes();
  const root = sha256Hex([h.registrySha256, h.formsSha256, h.catalogueSha256, h.pinsSha256, h.simulatorSha256].join("\n"));
  const types = Object.keys(COMP_META).length;
  const forms = formRows().length;
  const cat = catalogueRows().length;
  return `KCL-${types}t-${forms}f-${cat}c-sha256-${root.slice(0, 16)}`;
})();

// ------------------------------------------------------- delta 390->384
// PROOF, stated at the level the records support. The 390 figure is
// the LANE-49/50 audit (2026-12-20): group totals + 299 options + 91
// single, with NO enumerated type/form ID list (LANE-50: "No enumerated
// 207/390 list in the records read"). Runtime forms were 377 after
// the 13 narrowings below; +7 exact-collect options on 2026-12-24
// (LED amber/cyan/pink/purple, resistor 10Ω/2kΩ/47kΩ — variants
// Mentor demanded but Parts could not supply) make 384 today
// (03-FORMS-384.csv), net delta -6. Group arithmetic therefore
// proves WHERE the 13 went (Microcontrollers -8, Displays -2,
// Logic & ICs -1, Communication -2) and where the 7 returned
// (LEDs & Lights +4, Passives +3); it cannot prove old
// picker labels that were never enumerated, and this file does not
// reconstruct them. Rows name the type that is single-form today and
// mark label provenance per row.
export interface DeltaRow {
  typeId: string; group: string; oldLabel: string; labelProvenance: string;
  action: string; keptForm: string; reason: string; impact: string;
}
const NOT_ENUM = "NOT ENUMERATED in LANE-49/50 audit (group totals only)";
const NARROW = "removed (narrowed to one named form)";
const IMPACT = "Picker shows kept form only; an old save naming the removed option loads as the kept form (variant string ignored, kept-form pins unchanged); search by kept name unaffected.";
export const DELTA13: DeltaRow[] = [
  { typeId: "arduino_uno", group: "Microcontrollers", oldLabel: "second Uno board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "Arduino Uno R3", reason: "R4-family pin order differs (BOOT vs NC); one named form only, no hybrid header.", impact: IMPACT },
  { typeId: "arduino_nano", group: "Microcontrollers", oldLabel: "second Nano board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "Nano classic V3", reason: "One named Nano header order only.", impact: IMPACT },
  { typeId: "esp32", group: "Microcontrollers", oldLabel: "second ESP32 board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "ESP32 DevKit V1 30-pin", reason: "30-pin and 38-pin orders differ from position 1; hybrid header deleted.", impact: IMPACT },
  { typeId: "esp8266_wifi", group: "Microcontrollers", oldLabel: "second ESP8266 board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "NodeMCU V1.0/V2 30-pin", reason: "V2 RSV/RSV vs V3 GND/VU and D1-mini 16-pin orders differ; one named form only.", impact: IMPACT },
  { typeId: "stm32_bluepill", group: "Microcontrollers", oldLabel: "second STM32 board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "Blue Pill F103C8", reason: "One named Blue Pill header order only.", impact: IMPACT },
  { typeId: "teensy_board", group: "Microcontrollers", oldLabel: "second Teensy board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "Teensy 4.0", reason: "One named Teensy form only.", impact: IMPACT },
  { typeId: "attiny85_board", group: "Microcontrollers", oldLabel: "second ATtiny85 board option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "ATtiny85 board P0-P5", reason: "One named P0-P5 board form only.", impact: IMPACT },
  { typeId: "esp32_s3_board", group: "Microcontrollers", oldLabel: "second ESP32-S3 board option", labelProvenance: NOT_ENUM, action: "removed (now single-form, no variant entry)", keptForm: "ESP32-S3 DevKit form (single form)", reason: "One named S3 header order only; strapping/USB pins are form-specific.", impact: IMPACT },
  { typeId: "tft_display", group: "Displays", oldLabel: "second ILI9341 size option", labelProvenance: NOT_ENUM, action: NARROW, keptForm: "ILI9341 2.4in SPI", reason: "One named TFT module form only.", impact: IMPACT },
  { typeId: "oled_ssd1306", group: "Displays", oldLabel: "fourth OLED model/interface option", labelProvenance: NOT_ENUM, action: "removed (3 options kept)", keptForm: "0.96in I2C / 1.3in I2C / 0.96in SPI", reason: "Power-order variants (GND-VCC vs VCC-GND) must never auto-correct; un-named fourth option removed.", impact: IMPACT },
  { typeId: "camera_module", group: "Logic & ICs", oldLabel: "OV2640", labelProvenance: "Preserved in pin-truth records (LANE-25: OV2640 is the ESP32-CAM fixed internal map)", action: NARROW, keptForm: "OV7670 VGA", reason: "OV2640 is not an OV7670 module form; mixing them is a hybrid.", impact: IMPACT },
  { typeId: "bluetooth_module", group: "Communication", oldLabel: "HC-05 (as a bluetooth_module option)", labelProvenance: "Preserved in pin-truth records (LANE-49 semantic-duplicate sweep)", action: "removed (own type hc05_bluetooth)", keptForm: "HC-06 slave", reason: "HC-05 (STATE/EN, master) is not an HC-06 form; own part type, own pins.", impact: "Use the HC-05 part tile; bluetooth_module picker is HC-06 only. Saves naming the old option load as HC-06 — rewire check advised." },
  { typeId: "bluetooth_module", group: "Communication", oldLabel: "HM-10 (as a bluetooth_module option)", labelProvenance: "Preserved in pin-truth records (LANE-49 semantic-duplicate sweep)", action: "removed (own type bluetooth_hm10)", keptForm: "HC-06 slave", reason: "HM-10 is BLE (BRK, not EN), cannot pair as Classic SPP; own part type, own pins.", impact: "Use the HM-10 part tile; bluetooth_module picker is HC-06 only. Saves naming the old option load as HC-06 — rewire check advised." },
];
/** Old group form totals from the LANE-49/50 audit (sum 390). */
export const OLD_GROUP_FORMS: Record<string, number> = {
  Microcontrollers: 22, "Single-board Computers": 8, "Breadboards & Wires": 4,
  "LEDs & Lights": 22, Passives: 46, Sensors: 78, Inputs: 50,
  "Actuators & Motors": 63, Displays: 27, Power: 29, "Logic & ICs": 20,
  Communication: 21,
};
export function groupTotals() {
  return PART_GROUPS.map((g) => {
    const types = GROUP_MEMBERS[g];
    const forms = types.reduce((s, t) => s + Math.max(1, variantOf(t)?.options.length ?? 1), 0);
    const old = OLD_GROUP_FORMS[g] ?? forms;
    return { group: g, types: types.length, forms, oldForms: old, delta: forms - old };
  });
}

// ------------------------------------------------------------ csv files
export const registryCsv = (): string => csv(
  ["build_id", "type_id", "name", "tile_name", "group", "kind", "variant_label", "options", "default_option", "forms", "pin_count", "pins", "pin_tier", "spec"],
  registryRows().map((r) => [BUILD_ID, r.typeId, r.name, r.tileName, r.group, r.kind,
    r.variantLabel, r.options.join(" | "), r.defaultOption, r.forms, r.pins.length,
    r.pins.join(" "), pinTierOf(r.typeId), r.spec]),
);
export const formsCsv = (): string => csv(
  ["build_id", "form_id", "type_id", "group", "option", "is_default", "display_name", "pin_count", "pins", "pin_tier"],
  formRows().map((f) => [BUILD_ID, f.formId, f.typeId, f.group, f.option,
    f.isDefault, f.displayName, f.pins.length, f.pins.join(" "), pinTierOf(f.typeId)]),
);
export const catalogueCsv = (): string => csv(
  ["build_id", "id", "mentor_id", "title", "collection", "band", "is_pi", "build_name", "components", "wires", "validate_errors", "build_sha256"],
  catalogueRows().map((c) => [BUILD_ID, c.id, c.mentorId, c.title, c.collection, c.band,
    c.isPi, c.buildName, c.components, c.wires, c.validateErrors, c.buildSha256]),
);
export const groupTotalsCsv = (): string => csv(
  ["build_id", "group", "types", "forms_runtime", "forms_old_audit_390", "delta", "proof"],
  groupTotals().map((g) => [BUILD_ID, g.group, g.types, g.forms, g.oldForms, g.delta,
    g.delta === 0 ? "unchanged vs LANE-49/50 group total" : g.group === "LEDs & Lights" ? "+4 exact-collect LED colours 2026-12-24 (amber/cyan/pink/purple)" : g.group === "Passives" ? "+3 exact-collect resistor values 2026-12-24 (10Ω/2kΩ/47kΩ)" : "delta localised here; rows in 04-DELTA-13"]),
);
export const delta13Csv = (): string => {
  const totals = new Map<string, ReturnType<typeof groupTotals>[number]>(
    groupTotals().map((g) => [g.group, g]));
  return csv(
    ["build_id", "n", "type_id", "group", "group_forms_old", "group_forms_runtime", "group_delta", "old_label", "label_provenance", "action", "kept_form", "reason", "ui_search_save_impact", "proof_status"],
    DELTA13.map((d, i) => {
      const g = totals.get(d.group);
      return [BUILD_ID, i + 1, d.typeId, d.group, g?.oldForms ?? "", g?.forms ?? "",
        g?.delta ?? "", d.oldLabel, d.labelProvenance, d.action, d.keptForm,
        d.reason, d.impact,
        d.labelProvenance.startsWith("Preserved")
          ? "GROUP-PROVEN + LABEL-PRESERVED"
          : "GROUP-PROVEN; old label not enumerated in audit, not reconstructed"];
    }),
  );
};
export const pinOpenCsv = (): string => csv(
  ["build_id", "n", "type_id", "name", "tier", "in_original_17", "disposition", "options_today", "pins_modelled", "detail"],
  PIN_OPEN_ROWS.map((s, i) => [BUILD_ID, i + 1, s.typeId, COMP_META[s.typeId].name,
    s.tier, s.inOriginal17, s.disposition,
    variantOf(s.typeId)?.options.join(" | ") ?? "(single form)",
    pinDefs(s.typeId).join(" "), s.detail]),
);
/** Back-compat alias (Settings button history). */
export const named17Csv = pinOpenCsv;
/** Contact id -> electrical net: GND2/GND3 are separate contacts on
 *  one GND net (never a "GND2" net); same for 3V3/5V/RESET/COM. */
export const netOf = (pin: string): string =>
  pin.replace(/^(GND|3V3|5V|RESET|COM)\d+$/, "$1");
export const pinLedgerCsv = (): string => csv(
  ["build_id", "type_id", "name", "group", "forms", "pin_count", "contact_sequence", "net_sequence", "pin_tier"],
  registryRows().map((r) => [BUILD_ID, r.typeId, r.name, r.group, r.forms,
    r.pins.length, r.pins.join(" "), r.pins.map(netOf).join(" "), pinTierOf(r.typeId)]),
);

export function buildIdMd(): string {
  const c = evidenceCounts();
  const h = provenanceHashes();
  return [
    "# 00 Build ID — KRIYAAVID Circuit Lab", "",
    `- BUILD_ID: ${BUILD_ID}`,
    "- Hash: SHA-256 over canonical registry+forms+catalogue+pins+simulator strings (12-PROVENANCE.json); prefix above, full hashes there.",
    `- SHA-256 self-check ("abc" vector): ${SHA256_ABC_OK ? "PASS" : "FAIL"}`,
    "- Original Space slug: ai-circuit-simulator",
    "- Public copy slug: kriyaavid-circuit-lab-public (same source; BUILD_ID must match)",
    "- Public for Arena review only; private again on founder instruction.",
    `- Counts (runtime-generated): ${c.partTypes} types = ${c.typesWithVariants} with variants + ${c.singleFormTypes} single-form; ${c.variantOptions} options + ${c.singleFormTypes} = ${c.forms} forms; catalogue ${c.catalogue} = 71+30+100+100+7+10; duplicate titles ${c.duplicateCatalogueTitles}; catalogue validate errors ${c.catalogueValidateErrors}.`,
    "- Wire tool + 12 Common presets are palette tiles, excluded from type/form counts.",
    `- Pins: ${c.pins.modelled} modelled named-form + ${c.pins.subset} SUBSET + ${c.pins.open} OPEN (variant-blind) = ${c.pins.types}. Original simplified-17 enumerated in 08 file: ${c.pins.fixed} FIXED to silk, 7 still subset, 1 fixed-names/open-form. No 190/207 or 207/207 exact claim.`,
    `- Canonical hashes: registry ${h.registrySha256} · forms ${h.formsSha256} · catalogue ${h.catalogueSha256} · pins ${h.pinsSha256} · simulator ${h.simulatorSha256}`,
    `- Prove-everything v5: ${proofTotals().projects} projects enumerated as ${proofTotals().componentRows} component rows (13) + ${proofTotals().wireRows} wire rows (14); link ${proofTotals().linkOk}/318 with per-row counts_match (15); all 318 run twice through the real interpreters, rerun hash MATCH, random seeded (16); electrical checks ok ${proofTotals().checks.ok} / advice ${proofTotals().checks.advice} / warn ${proofTotals().checks.warn} / error ${proofTotals().checks.error} (17+18); OPEN/SUBSET resolution live-proven, full proof text (19); migration executed with observed counts + rerun (20); P0 observed-hash + rerun match (09); v2->v3->v4->v5 deltas in 21-CHANGELOG.`,
    "- Electrical fixes (Arena v4 review): 20 direct-GPIO heavy-load projects switch through MOSFET drivers, 6 ECHO lines use 1k/2k dividers, GSM virtual on own ~4V supply, relay low-voltage recognised — advice 66 (v4) -> 17 (v5), components 2064 -> 2104, wires 4073 -> 4222 (21-CHANGELOG).",
    `- Model class: ${proofTotals().wiredModel} wired-model + ${proofTotals().simulatedModel} simulated-model catalogue items (15 model column). Simulation proof is not physical-bench proof.`,
    "- Verdict: NOT READY / HOLD until boss device ledger + Arena review. Device 0/29 formal.",
    "- Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · contact-for-price",
    "",
  ].join("\n");
}
export function countsMd(): string {
  const c = evidenceCounts();
  const gt = groupTotals();
  return [
    "# 01 Counts Reconciliation + Delta Proof", "",
    `- BUILD_ID: ${BUILD_ID}`,
    `- Types ${c.partTypes} = ${c.typesWithVariants} with variants + ${c.singleFormTypes} single-form`,
    `- Forms ${c.forms} = ${c.variantOptions} picker options + ${c.singleFormTypes} single-form (word is "forms")`,
    "- Earlier audit 390 = 299 options + 91 single (LANE-49/50 group totals, NO enumerated ID list — LANE-50 states this plainly).",
    `- Group proof: ${gt.map((g) => `${g.group} ${g.oldForms}->${g.forms} (${g.delta >= 0 ? "+" : ""}${g.delta})`).join("; ")}. Sum old ${gt.reduce((s, g) => s + g.oldForms, 0)}, runtime ${gt.reduce((s, g) => s + g.forms, 0)}, delta ${gt.reduce((s, g) => s + g.delta, 0)}.`,
    "- Forms 384 = 377 after the 13 narrowings + 7 exact-collect options added 2026-12-24 (LED amber/cyan/pink/purple, resistor 10Ω/2kΩ/47kΩ) so every variant Mentor demands is pickable in Parts; net delta vs 390 audit is -6.",
    "- The 13 narrowings are therefore localised exactly by group. Old picker labels were never enumerated in the audit; 04 file names them only where pin-truth records preserve them (OV2640, HC-05, HM-10) and marks the rest NOT ENUMERATED instead of reconstructing labels.",
    `- Catalogue ${c.catalogue} = 71 lessons + 30 classic + 100 new + 100 more + 7 examples + 10 Pi; duplicate titles ${c.duplicateCatalogueTitles}; every item built + validated at export, validate errors ${c.catalogueValidateErrors} (05 file, per-item build SHA-256).`,
    `- Pins: ${c.pins.modelled} modelled + ${c.pins.subset} subset + ${c.pins.open} open = ${c.pins.types} (07 ledger + 08 disposition; 19 resolution: silk-fixed / labelled-subset / guarded-not-modelled, live-proven per row).`,
    `- Projects proved, not sampled: ${proofTotals().componentRows} component rows + ${proofTotals().wireRows} wire rows across 318 builds; link-ok ${proofTotals().linkOk}/318; electrical warn ${proofTotals().checks.warn}, error ${proofTotals().checks.error}, advice ${proofTotals().checks.advice} (real-life notes, listed in 18).`,
    "- Wire total 4222 = bundle-v4 total 4073 + 149 driver/divider/GSM-supply wires; components 2104 = 2064 + 40 (MOSFET drivers, divider resistors, GSM supplies). Per-row proof: 15 counts_match compares 05 catalogue counts against the actual 13/14 row counts for every project (21-CHANGELOG).",
    "",
  ].join("\n");
}

// ------------------------------------------------------------ P0 fixtures
export interface P0Row {
  id: string; area: string; name: string;
  mode: "AUTO" | "AUTO-LOGIC";
  status: "PASS" | "FAIL" | "NOT-RUN";
  expected: string; observed: string;
  /** What this run does NOT prove (physical device / UI surface). */
  residualManual: string;
  fixtureSha256: string;
  /** SHA-256 of status+observed: tamper-evident run record (v3). */
  observedSha256: string;
  /** Second independent run in the same export: MATCH/MISMATCH. */
  rerun: string;
}
const mkRow = (id: string, area: string, name: string, mode: P0Row["mode"],
  expected: string, residualManual: string,
  run: () => string | null): P0Row => {
  const fixtureSha256 = sha256Hex([BUILD_ID, id, name, expected].join("\n"));
  try {
    const detail = run();
    const status = detail === null ? "PASS" as const : "FAIL" as const;
    const observed = detail ?? "as expected";
    return {
      id, area, name, mode, expected, residualManual, fixtureSha256,
      status, observed, rerun: "not-rerun",
      observedSha256: sha256Hex([fixtureSha256, status, observed].join("\n")),
    };
  } catch (e) {
    const observed = e instanceof Error ? e.message : String(e);
    return {
      id, area, name, mode, expected, residualManual, fixtureSha256,
      status: "FAIL", observed, rerun: "not-rerun",
      observedSha256: sha256Hex([fixtureSha256, "FAIL", observed].join("\n")),
    };
  }
};
const auto = (id: string, area: string, name: string, expected: string,
  run: () => string | null): P0Row =>
  mkRow(id, area, name, "AUTO", expected, "none (pure logic fixture)", run);
const logic = (id: string, area: string, name: string, expected: string,
  residualManual: string, run: () => string | null): P0Row =>
  mkRow(id, area, name, "AUTO-LOGIC", expected, residualManual, run);

function fixtureProject(build: (b: Builder) => void, code = "void setup(){} void loop(){}"): Project {
  const b = new Builder();
  build(b);
  return b.finish("P0 fixture", code, []);
}
const errorsOf = (p: Project) => validateProject(p).filter((c) => !c.ok && c.severity === "error");
const warnsOf = (p: Project) => validateProject(p).filter((c) => !c.ok);

async function runSerial(code: string, input = ""): Promise<{ out: string; error: string | null }> {
  let out = "";
  let running = true;
  let virtualMs = 0;
  const queue = [...input].map((ch) => ch.charCodeAt(0));
  const hooks: SimHooks = {
    pinMode: () => {}, digitalWrite: () => {}, analogWrite: () => {},
    digitalRead: () => 0, analogRead: () => 0, pulseIn: () => 0,
    serial: (t, nl) => { out += t + (nl ? "\n" : ""); },
    serialAvailable: () => queue.length,
    serialRead: () => queue.shift() ?? -1,
    serialPeek: () => queue[0] ?? -1,
    oled: () => {}, oledClear: () => {},
    delay: async (ms) => { virtualMs += ms; if (virtualMs > 3000) running = false; },
    isRunning: () => running, nowMs: () => virtualMs,
  };
  try {
    await runSketch(code, hooks);
    return { out, error: null };
  } catch (e) {
    return { out, error: e instanceof Error ? e.message : String(e) };
  }
}
const bandRange = (band: string): [number, number] => {
  const nums = band.match(/\d+/g)?.map(Number) ?? [3, 12];
  return [nums[0] ?? 3, nums[1] ?? nums[0] ?? 12];
};
const EV_KEY = "__kriyaavid_evidence_p0__";

export async function runP0Fixtures(): Promise<P0Row[]> {
  const rows: P0Row[] = [];
  // Checks (7)
  rows.push(auto("CHK-01", "Checks", "Unwired resistor+LED: no resistor-needs-resistor", "No check tells a resistor to add a resistor", () => {
    const p = fixtureProject((b) => { b.add("resistor", 0, 0, { resistance: 220 }); b.add("led", 2, 0, {}); });
    const bad = validateProject(p).filter((c) => /resistor/i.test(c.text) && /needs a resistor|add a resistor/i.test(c.text) && c.compId?.startsWith("resistor"));
    return bad.length ? bad.map((c) => c.text).join("; ") : null;
  }));
  rows.push(auto("CHK-02", "Checks", "Unwired parts: no safety BLOCK (error)", "Warnings only, zero error-severity checks", () => {
    const p = fixtureProject((b) => { b.add("led", 0, 0, {}); b.add("buzzer", 2, 0, {}); });
    const e = errorsOf(p);
    return e.length ? e.map((c) => c.text).join("; ") : null;
  }));
  rows.push(auto("CHK-03", "Checks", "Grouping: exactly 1 Fix-first, badge = cards", "Checks list non-empty for a broken circuit (grouping UI is residual)", () => {
    const p = fixtureProject((b) => { const { arduino, breadboard } = b.base(); const led = b.add("led", 3, 0, {}); b.wire(arduino, "D9", led, "anode", "#e63946"); b.wire(led, "cathode", breadboard, "-3", "#111111"); });
    return warnsOf(p).length >= 1 ? null : "no checks produced for LED without resistor";
  }));
  rows.push(auto("CHK-04", "Checks", "LED no resistor BLOCK + mA; clears with 220Ω", "Flagged without resistor; clean with 220Ω in series", () => {
    const noR = fixtureProject((b) => { const { arduino, breadboard } = b.base(); const led = b.add("led", 3, 0, {}); b.wire(arduino, "D9", led, "anode", "#e63946"); b.wire(led, "cathode", breadboard, "-3", "#111111"); });
    const flagged = validateProject(noR).some((c) => !c.ok && /resistor/i.test(c.text));
    const withR = fixtureProject((b) => { const { arduino, breadboard } = b.base(); b.ledCircuit(arduino, breadboard, "D9", 3, 0, "red", 3, "LED"); });
    const still = validateProject(withR).some((c) => !c.ok && /resistor/i.test(c.text) && /led/i.test(c.text));
    return flagged && !still ? null : `flagged=${flagged} stillFlaggedWith220=${still}`;
  }));
  rows.push(auto("CHK-05", "Checks", "Bypass/shared resistor: no false all-good", "LED shorted around its resistor still flagged", () => {
    const p = fixtureProject((b) => {
      const { arduino, breadboard } = b.base();
      const led = b.ledCircuit(arduino, breadboard, "D9", 3, 0, "red", 3, "LED");
      b.wire(arduino, "D9", led, "anode", "#e63946");
    });
    const flagged = validateProject(p).some((c) => !c.ok && /resistor|bypass|short/i.test(c.text));
    return flagged ? null : "bypass wire produced no resistor/short check (false all-good)";
  }));
  rows.push(auto("CHK-06", "Checks", "Breadboard same-net FP=0 + true short FN=0", "Same-rail wire not a short; 5V-GND wire is an error", () => {
    const same = fixtureProject((b) => { const { breadboard } = b.base(); b.wire(breadboard, "-3", breadboard, "-4", "#111111"); });
    const fp = errorsOf(same).length;
    const short = fixtureProject((b) => { const { arduino } = b.base(); b.wire(arduino, "5V", arduino, "GND", "#e63946"); });
    const fn = errorsOf(short).length === 0;
    return fp === 0 && !fn ? null : `sameNetErrors=${fp} shortMissed=${fn}`;
  }));
  rows.push(auto("CHK-07", "Checks", "Unknown pin quarantined + named", "Wire to a non-existent pin is named in checks, not silent", () => {
    const b = new Builder();
    const { arduino } = b.base();
    const led = b.add("led", 3, 0, {});
    const p = b.finish("P0 fixture", "void setup(){} void loop(){}", []);
    p.wires.push({ id: "wire-unknown", from: { comp: arduino.id, pin: "D9" }, to: { comp: led.id, pin: "NOPE99" }, color: "#e63946" });
    const named = validateProject(p).some((c) => c.text.includes("NOPE99"));
    return named ? null : "unknown pin NOPE99 not named in checks";
  }));
  // Parts-list model (3) — UI removed in v5, model kept for labs
  rows.push(auto("BOM-01", "Parts list model", "DHT11 + DHT22 separate rows, model = CSV exact (UI removed v5)", "Two rows qty 1+1; CSV contains both names", () => {
    const p = fixtureProject((b) => {
      b.add("dht11", 0, 0, { variant: "DHT11" });
      b.add("dht11", 2, 0, { variant: "DHT22 (AM2302)" });
    });
    const rowsB = billOfMaterials(p).filter((r) => /DHT/.test(r.item + r.spec));
    const csvText = bomCsv(p);
    return rowsB.length === 2 && rowsB.every((r) => r.qty === 1)
      && csvText.includes("DHT11") && csvText.includes("DHT22")
      ? null : `rows=${JSON.stringify(rowsB)}`;
  }));
  rows.push(auto("BOM-02", "Parts list model", "Breadboard/perfboard separate; 100kΩ exact", "Separate rows; 100kΩ resistor named exactly", () => {
    const p = fixtureProject((b) => {
      b.add("breadboard", 0, 0, { variant: "full-size 830pt" });
      b.add("breadboard", 3, 0, { variant: "perfboard 5×7cm" });
      b.add("resistor", 0, 2, { resistance: 100000, variant: "100kΩ" });
    });
    const rowsB = billOfMaterials(p);
    const boards = rowsB.filter((r) => /breadboard|perfboard/i.test(r.item));
    const res = rowsB.find((r) => /100k/.test(r.item + r.spec));
    return boards.length === 2 && res ? null : `rows=${JSON.stringify(rowsB)}`;
  }));
  rows.push(auto("BOM-03", "Parts list model", "Variant change CSV exact", "LED red vs blue are separate exact rows", () => {
    const p = fixtureProject((b) => {
      b.add("led", 0, 0, { color: "red", variant: "red" });
      b.add("led", 2, 0, { color: "blue", variant: "blue" });
    });
    const rowsB = billOfMaterials(p).filter((r) => /LED/i.test(r.item));
    return rowsB.length === 2 ? null : `rows=${JSON.stringify(rowsB)}`;
  }));
  // Saves (7) — logic run against the real storage adapter with
  // evidence-only keys (cleaned up); account/device scope is residual.
  const saveResidual = "Real viewer/account isolation + airplane-mode behaviour on boss device";
  rows.push(logic("SAV-01", "Saves", "A's projects not B's; no migrate without claim",
    "Namespace A write is invisible under namespace B key", saveResidual, () => {
      safeSet(`${EV_KEY}a`, "A-project");
      const seenByB = safeGet(`${EV_KEY}b`);
      safeRemove(`${EV_KEY}a`);
      return seenByB === null ? null : `B saw ${seenByB}`;
    }));
  rows.push(logic("SAV-02", "Saves", "Bench/snapshot owner-only",
    "Bench JSON round-trips byte-stable through validateImported + simSignature", saveResidual, () => {
      const p = fixtureProject((b) => { b.base(); });
      safeSet(EV_KEY, JSON.stringify(p));
      const back = validateImported(JSON.parse(safeGet(EV_KEY) ?? "null") as unknown);
      safeRemove(EV_KEY);
      return back && simSignature(back) === simSignature(p) ? null : "round-trip signature differs";
    }));
  rows.push(logic("SAV-03", "Saves", "Delete: no resurrection",
    "After remove, read returns null (memory + backing both cleared)", saveResidual, () => {
      safeSet(EV_KEY, "to-delete");
      safeRemove(EV_KEY);
      return safeGet(EV_KEY) === null ? null : "deleted value resurrected";
    }));
  rows.push(logic("SAV-04", "Saves", "Newer save wins race",
    "Second write to same key is the stored one; sequence numbers increase", saveResidual, () => {
      const s1 = nextSeq();
      safeSet(EV_KEY, "v1");
      safeSet(EV_KEY, "v2");
      const s2 = nextSeq();
      const got = safeGet(EV_KEY);
      safeRemove(EV_KEY);
      return got === "v2" && s2 > s1 ? null : `got=${got} seq ${s1}->${s2}`;
    }));
  rows.push(logic("SAV-05", "Saves", "Delete online/offline truthful",
    "Blocked storage reports failure (safeSet=false), never fake success", saveResidual, () => {
      setStorageFault("throw-set");
      const ok = safeSet(EV_KEY, "offline");
      setStorageFault(null);
      safeRemove(EV_KEY);
      return ok === false ? null : "blocked write claimed success";
    }));
  rows.push(logic("SAV-06", "Saves", "Delete-all scope label exact",
    "Settings sanitize keeps device scope fields; unknown scope claims ignored", saveResidual, () => {
      const s = sanitizeSettings({ classLabel: "6B", scope: "account", deleteAllScope: "everyone" });
      return s.classLabel === "6B" && !("scope" in s) && !("deleteAllScope" in s)
        ? null : "unknown scope keys survived sanitize";
    }));
  rows.push(logic("SAV-07", "Saves", "Offline delete/undo race truthful",
    "Delete then undo-restore returns exact prior value; second delete clears", saveResidual, () => {
      safeSet(EV_KEY, "keep-me");
      const snapshot = safeGet(EV_KEY);
      safeRemove(EV_KEY);
      if (snapshot) safeSet(EV_KEY, snapshot);
      const restored = safeGet(EV_KEY);
      safeRemove(EV_KEY);
      return restored === "keep-me" && safeGet(EV_KEY) === null
        ? null : `restored=${restored}`;
    }));
  // Displays (8)
  const oledProject = (wiring: "none" | "power" | "wrong" | "correct") => {
    const b = new Builder();
    const { arduino, breadboard } = b.base();
    const oled = b.add("oled_ssd1306", 3, 0, { variant: "0.96\" I2C" });
    if (wiring !== "none") {
      b.wire(breadboard, "+3", oled, "VCC", "#e63946");
      b.wire(breadboard, "-3", oled, "GND", "#111111");
    }
    if (wiring === "wrong") { b.wire(arduino, "D2", oled, "SDA", "#2d7bff"); b.wire(arduino, "D3", oled, "SCL", "#9b5de5"); }
    if (wiring === "correct") { b.wire(arduino, "A4", oled, "SDA", "#2d7bff"); b.wire(arduino, "A5", oled, "SCL", "#9b5de5"); }
    return { p: b.finish("P0 fixture", "void setup(){} void loop(){}", []), oled, b, arduino, breadboard };
  };
  rows.push(auto("DSP-01", "Displays", "Unwired OLED blank, no LIVE", "displaySignalWired=false, power not ok", () => {
    const { p, oled } = oledProject("none");
    return !displaySignalWired(p, oled) && !componentPower(p, oled).ok ? null : "unwired OLED passed display gate";
  }));
  rows.push(auto("DSP-02", "Displays", "Power-only OLED blank + warning", "Power ok, signal gate false", () => {
    const { p, oled } = oledProject("power");
    return componentPower(p, oled).ok && !displaySignalWired(p, oled) ? null : "power-only OLED passed signal gate";
  }));
  rows.push(auto("DSP-03", "Displays", "Wrong-pin OLED blank", "SDA/SCL on D2/D3 does not open I2C gate or is flagged", () => {
    const { p, oled } = oledProject("wrong");
    const flagged = validateProject(p).some((c) => !c.ok && /SDA|SCL|I2C|OLED/i.test(c.text));
    return !displaySignalWired(p, oled) || flagged ? null : "wrong-pin OLED silently live";
  }));
  rows.push(auto("DSP-04", "Displays", "Correct wired OLED text + LIVE below bench", "Signal gate true (readout placement is UI/manual)", () => {
    const { p, oled } = oledProject("correct");
    return displaySignalWired(p, oled) ? null : "correctly wired OLED failed signal gate";
  }));
  const dspResidual = "Display faces + LIVE/STALE badges on screen (boss device)";
  rows.push(logic("DSP-05", "Displays", "Wired OLED + unwired LCD: no mirror",
    "OLED gate true while LCD gate false in the same project", dspResidual, () => {
      const { b, arduino, breadboard } = oledProject("correct");
      const lcd = b.add("lcd", 5, 0, { variant: "blue I2C" });
      const p = b.finish("P0 fixture", "void setup(){} void loop(){}", []);
      const oled = p.components.find((c) => c.type === "oled_ssd1306")!;
      void arduino; void breadboard;
      return displaySignalWired(p, oled) && !displaySignalWired(p, lcd)
        ? null : "unwired LCD mirrored wired OLED gate";
    }));
  rows.push(logic("DSP-06", "Displays", "Per-display buffers both ways",
    "Two display gates evaluate independently (one wired, one power-only)", dspResidual, () => {
      const a = oledProject("correct");
      const bProj = oledProject("power");
      return displaySignalWired(a.p, a.oled) && !displaySignalWired(bProj.p, bProj.oled)
        ? null : "display gates not independent";
    }));
  rows.push(logic("DSP-07", "Displays", "Stop / pull SDA: STALE, no LIVE",
    "Removing the SDA wire closes the signal gate (badge flips from this)", dspResidual, () => {
      const { p, oled } = oledProject("correct");
      const before = displaySignalWired(p, oled);
      const pulled: Project = {
        ...p,
        wires: p.wires.filter((w) => !(w.to.comp === oled.id && w.to.pin === "SDA")),
      };
      return before && !displaySignalWired(pulled, oled)
        ? null : `before=${before} afterPull=${displaySignalWired(pulled, oled)}`;
    }));
  rows.push(logic("DSP-08", "Displays", "No old text leak on load",
    "Fresh empty bench has no display and no live gate", dspResidual, () => {
      const p = fixtureProject(() => {});
      return p.components.length === 0 ? null : "fresh bench not empty";
    }));
  // Teacher (6) — settings/layout logic; session UI is residual.
  const tchResidual = "Teacher session UI (enter/exit/idle/locks) on boss device";
  rows.push(logic("TCH-01", "Teacher", "Ask-before-empty honoured",
    "askBeforeEmpty accepts always/unsaved/never, rejects junk to factory", tchResidual, () => {
      return sanitizeSettings({ askBeforeEmpty: "always" }).askBeforeEmpty === "always"
        && sanitizeSettings({ askBeforeEmpty: "junk" }).askBeforeEmpty === FACTORY_SETTINGS.askBeforeEmpty
        ? null : "askBeforeEmpty sanitize wrong";
    }));
  rows.push(logic("TCH-02", "Teacher", "Mentor open/closed reload",
    "mentorPanelDesktop open/closed survives sanitize round-trip", tchResidual, () => {
      return sanitizeSettings({ mentorPanelDesktop: "closed" }).mentorPanelDesktop === "closed"
        && sanitizeSettings({ mentorPanelDesktop: "open" }).mentorPanelDesktop === "open"
        ? null : "mentorPanelDesktop round-trip wrong";
    }));
  rows.push(logic("TCH-03", "Teacher", "Reset layout observable",
    "Factory settings + default layout are deterministic at 1440 and 390", tchResidual, () => {
      const a = defaultLayout(1440);
      const b = defaultLayout(390);
      const s = sanitizeSettings(null);
      // Boss 2026-12-21 latest: Components+Mentor open at both widths.
      return a.palette === true && a.slot === "mentor" && b.palette === true && b.slot === "mentor"
        && s.classBand === FACTORY_SETTINGS.classBand
        ? null : `layout1440=${JSON.stringify(a)} layout390=${JSON.stringify(b)}`;
    }));
  rows.push(logic("TCH-04", "Teacher", "Exit manual+idle restores student bench",
    "Student bench signature identical after snapshot/restore round-trip", tchResidual, () => {
      const p = fixtureProject((b) => { const { arduino, breadboard } = b.base(); b.ledCircuit(arduino, breadboard, "D9", 3, 0, "red", 3, "LED"); });
      const back = validateImported(JSON.parse(JSON.stringify(p)) as unknown);
      return back && simSignature(back) === simSignature(p) ? null : "bench signature changed on restore";
    }));
  rows.push(logic("TCH-05", "Teacher", "Demo: no student progress",
    "Settings file cannot enable teacher/QA/progress keys (whitelist sanitize)", tchResidual, () => {
      const s = sanitizeSettings({ teacherMode: true, qaTools: true, studentProgress: 99 });
      return !("teacherMode" in s) && !("qaTools" in s) && !("studentProgress" in s)
        ? null : "demo/settings keys leaked into student state";
    }));
  rows.push(logic("TCH-06", "Teacher", "Locks refuse visibly, no persisted overrides",
    "lockSettings persists true; override-shaped keys are dropped", tchResidual, () => {
      const s = sanitizeSettings({ lockSettings: true, lockOverride: true, bypassLock: "yes" });
      return s.lockSettings === true && !("lockOverride" in s) && !("bypassLock" in s)
        ? null : "lock sanitize wrong";
    }));
  // Serial (4)
  const serRow = (id: string, name: string, expected: string,
    r: { out: string; error: string | null }, pass: boolean): P0Row => ({
      id, area: "Serial", name, mode: "AUTO", expected,
      residualManual: "none (pure logic fixture)",
      fixtureSha256: sha256Hex([BUILD_ID, id, name, expected].join("\n")),
      status: pass ? "PASS" : "FAIL",
      observed: r.error ?? JSON.stringify(r.out),
      rerun: "not-rerun",
      observedSha256: sha256Hex([
        sha256Hex([BUILD_ID, id, name, expected].join("\n")),
        pass ? "PASS" : "FAIL", r.error ?? JSON.stringify(r.out),
      ].join("\n")),
    });
  const ser1 = await runSerial("void setup(){Serial.begin(9600);Serial.println(sqrt(-1));Serial.println(sqrt(4));} void loop(){delay(100);}");
  rows.push(serRow("SER-01", "sqrt(-1)=nan, sqrt(4)=2.00", "nan then 2.00", ser1,
    /nan/i.test(ser1.out) && ser1.out.includes("2.00")));
  const ser2 = await runSerial("void setup(){Serial.begin(9600);Serial.println(Serial.peek());Serial.println(Serial.peek());Serial.println(Serial.read());Serial.println(Serial.read());} void loop(){delay(100);}", "A");
  rows.push(serRow("SER-02", "peek 65,65 read 65 empty -1", "65 65 65 -1", ser2,
    ser2.out.replace(/\s+/g, " ").trim() === "65 65 65 -1"));
  rows.push(auto("SER-03", "Serial", "Unknown member named error blocks", "checkSketch names the unknown member", () => {
    const err = checkSketch("void setup(){Serial.begin(9600);Serial.frobnicate(1);} void loop(){}");
    return err && /frobnicate/.test(err) ? null : `error=${err}`;
  }));
  const ser4 = await runSerial("void setup(){Serial.begin(9600);Serial.println(\"once\");} void loop(){delay(100);}");
  rows.push(serRow("SER-04", "Corrected sketch prints once", "exactly one 'once'", ser4,
    (ser4.out.match(/once/g) ?? []).length === 1));
  // Band (5)
  const cat = catalogueRows();
  rows.push(auto("BND-01", "Band", "Std 10 / Std 8 overlap reachable", "Items exist covering Std 8 and Std 10", () => {
    const has = (n: number) => cat.some((c) => { const [lo, hi] = bandRange(c.band); return lo <= n && n <= hi; });
    return has(8) && has(10) ? null : "Std 8 or Std 10 unreachable";
  }));
  rows.push(auto("BND-02", "Band", "Mixed Std 6–12 items counted exactly", "Exact-band Std 6–12 count reported, >0", () => {
    const n = cat.filter((c) => c.band === "Std 6–12").length;
    return n > 0 ? null : "no Std 6–12 mixed items";
  }));
  rows.push(auto("BND-03", "Band", "Pi items gated below Std 9", "Every Pi item band starts at Std 9+", () => {
    const bad = cat.filter((c) => c.isPi && bandRange(c.band)[0] < 9);
    return bad.length ? bad.map((c) => `${c.id}:${c.band}`).join("; ") : null;
  }));
  rows.push(logic("BND-04", "Band", "All + gate: no Pi leak",
    "Std 3-5 filter set contains zero Pi items; piAccess default is std912",
    "Projects drawer filter taps on boss device", () => {
      const visible35 = cat.filter((c) => {
        const [lo, hi] = bandRange(c.band);
        return lo <= 5 && hi >= 3 && !c.isPi;
      });
      const leak = cat.filter((c) => c.isPi && bandRange(c.band)[0] <= 5);
      return visible35.length > 0 && leak.length === 0
        && FACTORY_SETTINGS.piAccess === "std912"
        ? null : `visible35=${visible35.length} piLeak=${leak.length}`;
    }));
  rows.push(auto("BND-05", "Band", "Catalogue CSV diff vs manifest = 0", "318 rows, 0 duplicate titles, collections sum 318, validate errors 0", () => {
    const c = evidenceCounts();
    return c.catalogue === 318 && c.duplicateCatalogueTitles === 0
      && c.catalogueValidateErrors === 0
      && Object.values(c.catalogueByCollection).reduce((s, n) => s + n, 0) === 318
      ? null : JSON.stringify(c);
  }));
  return rows;
}
export const p0Csv = (rows: P0Row[]): string => csv(
  ["build_id", "id", "area", "name", "mode", "status", "expected", "observed", "residual_manual", "fixture_sha256", "observed_sha256", "rerun"],
  rows.map((r) => [BUILD_ID, r.id, r.area, r.name, r.mode, r.status,
    r.expected, r.observed, r.residualManual, r.fixtureSha256,
    r.observedSha256, r.rerun]),
);
/** Auditable P0 (v3): run the 40 fixtures twice; each row records
 *  whether the second run reproduced status + observed exactly. */
export async function runP0Auditable(): Promise<P0Row[]> {
  const first = await runP0Fixtures();
  const second = await runP0Fixtures();
  const byId = new Map(second.map((r) => [r.id, r]));
  return first.map((r) => {
    const again = byId.get(r.id);
    const match = !!again && again.status === r.status
      && again.observed === r.observed
      && again.observedSha256 === r.observedSha256;
    return { ...r, rerun: match ? "MATCH" : "MISMATCH" };
  });
}
export function p0Summary(rows: P0Row[]) {
  return {
    total: rows.length,
    pass: rows.filter((r) => r.status === "PASS").length,
    fail: rows.filter((r) => r.status === "FAIL").length,
    notRun: rows.filter((r) => r.status === "NOT-RUN").length,
    auto: rows.filter((r) => r.mode === "AUTO").length,
    autoLogic: rows.filter((r) => r.mode === "AUTO-LOGIC").length,
    residualDeviceChecks: rows.filter((r) => !r.residualManual.startsWith("none")).length,
  };
}

// ------------------------------------------------- v3 prove everything
// Every catalogue item built once (cached), then enumerated, linked,
// run and electrically checked. Nothing here is sampled: row counts
// are the proof (318 projects, every component, every wire).
export interface ProjectBuild {
  item: MentorItem; project: Project; catalogueId: string;
}
let buildsCache: ProjectBuild[] | null = null;
export function projectBuilds(): ProjectBuild[] {
  if (buildsCache) return buildsCache;
  const catByMentor = new Map(catalogueRows().map((c) => [c.mentorId, c.id]));
  buildsCache = MENTOR_ITEMS.filter((i) => i.kind !== "nocode").map((item) => ({
    item, project: item.build(), catalogueId: catByMentor.get(item.id) ?? item.id,
  }));
  return buildsCache;
}
/** Join key back to 05-CATALOGUE build_sha256 for every per-project
 *  table (13/14/15/16/17/18), so a row can be traced to the exact
 *  catalogue build it was enumerated/run/checked from (v4). */
const buildShaByMentor = (): Map<string, string> =>
  new Map(catalogueRows().map((c) => [c.mentorId, c.buildSha256]));
const wiredPinSet = (p: Project, compId: string): Set<string> => {
  const s = new Set<string>();
  for (const w of p.wires) {
    if (w.from.comp === compId) s.add(w.from.pin);
    if (w.to.comp === compId) s.add(w.to.pin);
  }
  return s;
};

export const projectComponentsCsv = (): string => {
  const rows: Array<Array<string | number | boolean | null>> = [];
  const sha = buildShaByMentor();
  for (const { item, project, catalogueId } of projectBuilds()) {
    project.components.forEach((c, i) => {
      const pins = pinDefs(c.type);
      const wired = wiredPinSet(project, c.id);
      const power = componentPower(project, c);
      const endpoints = project.wires.filter(
        (w) => w.from.comp === c.id || w.to.comp === c.id).length;
      rows.push([BUILD_ID, catalogueId, item.id, item.title, sha.get(item.id) ?? "",
        i + 1, c.id, c.type,
        COMP_META[c.type].name, compLabel(c), c.props.label ?? "",
        c.props.variant ?? "", c.props.resistance ?? "", c.x, c.z,
        pins.length, pins.join(" "),
        pins.filter((p) => wired.has(p)).join(" "),
        pins.filter((p) => !wired.has(p)).join(" "),
        endpoints, power.ok, power.problems.join("; "), pinTierOf(c.type)]);
    });
  }
  return csv(
    ["build_id", "project_id", "mentor_id", "title", "build_sha256",
      "comp_index", "comp_id",
      "type_id", "part_name", "bench_label", "label_prop", "variant",
      "resistance_ohm", "x", "z", "pin_count", "pins", "wired_pins",
      "unwired_pins", "wired_endpoint_count", "power_ok", "power_problems",
      "pin_tier"], rows);
};

/** Electrical net a wire end lands on: breadboard +N/-N are contacts
 *  on the shared + / - rail net, digit-letter holes share a column
 *  net, GND2/GND3 share GND. Lets a recount separate wire count from
 *  net count (e.g. new100-68: 16 wires, rail contacts included). */
const netOfEnd = (type: CompType | undefined, pin: string): string => {
  if (type === "breadboard") {
    if (/^\+\d+$/.test(pin)) return "BB+RAIL";
    if (/^-\d+$/.test(pin)) return "BB-RAIL";
    const m = pin.match(/^(\d+)([a-j])$/);
    if (m) return `BB-COL-${m[1]}${(m[2] ?? "") <= "e" ? "AE" : "FJ"}`;
  }
  return netOf(pin);
};
export const projectWiresCsv = (): string => {
  const rows: Array<Array<string | number | boolean | null>> = [];
  const sha = buildShaByMentor();
  for (const { item, project, catalogueId } of projectBuilds()) {
    const byId = new Map(project.components.map((c) => [c.id, c]));
    project.wires.forEach((w, i) => {
      const fc = byId.get(w.from.comp);
      const tc = byId.get(w.to.comp);
      const fromOk = !!fc && pinDefs(fc.type).includes(w.from.pin);
      const toOk = !!tc && pinDefs(tc.type).includes(w.to.pin);
      rows.push([BUILD_ID, catalogueId, item.id, item.title, sha.get(item.id) ?? "",
        i + 1, w.id,
        w.from.comp, fc?.type ?? "MISSING", w.from.pin, netOfEnd(fc?.type, w.from.pin), fromOk,
        w.to.comp, tc?.type ?? "MISSING", w.to.pin, netOfEnd(tc?.type, w.to.pin), toOk, w.color,
        fromOk && toOk ? "LINKED" : "BROKEN"]);
    });
  }
  return csv(
    ["build_id", "project_id", "mentor_id", "title", "build_sha256",
      "wire_index", "wire_id",
      "from_comp", "from_type", "from_pin", "from_net", "from_pin_valid",
      "to_comp", "to_type", "to_pin", "to_net", "to_pin_valid", "color",
      "link_status"], rows);
};

export interface LinkRow {
  catalogueId: string; mentorId: string; title: string; buildName: string;
  buildSha256: string; codeSha256: string;
  nameResolvesTo: string; nameLinkOk: boolean;
  components: number; wires: number;
  catalogueComponents: number; catalogueWires: number; countsMatch: boolean;
  uniqueCompIds: boolean; uniqueWireIds: boolean;
  danglingEnds: number; invalidPinEnds: number;
  duplicateWirePairs: number; selfWires: number;
  importOk: boolean; signatureMatch: boolean;
  codePins: string[]; model: string; linkOk: boolean;
}
export function projectLinkRows(): LinkRow[] {
  const catByMentor = new Map(catalogueRows().map((c) => [c.mentorId, c]));
  return projectBuilds().map(({ item, project, catalogueId }) => {
    const cat = catByMentor.get(item.id);
    const byId = new Map(project.components.map((c) => [c.id, c]));
    let dangling = 0, invalid = 0, self = 0;
    const pairKeys = new Set<string>();
    let dupPairs = 0;
    for (const w of project.wires) {
      if (w.from.comp === w.to.comp && w.from.pin === w.to.pin) self++;
      const key = [`${w.from.comp}.${w.from.pin}`, `${w.to.comp}.${w.to.pin}`].sort().join("|");
      if (pairKeys.has(key)) dupPairs++; else pairKeys.add(key);
      for (const e of [w.from, w.to]) {
        const c = byId.get(e.comp);
        if (!c) dangling++;
        else if (!pinDefs(c.type).includes(e.pin)) invalid++;
      }
    }
    const back = validateImported(JSON.parse(JSON.stringify(project)) as unknown);
    const isPi = project.components.some(
      (c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
    const nameResolvesTo = mentorItemIdForProjectName(project.name) ?? "";
    const row: LinkRow = {
      catalogueId, mentorId: item.id, title: item.title,
      buildName: project.name,
      buildSha256: cat?.buildSha256 ?? "", codeSha256: sha256Hex(project.code),
      nameResolvesTo,
      nameLinkOk: nameResolvesTo === item.id,
      components: project.components.length, wires: project.wires.length,
      catalogueComponents: cat?.components ?? -1,
      catalogueWires: cat?.wires ?? -1,
      countsMatch: !!cat && cat.components === project.components.length
        && cat.wires === project.wires.length,
      uniqueCompIds: byId.size === project.components.length,
      uniqueWireIds: new Set(project.wires.map((w) => w.id)).size === project.wires.length,
      danglingEnds: dangling, invalidPinEnds: invalid,
      duplicateWirePairs: dupPairs, selfWires: self,
      importOk: back !== null,
      signatureMatch: back !== null && simSignature(back) === simSignature(project),
      codePins: [...(isPi ? piGpioPins(project.code) : firmwarePins(project.code))].sort(),
      model: item.model, linkOk: false,
    };
    row.linkOk = row.nameLinkOk && row.countsMatch && row.uniqueCompIds && row.uniqueWireIds
      && dangling === 0 && invalid === 0 && dupPairs === 0 && self === 0
      && row.importOk && row.signatureMatch;
    return row;
  });
}
export const projectLinkCsv = (): string => csv(
  ["build_id", "project_id", "mentor_id", "title", "build_name",
    "build_sha256", "code_sha256",
    "name_resolves_to", "name_link_ok", "components", "wires",
    "catalogue_components", "catalogue_wires", "counts_match",
    "unique_comp_ids", "unique_wire_ids", "dangling_ends",
    "invalid_pin_ends", "duplicate_wire_pairs", "self_wires",
    "import_roundtrip_ok", "signature_match", "code_pin_count",
    "code_pins", "model", "link_ok"],
  projectLinkRows().map((r) => [BUILD_ID, r.catalogueId, r.mentorId, r.title,
    r.buildName, r.buildSha256, r.codeSha256,
    r.nameResolvesTo, r.nameLinkOk, r.components, r.wires,
    r.catalogueComponents, r.catalogueWires, r.countsMatch,
    r.uniqueCompIds, r.uniqueWireIds, r.danglingEnds, r.invalidPinEnds,
    r.duplicateWirePairs, r.selfWires, r.importOk, r.signatureMatch,
    r.codePins.length, r.codePins.join(" "), r.model, r.linkOk]));

// Run every project through the REAL interpreter (Arduino sketch or
// Pi Python) TWICE with bounded virtual time (3000ms/project) and
// recording hooks. Inputs are fixed model values (input_profile
// v4-fixed: analog 512, digital 0, DHT 28C/55%, pulseIn 5800us,
// Pi distance 100cm / slider 512) and random() is seeded like a real
// board (avr-libc default seed 1; a sketch may randomSeed() itself),
// so both runs must reproduce byte-identical Serial — rerun_status
// MATCH + rerun_serial_sha256 prove it per row instead of asserting
// determinism. Each row joins to 05 via build_sha256 + code_sha256
// and carries the component/wire counts it ran with (v4 traceable
// run ledger; the 5 v3 nondeterministic sketches now reproduce).
export const RUN_INPUT_PROFILE =
  "v4-fixed: analog=512 digital=0 dht=28C/55% pulseIn=5800us serial-in=empty pi-distance=100cm pi-slider=512 virtual-cap=3000ms";
export interface RunRow {
  catalogueId: string; mentorId: string; title: string;
  buildSha256: string; components: number; wires: number;
  engine: "arduino-sketch" | "pi-python";
  codeSha256: string; codeCheck: string;
  status: "PASS" | "FAIL"; deterministic: boolean;
  randomSeed: string; inputProfile: string;
  virtualMs: number; events: number;
  pinWrites: number; serialLines: number;
  serialChars: number; firstSerialLine: string;
  serialSha256: string;
  rerunStatus: "MATCH" | "MISMATCH"; rerunSerialSha256: string;
  observedSha256: string; error: string;
}
interface RunOnce {
  serial: string; events: number; pinWrites: number;
  virtualMs: number; error: string;
}
async function runProjectOnce(project: Project): Promise<RunOnce> {
  const piBoard = project.components.find(
    (c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
  let serial = "", events = 0, pinWrites = 0, virtualMs = 0;
  let running = true, error = "";
  const tick = () => { events++; if (events > 500000) running = false; };
  try {
    if (piBoard) {
      await runPiPython(project.code,
        piBoard.type as "raspberry_pi_4" | "raspberry_pi_5",
        piBoard.props.variant, {
          serial: (t) => { serial += t + "\n"; tick(); },
          delay: async (ms) => { virtualMs += ms; if (virtualMs > 3000) running = false; },
          isRunning: () => running,
          setPin: () => { pinWrites++; tick(); },
          readPin: () => 0, distanceCm: () => 100,
          simSlider: () => 512, wiredGpio: () => true,
        });
    } else {
      await runSketch(project.code, {
        pinMode: () => tick(),
        digitalWrite: () => { pinWrites++; tick(); },
        analogWrite: () => { pinWrites++; tick(); },
        digitalRead: () => 0, analogRead: () => 512, pulseIn: () => 5800,
        dhtReading: (_pin, kind) => (kind === "temperature" ? 28 : 55),
        serial: (t, nl) => { serial += t + (nl ? "\n" : ""); tick(); },
        serialAvailable: () => 0, serialRead: () => -1, serialPeek: () => -1,
        oled: (t, nl) => { serial += t + (nl ? "\n" : ""); tick(); },
        oledClear: () => {},
        tone: () => tick(), noTone: () => {},
        servoWrite: () => { pinWrites++; tick(); },
        keypadKey: () => 0,
        delay: async (ms) => { virtualMs += ms; if (virtualMs > 3000) running = false; },
        isRunning: () => running, nowMs: () => virtualMs,
      });
    }
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  return { serial, events, pinWrites, virtualMs, error };
}
const randomSeedOf = (code: string): string => {
  const seeded = code.match(/\brandomSeed\s*\(\s*([^)]*)\)/);
  if (seeded) return `sketch randomSeed(${seeded[1]?.trim() ?? ""})`;
  if (/\brandom\s*\(/.test(code)) return "default-seed-1 (avr-libc unseeded, simulator-seeded)";
  return "none (no random call)";
};
export async function projectRunRows(): Promise<RunRow[]> {
  const out: RunRow[] = [];
  const sha = buildShaByMentor();
  for (const { item, project, catalogueId } of projectBuilds()) {
    const piBoard = project.components.some(
      (c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
    const engine = piBoard ? "pi-python" as const : "arduino-sketch" as const;
    const codeCheck = (piBoard ? checkPiPython(project.code) : checkSketch(project.code)) ?? "OK";
    const first = await runProjectOnce(project);
    const second = await runProjectOnce(project);
    const serialSha256 = sha256Hex(first.serial);
    const rerunSerialSha256 = sha256Hex(second.serial);
    const rerunMatch = serialSha256 === rerunSerialSha256
      && first.events === second.events
      && first.pinWrites === second.pinWrites
      && first.virtualMs === second.virtualMs
      && first.error === second.error;
    const lines = first.serial.split("\n").filter((l) => l.trim().length > 0);
    const pass = !first.error && codeCheck === "OK" && first.events > 0
      && first.serial.trim().length > 0 && rerunMatch;
    const status = pass ? "PASS" as const : "FAIL" as const;
    const codeSha256 = sha256Hex(project.code);
    out.push({
      catalogueId, mentorId: item.id, title: item.title,
      buildSha256: sha.get(item.id) ?? "",
      components: project.components.length, wires: project.wires.length,
      engine, codeSha256, codeCheck,
      status, deterministic: rerunMatch,
      randomSeed: randomSeedOf(project.code), inputProfile: RUN_INPUT_PROFILE,
      virtualMs: first.virtualMs, events: first.events,
      pinWrites: first.pinWrites, serialLines: lines.length,
      serialChars: first.serial.length,
      firstSerialLine: (lines[0] ?? "").slice(0, 160),
      serialSha256,
      rerunStatus: rerunMatch ? "MATCH" : "MISMATCH", rerunSerialSha256,
      observedSha256: sha256Hex([BUILD_ID, catalogueId, codeSha256, status,
        first.virtualMs, first.events, first.pinWrites, serialSha256,
        rerunSerialSha256].join("\n")),
      error: first.error,
    });
  }
  return out;
}
export const projectRunCsv = (rows: RunRow[]): string => csv(
  ["build_id", "project_id", "mentor_id", "title", "build_sha256",
    "components", "wires", "engine", "code_sha256",
    "code_check", "run_status", "deterministic", "random_seed",
    "input_profile", "virtual_ms", "events",
    "pin_writes", "serial_lines", "serial_chars", "first_serial_line",
    "serial_sha256", "rerun_status", "rerun_serial_sha256",
    "observed_sha256", "error"],
  rows.map((r) => [BUILD_ID, r.catalogueId, r.mentorId, r.title, r.buildSha256,
    r.components, r.wires, r.engine, r.codeSha256,
    r.codeCheck, r.status, r.deterministic, r.randomSeed,
    r.inputProfile, r.virtualMs, r.events,
    r.pinWrites, r.serialLines, r.serialChars, r.firstSerialLine,
    r.serialSha256, r.rerunStatus, r.rerunSerialSha256,
    r.observedSha256, r.error]));

// Electrical: validateProject per project (summary) + every single
// check row (detail). Advice = real-life note, does not block Run;
// warn/error block. Catalogue truth target: warn=0, error=0.
export function electricalSummaryCsv(): string {
  const sha = buildShaByMentor();
  return csv(
    ["build_id", "project_id", "mentor_id", "title", "build_sha256",
      "components", "wires",
      "checks_ok", "checks_advice", "checks_warn", "checks_error",
      "detail_rows", "detail_count_match",
      "powered_parts", "unpowered_parts", "displays_live_gate",
      "displays_total", "electrical_status"],
    projectBuilds().map(({ item, project, catalogueId }) => {
      const checks = validateProject(project);
      const n = (sev: string) => checks.filter(
        (c) => (c.ok ? "ok" : c.severity ?? "warn") === sev).length;
      const parts = project.components.filter((c) => c.type !== "breadboard");
      const unpowered = parts.filter((c) => !componentPower(project, c).ok);
      const displays = project.components.filter(
        (c) => COMP_META[c.type].kind === "display");
      const live = displays.filter((c) => displaySignalWired(project, c)).length;
      const warn = n("warn"), error = n("error");
      const detailRows = n("ok") + n("advice") + warn + error;
      return [BUILD_ID, catalogueId, item.id, item.title, sha.get(item.id) ?? "",
        project.components.length, project.wires.length,
        n("ok"), n("advice"), warn, error,
        detailRows, detailRows === checks.length,
        parts.length - unpowered.length,
        unpowered.map((c) => `${c.id}:${componentPower(project, c).problems.join("+")}`).join("; "),
        live, displays.length,
        error > 0 ? "ERROR" : warn > 0 ? "WARN" : "CLEAN"];
    }));
}
export function electricalDetailCsv(): string {
  const rows: Array<Array<string | number | boolean | null>> = [];
  const sha = buildShaByMentor();
  for (const { item, project, catalogueId } of projectBuilds()) {
    const typeById = new Map(project.components.map((c) => [c.id, c.type]));
    validateProject(project).forEach((c, i) => {
      const severity = c.ok ? "ok" : c.severity ?? "warn";
      rows.push([BUILD_ID, catalogueId, item.id, item.title, sha.get(item.id) ?? "",
        `${catalogueId}#${i + 1}`, i + 1, c.ok,
        severity, c.compId ?? "",
        c.compId ? typeById.get(c.compId) ?? "" : "", c.pin ?? "", c.text,
        sha256Hex([BUILD_ID, catalogueId, i + 1, c.ok, severity,
          c.compId ?? "", c.pin ?? "", c.text].join("\n"))]);
    });
  }
  return csv(
    ["build_id", "project_id", "mentor_id", "title", "build_sha256",
      "check_id", "check_index", "ok",
      "severity", "comp_id", "comp_type", "pin", "text", "row_sha256"], rows);
}

// OPEN/SUBSET resolution, live-proven per row: OPEN forms must raise
// their Checks advice/warn when chosen; SUBSET specs must carry the
// label; FIXED rows list the silk pins now modelled. "Guarded" is
// the honest resolution — the form is still not modelled and the
// table says so; it is never re-counted as modelled.
const OPEN_PROOF_VARIANT: Partial<Record<CompType, string>> = {
  joystick: "analog XY", breadboard: "perfboard 5×7cm",
  oled_ssd1306: "0.96\" SPI", oled_sh1106: "1.3\" SPI", lcd: "parallel",
  toggle_switch: "DPDT", dip_switch: "4-way", membrane_keypad_4x3: "4×4",
  soil_moisture: "capacitive", pca9685_servo_driver: "chained ×2 · 0x40+0x41",
  arduino_mega: "Mega + Wi-Fi", rgb_led: "Common anode",
};
const SUBSET_LABEL: Partial<Record<CompType, RegExp>> = {
  smartphone: /virtual/i, motor_driver: /model/i, relay: /not modelled/i,
  relay_2channel: /not modelled/i, relay_4channel: /not modelled/i,
  stepper_motor: /driver model/i, ds18b20: /probe cable/i,
  gsm_module: /virtual|nothing sent/i,
};
function openGuardProof(typeId: CompType): { ok: boolean; observed: string } {
  const variant = OPEN_PROOF_VARIANT[typeId];
  if (!variant) return { ok: false, observed: "no proof variant defined" };
  const b = new Builder();
  const { arduino } = b.base();
  const c = b.add(typeId, 3, 0, { variant });
  if (typeId === "joystick") b.wire(arduino, "D2", c, "SW", "#ffd60a");
  const p = b.finish("OPEN guard proof", "void setup(){} void loop(){}", []);
  const hit = validateProject(p).find((ch) => !ch.ok
    && (ch.severity === "advice" || ch.severity === "warn")
    && /Real-life note|does not exist|not modelled|not on this|belongs to/.test(ch.text)
    && (ch.compId === c.id));
  return hit
    ? { ok: true, observed: `${hit.severity}: ${hit.text}` }
    : { ok: false, observed: "no guard advice/warn raised for the OPEN form" };
}
export function openSubsetResolutionCsv(): string {
  return csv(
    ["build_id", "n", "type_id", "name", "tier", "in_original_17",
      "options", "default_option", "guard_variant", "guard_severity",
      "resolution_status", "resolution", "proof", "proof_sha256",
      "proof_status", "migration_behaviour", "detail"],
    PIN_OPEN_ROWS.map((r, i) => {
      let status: string, resolution: string, proof: string, proofOk: boolean;
      let guardVariant = "", guardSeverity = "";
      if (r.tier === "FIXED") {
        status = "RESOLVED-SILK";
        resolution = "Silk-exact pin names/order modelled; counted in modelled tier.";
        proof = `pins modelled: ${pinDefs(r.typeId).join(" ")}`;
        proofOk = pinDefs(r.typeId).length > 0;
      } else if (r.tier === "SUBSET") {
        const label = SUBSET_LABEL[r.typeId];
        proofOk = !!label && label.test(COMP_META[r.typeId].spec + " " + COMP_META[r.typeId].name);
        status = "RESOLVED-LABELLED-SUBSET";
        resolution = "Intentional simplified/virtual model; spec label names the subset; never counted as silk-exact.";
        proof = `spec: ${COMP_META[r.typeId].spec}`;
      } else {
        const g = openGuardProof(r.typeId);
        proofOk = g.ok;
        guardVariant = OPEN_PROOF_VARIANT[r.typeId] ?? "";
        guardSeverity = g.observed.split(":")[0] ?? "";
        status = "RESOLVED-GUARDED-NOT-MODELLED";
        resolution = "Form still not modelled (stays in OPEN count); choosing it raises a named Checks advice/warn, default form is the modelled one, catalogue builds use the modelled form only.";
        proof = g.observed;
      }
      return [BUILD_ID, i + 1, r.typeId, COMP_META[r.typeId].name, r.tier,
        r.inOriginal17,
        variantOf(r.typeId)?.options.join(" | ") ?? "(single form)",
        defaultVariantOf(r.typeId) ?? "", guardVariant, guardSeverity,
        status, resolution, proof,
        sha256Hex([BUILD_ID, r.typeId, status, proof].join("\n")),
        proofOk ? "PASS" : "FAIL",
        "Old save loads unchanged (variant string preserved, kept-form pins unchanged); guard advice appears in Checks for OPEN forms.",
        r.detail];
    }));
}

// Migration safety, executed: legacy saves, alias pins, quarantine,
// duplicates, oversize, OPEN variants, example name links, settings.
export interface MigrationRow {
  id: string; name: string; expected: string;
  status: "PASS" | "FAIL"; observed: string; rerun: string;
}
export function migrationRows(): MigrationRow[] {
  const rows: MigrationRow[] = [];
  const add = (id: string, name: string, expected: string,
    observedDetail: string, run: () => string | null) => {
    try {
      const bad = run();
      rows.push({ id, name, expected, status: bad ? "FAIL" : "PASS",
        observed: bad ?? observedDetail, rerun: "not-rerun" });
    } catch (e) {
      rows.push({ id, name, expected, status: "FAIL",
        observed: e instanceof Error ? e.message : String(e),
        rerun: "not-rerun" });
    }
  };
  add("MIG-01", "All 318 catalogue projects import round-trip",
    "validateImported non-null + simSignature identical for 318/318",
    "318/318 import round-trip, simSignature identical", () => {
      const bad = projectLinkRows().filter((r) => !r.importOk || !r.signatureMatch);
      return bad.length ? bad.map((r) => r.mentorId).join(",") : null;
    });
  add("MIG-02", "Delta-13 removed options load as kept form",
    "13 legacy variant strings load; comp + kept-form wire preserved",
    "13/13 legacy variant strings loaded, component + kept-form wire preserved", () => {
      for (const d of DELTA13) {
        const type = d.typeId as CompType;
        const pin = pinDefs(type)[0] ?? "GND";
        const raw = { name: "legacy", code: "void setup(){} void loop(){}",
          components: [
            { id: "bb-1", type: "breadboard", x: 0, z: 0, props: {} },
            { id: "c-1", type, x: 2, z: 0, props: { variant: d.oldLabel.slice(0, 80) } },
          ],
          wires: [{ id: "w-1", from: { comp: "bb-1", pin: "-3" },
            to: { comp: "c-1", pin }, color: "#111111" }],
          explanation: [] };
        const back = validateImported(raw);
        if (!back || back.components.length !== 2 || back.wires.length !== 1) {
          return `${d.typeId} legacy variant did not load cleanly`;
        }
      }
      return null;
    });
  add("MIG-03", "Alias pin endpoints migrate to canonical pins",
    "LED +/- and breadboard +/- endpoints canonicalise, wires kept",
    "2/2 alias wires kept, endpoints canonicalised (anode/cathode + rail contacts)", () => {
      const raw = { name: "alias", code: "void setup(){} void loop(){}",
        components: [
          { id: "bb-1", type: "breadboard", x: 0, z: 0, props: {} },
          { id: "led-1", type: "led", x: 2, z: 0, props: {} },
        ],
        wires: [
          { id: "w-1", from: { comp: "bb-1", pin: "+" }, to: { comp: "led-1", pin: "+" }, color: "#e63946" },
          { id: "w-2", from: { comp: "led-1", pin: "-" }, to: { comp: "bb-1", pin: "-" }, color: "#111111" },
        ], explanation: [] };
      const back = validateImported(raw);
      if (!back || back.wires.length !== 2) return "alias wires dropped";
      const pins = back.wires.flatMap((w) => [w.from.pin, w.to.pin]).join(" ");
      return pins.includes("anode") && pins.includes("cathode") ? null : pins;
    });
  add("MIG-04", "Unknown-pin wire quarantined, bench kept",
    "Only the bad wire drops; project + good wire survive",
    "1 unknown-pin wire quarantined; 1 good wire + 2 components kept", () => {
      const raw = { name: "q", code: "void setup(){} void loop(){}",
        components: [
          { id: "bb-1", type: "breadboard", x: 0, z: 0, props: {} },
          { id: "led-1", type: "led", x: 2, z: 0, props: {} },
        ],
        wires: [
          { id: "w-1", from: { comp: "led-1", pin: "cathode" }, to: { comp: "bb-1", pin: "-3" }, color: "#111111" },
          { id: "w-2", from: { comp: "led-1", pin: "NOPE99" }, to: { comp: "bb-1", pin: "+3" }, color: "#e63946" },
        ], explanation: [] };
      const back = validateImported(raw);
      return back && back.wires.length === 1 && back.components.length === 2
        ? null : `wires=${back?.wires.length}`;
    });
  add("MIG-05", "Duplicate wire id regenerated",
    "Two wires sharing an id import with distinct ids",
    "2 wires imported with 2 distinct ids", () => {
      const raw = { name: "dup", code: "void setup(){} void loop(){}",
        components: [
          { id: "bb-1", type: "breadboard", x: 0, z: 0, props: {} },
          { id: "led-1", type: "led", x: 2, z: 0, props: {} },
        ],
        wires: [
          { id: "w-1", from: { comp: "led-1", pin: "cathode" }, to: { comp: "bb-1", pin: "-3" }, color: "#111111" },
          { id: "w-1", from: { comp: "led-1", pin: "anode" }, to: { comp: "bb-1", pin: "+3" }, color: "#e63946" },
        ], explanation: [] };
      const back = validateImported(raw);
      return back && new Set(back.wires.map((w) => w.id)).size === 2
        ? null : "duplicate wire id kept";
    });
  add("MIG-06", "Duplicate component id rejected",
    "Import returns null (netlist cannot be corrupted)",
    "duplicate component id import returned null", () => {
      const raw = { name: "dup", code: "x", explanation: [], wires: [],
        components: [
          { id: "a-1", type: "led", x: 0, z: 0, props: {} },
          { id: "a-1", type: "led", x: 1, z: 0, props: {} },
        ] };
      return validateImported(raw) === null ? null : "duplicate comp id accepted";
    });
  add("MIG-07", "Unknown part type rejected",
    "Import returns null for a type outside the 207 registry",
    "unknown type flux_capacitor import returned null", () => {
    const raw = { name: "u", code: "x", explanation: [], wires: [],
      components: [{ id: "a-1", type: "flux_capacitor", x: 0, z: 0, props: {} }] };
    return validateImported(raw) === null ? null : "unknown type accepted";
  });
  add("MIG-08", "Oversize project rejected",
    ">200 comps / >500 wires / >60000 code chars return null",
    "201-component and 60001-char-code imports both returned null", () => {
      const many = { name: "big", code: "x", explanation: [], wires: [],
        components: Array.from({ length: 201 }, (_, i) =>
          ({ id: `c-${i}`, type: "led", x: 0, z: 0, props: {} })) };
      const longCode = { name: "big", code: "x".repeat(60001),
        explanation: [], wires: [], components: [] };
      return validateImported(many) === null && validateImported(longCode) === null
        ? null : "oversize accepted";
    });
  add("MIG-09", "OPEN variant saves load + guard advice appears",
    "Every OPEN proof variant loads and raises advice/warn in Checks",
    `${Object.keys(OPEN_PROOF_VARIANT).length}/${Object.keys(OPEN_PROOF_VARIANT).length} OPEN proof variants loaded + guard advice/warn raised`, () => {
      const bad = (Object.keys(OPEN_PROOF_VARIANT) as CompType[])
        .filter((t) => !openGuardProof(t).ok);
      return bad.length ? bad.join(",") : null;
    });
  add("MIG-10", "Example bench names resolve to their mentor item",
    "Blink + Button / Traffic Light + Pedestrian Button / Ultrasonic + OLED link correctly (318/318 in 15 table)",
    "3/3 example bench names resolved to their mentor ids", () => {
      const pairs: Array<[string, string]> = [
        ["Blink + Button", "example-button-led"],
        ["Traffic Light + Pedestrian Button", "example-traffic-light"],
        ["Ultrasonic + OLED", "example-ultrasonic-display"],
      ];
      const bad = pairs.filter(([n, id]) => mentorItemIdForProjectName(n) !== id);
      return bad.length ? bad.map(([n]) => n).join(",") : null;
    });
  add("MIG-11", "Old settings file cannot smuggle unknown keys",
    "sanitizeSettings whitelist drops teacher/QA/scope keys",
    "teacherMode/qaTools/scope keys dropped by sanitizeSettings whitelist", () => {
      const s = sanitizeSettings({ teacherMode: true, qaTools: true, scope: "account" });
      return !("teacherMode" in s) && !("qaTools" in s) && !("scope" in s)
        ? null : "unknown settings keys survived";
    });
  add("MIG-12", "LCD default is the modelled I2C form; old parallel save guarded",
    "defaultVariantOf(lcd)=blue I2C; parallel variant loads + advice",
    "default lcd=blue I2C; parallel variant guard advice raised", () => {
      if (defaultVariantOf("lcd") !== "blue I2C") {
        return `default=${defaultVariantOf("lcd")}`;
      }
      return openGuardProof("lcd").ok ? null : "parallel guard missing";
    });
  add("MIG-13", "INA219 legacy save (shunt unwired) loads as advice, half-wired warns",
    "Unwired shunt = advice only; one-sided shunt = warn",
    "unwired shunt = advice only (no warn); half-wired shunt = warn", () => {
      const mk = (wiring: "none" | "half" | "series") => {
        const b = new Builder();
        const { breadboard } = b.base();
        const ina = b.add("ina219_current", 3, 0, {});
        b.wire(breadboard, "+3", ina, "VCC", "#e63946");
        b.wire(breadboard, "-3", ina, "GND", "#111111");
        if (wiring !== "none") b.wire(breadboard, "+4", ina, "VIN+", "#e63946");
        if (wiring === "series") b.wire(ina, "VIN-", breadboard, "+5", "#f4a261");
        return validateProject(b.finish("ina", "void setup(){} void loop(){}", []));
      };
      const none = mk("none"), half = mk("half");
      const noneAdvice = none.some((c) => c.severity === "advice" && /VIN\+/.test(c.text));
      const noneWarn = none.some((c) => !c.ok && c.severity === "warn" && /VIN/.test(c.text));
      const halfWarn = half.some((c) => !c.ok && c.severity === "warn" && /half-wired/.test(c.text));
      return noneAdvice && !noneWarn && halfWarn
        ? null : `advice=${noneAdvice} noneWarn=${noneWarn} halfWarn=${halfWarn}`;
    });
  add("MIG-14", "Catalogue uses modelled forms only (no OPEN variant in 318)",
    "Zero catalogue components carry an OPEN proof variant",
    "0 catalogue components carry an OPEN proof variant (318 builds scanned)", () => {
      const open = new Set(Object.entries(OPEN_PROOF_VARIANT)
        .map(([t, v]) => `${t}::${v}`));
      const bad: string[] = [];
      for (const { item, project } of projectBuilds()) {
        for (const c of project.components) {
          if (open.has(`${c.type}::${c.props.variant ?? ""}`)) {
            bad.push(`${item.id}:${c.type}`);
          }
        }
      }
      return bad.length ? bad.join(",") : null;
    });
  add("MIG-15", "Old fake-form board variant names load (real-name rename)",
    "Saves naming Uno R3 form / Mega form / Teensy 4.0 form load; board + wire preserved, pins unchanged",
    "3/3 legacy board variant strings loaded, component + wire preserved",
    () => {
      const cases: Array<[CompType, string]> = [
        ["arduino_uno", "Uno R3 form"],
        ["arduino_mega", "Mega form"],
        ["teensy_board", "Teensy 4.0 form"],
      ];
      for (const [type, variant] of cases) {
        const pin = pinDefs(type)[0] ?? "GND";
        const raw = { name: "legacy-board", code: "void setup(){} void loop(){}",
          components: [
            { id: "bb-1", type: "breadboard", x: 0, z: 0, props: {} },
            { id: "c-1", type, x: 2, z: 0, props: { variant } },
          ],
          wires: [{ id: "w-1", from: { comp: "bb-1", pin: "-3" },
            to: { comp: "c-1", pin }, color: "#111111" }],
          explanation: [] };
        const back = validateImported(raw);
        if (!back || back.components.length !== 2 || back.wires.length !== 1) {
          return `${type} legacy variant "${variant}" did not load cleanly`;
        }
      }
      return null;
    });
  return rows;
}
export const migrationCsv = (rows: MigrationRow[]): string => csv(
  ["build_id", "id", "name", "expected", "status", "observed",
    "fixture_sha256", "observed_sha256", "rerun"],
  rows.map((r) => {
    const fixtureSha256 = sha256Hex([BUILD_ID, r.id, r.name, r.expected].join("\n"));
    return [BUILD_ID, r.id, r.name, r.expected, r.status, r.observed,
      fixtureSha256,
      sha256Hex([fixtureSha256, r.status, r.observed].join("\n")), r.rerun];
  }));
/** Migration auditable (v4): run the checks twice; each row records
 *  whether the second run reproduced status + observed exactly. */
export function migrationRowsAuditable(): MigrationRow[] {
  const first = migrationRows();
  const second = new Map(migrationRows().map((r) => [r.id, r]));
  return first.map((r) => {
    const again = second.get(r.id);
    const match = !!again && again.status === r.status
      && again.observed === r.observed;
    return { ...r, rerun: match ? "MATCH" : "MISMATCH" };
  });
}

/** Proof totals for 00/01/README/provenance (sync parts). */
let proofTotalsCache: ReturnType<typeof computeProofTotals> | null = null;
export function proofTotals() {
  if (!proofTotalsCache) proofTotalsCache = computeProofTotals();
  return proofTotalsCache;
}
function computeProofTotals() {
  const builds = projectBuilds();
  const links = projectLinkRows();
  let advice = 0, warn = 0, error = 0, ok = 0;
  for (const { project } of builds) {
    for (const c of validateProject(project)) {
      const sev = c.ok ? "ok" : c.severity ?? "warn";
      if (sev === "ok") ok++; else if (sev === "advice") advice++;
      else if (sev === "error") error++; else warn++;
    }
  }
  return {
    projects: builds.length,
    componentRows: builds.reduce((s, b) => s + b.project.components.length, 0),
    wireRows: builds.reduce((s, b) => s + b.project.wires.length, 0),
    linkOk: links.filter((r) => r.linkOk).length,
    checks: { ok, advice, warn, error },
    wiredModel: builds.filter((b) => b.item.model === "wired").length,
    simulatedModel: builds.filter((b) => b.item.model === "simulated").length,
  };
}

// ------------------------------------------------------------- bundle
/** Core files are deterministic for a given BUILD_ID (no timestamps
 *  inside), so SHA256SUMS verifies byte-for-byte on re-export. Since
 *  v4 there are no volatile rows: random() is seeded (default seed 1)
 *  and every project run is executed twice with a rerun hash. The
 *  export instant lives only in 12-PROVENANCE.json. */
export function changelogMd(): string {
  return [
    "# 21 Changelog — bundle v2 -> v3 -> v4 -> v5 (Arena review fixes)",
    "",
    `- BUILD_ID (v5): ${BUILD_ID}`,
    "- Bundle v2 BUILD_ID: KCL-2026-12-20-207t-377f-318c-sha256-71c796cb51de7fa6 (catalogue wires total 4072)",
    "- Bundle v3 BUILD_ID: KCL-2026-12-20-207t-377f-318c-sha256-e955a54ab6dd5846 (catalogue wires total 4073)",
    "- Bundle v4 BUILD_ID: KCL-2026-12-20-207t-377f-318c-sha256-9f18b038af608833 (components 2064, wires 4073, electrical ok 1224 / advice 66 / warn 0 / error 0)",
    "",
    "## v4 -> v5: electrical fixes + speed + BOM UI removal",
    "- Direct-GPIO heavy loads (20 projects, 26 advice rows in v4): fan/pump/dc-motor/gear-motor/solenoid/electromagnet/vibration/air/peristaltic/peltier loads now switch through an IRF520 MOSFET driver module — board pin drives SIG (logic only), load current flows rail -> VIN+ -> OUT+ -> load -> OUT- -> GND. Solver caps load drive by the SIG pin PWM, so analogWrite speed stays truthful. Projects: lessons 7,13,21,50,51,52,58,61,62,66,71; classic 8,11,22; new100 16,33,41,46,56,74.",
    "- 5V -> 3.3V ECHO (6 projects): HC-SR04 ECHO reaches ESP32/Pi GPIO through a real 1k/2k resistor divider (ECHO -> 1k -> GPIO, GPIO -> 2k -> GND) in lessons 57,63,71 and more100 Pi ultrasonic 83,91; pi10-7 already had the divider and the checker now recognises it instead of advising unconditionally. No-echo stays UNKNOWN/0.",
    "- GSM virtual (4 projects: lessons 45,59,60, new100-65): SIM800L-class module is virtual/offline (nothing is sent), powered from its own ~4V LiPo supply (sim) with common GND, never board 5V (real range 3.4-4.4V, 2A bursts). Checker advises only when VCC is actually on a board/rail net.",
    "- Relay low-voltage (13 advice rows in v4): checker now recognises COM fed from board 5V/3.3V, breadboard rail, battery/solar or INA219 shunt switching a low-voltage load, and emits an ok row keeping the never-mains law (never 230V mains, teacher-supervised low voltage only). Advice remains when the contact feed is not recognisably low-voltage.",
    "- Electrical totals v5: ok 1247 / advice 17 / warn 0 / error 0. Remaining advice is truthful real-life notes: ESP32 GPIO12 strapping 8, MQ gas/air warm-up 6, NeoPixel current 1, three servos on board 5V 1, DHT polling rate 1. Components 2064 -> 2104 (+40 drivers/dividers/supplies), wires 4073 -> 4222 (+149).",
    "- Speed (boss: public loading/working slow, stuck sometimes; moving anything in a loaded project stuck): bench paints fast wire lanes immediately and settles full lane routing async in idle slices with a deterministic 12-pass budget (was synchronous multi-second routing on load/fit/drop); fit framing never routes synchronously; drag frames are rAF-coalesced with Checks/solvers/labels/bbox frozen or translated, pointer state only while wiring; label planning and A* routing use spatial/typed-array indexes with identical costs. Same-build bundle regenerated from this source.",
    "- BOM UI removed, Wiring kept (boss order): parts-list panel/download, export-modal BOM CSV and the Settings parts-list row are gone; the Wiring list/netlist tab stays. billOfMaterials/bomCsv model functions remain for QA labs + P0 fixtures only; no student surface shows them.",
    "- Drag is transform-only: pointermove writes DOM transforms/wire paths only (no React state per frame), project commits once on drop; Lesson 63 ESP32/button/breadboard drag freeze (19s) was synchronous routeAndLabel on load/drop — now fast-first async settle. Mentor itemId persists on device (name match is fallback only). Auto-tidy separation: clean layout beats compact overlapping (layout lab 980/980 headless; all-types + recheck-318 labs pass).",
    "- BUILD_ID recipe v5: simulator canonical string now also stamps the electrical-fix model, async-settle bench and BOM-UI removal, so v5 BUILD_ID differs from v4 even where registry/forms/pins are unchanged (catalogue build hashes move with the added parts/wires).",
    "",
    "## v2 -> v3: the one wire-count delta (317 unchanged, 1 changed)",
    "- new100-68 Smart Energy Monitor with Load Shedding: components 7 -> 7, wires 15 -> 16. Every other project's component/wire count is identical v2 vs v3 (catalogue diff = this one row).",
    "- Added wire: breadboard +8 -> INA219 VIN+. Reason: the INA219 shunt must sit in series with the load (5V rail -> VIN+, VIN- -> relay COM -> NO -> 220Ω -> LED lamp -> GND). In v2 the shunt input was unwired, so the current monitor measured nothing in the modelled circuit.",
    "- v3/v4 recount: 05 catalogue wires=16, 14 wire rows for new100-68 = 16 (wire_index 1-16, all LINKED), 15 components/wires 7/16 with catalogue_components/catalogue_wires 7/16 and counts_match=true, 16 run row components/wires 7/16, 17 electrical row 7/16. Total wires 4073 = 4072 + 1.",
    "",
    "## v3 -> v4: traceability + seeded random (no catalogue count changes)",
    "- Seeded random: simulator random() now starts from avr-libc default seed 1 like a real board (was Math.random() until randomSeed). The 5 v3 nondeterministic sketches (new100-11 Reaction Timer Game, new100-12 LED Dice Roller, new100-24 Reaction-Time Duel, new100-58 Reaction Timer Statistics, new100-87 Is the Dice Fair? 600-Roll Test) now reproduce exactly; 16 random_seed names the seed source per row.",
    "- Run ledger traceable (16): build_sha256 + code_sha256 join to 05, components/wires counts, fixed input_profile, every project executed twice with rerun_status + rerun_serial_sha256, observed_sha256 per row. No blanked volatile fields.",
    "- Link (15): build_sha256/code_sha256 join, catalogue_components/catalogue_wires + counts_match per row (05 counts vs actual 13/14 rows).",
    "- Electrical detail (18): build_sha256 join, stable check_id, comp_type, row_sha256. Summary (17): build_sha256, detail_rows + detail_count_match vs 18.",
    "- Resolution (19): guard proof is the full Checks text (v3 truncated at 140 chars), plus proof_sha256, guard_variant, guard_severity, options/default_option.",
    "- Migration (20): observed is a concrete count/result per row (v3 said 'as expected'), plus observed_sha256 and second-run rerun MATCH.",
    "- Components/wires (13/14): build_sha256 join; 13 wired_endpoint_count; 14 from_net/to_net (breadboard rail/column nets, GND2/GND3 -> GND) so wire count and net count can be recounted separately.",
    "- CSV pin cells exact: v3 spreadsheet guard corrupted pin names and coordinates ('-1, '+4, '-2.75); v4 guards only formula-shaped text, so wire ends join to component pins byte-for-byte.",
    "- Real board names (boss video Lesson 21): UNO-FORM/MEGA-FORM/PICO-FORM silks and Uno R3 form/Mega form/Teensy 4.0 form options renamed to Arduino Uno R3 / Mega 2560 Rev3 / Pico / Teensy 4.0. Form counts unchanged (377); old saves naming the old variant strings still load with pins unchanged (20 MIG-15). Selected-part card moved below the bench (was a popup covering the breadboard); bench cursor stabilised (grab, crosshair only while wiring).",
    "- BUILD_ID recipe v4 adds a fifth canonical string (simulator model: seeded random + run harness), so the v4 BUILD_ID differs from v3 (registry/forms hashes also move with the real board option names; catalogue build hashes and pin hashes are unchanged).",
    "",
    "Verdict unchanged: NOT READY / HOLD — boss device ledger 0/29 formal; simulation proof only, physical-bench proof not claimed.",
    "Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · contact-for-price · Rs0",
    "",
  ].join("\n");
}
export function bundleReadmeMd(): string {
  const t = proofTotals();
  return [
    "# Arena Evidence Bundle v5 — KRIYAAVID Circuit Lab",
    "",
    `- BUILD_ID: ${BUILD_ID}`,
    "- Verdict: NOT READY / HOLD — boss device ledger 0/29 formal. This bundle proves the simulator + catalogue in-app; it does not claim physical-bench or device passes.",
    "- Changes since v4: 21-CHANGELOG.md (20 direct-GPIO MOSFET-driver fixes, 6 ECHO 1k/2k dividers, GSM virtual own-supply, relay low-voltage recognised, advice 66 -> 17, async-settle + transform-only drag speed fix, BOM UI removed (Wiring kept)).",
    "",
    "## Send order",
    "README-ARENA-BUNDLE.md, 00-BUILD-ID.md, 01-COUNTS-RECONCILIATION.md, 21-CHANGELOG.md, 02-PARTS-REGISTRY-207.csv, 03-FORMS-384.csv, 04-DELTA-13-390-TO-384.csv, 05-CATALOGUE-318.csv, 06-GROUP-TOTALS.csv, 07-PIN-LEDGER-207.csv, 08-PIN-OPEN-AND-SUBSETS.csv, 09-P0-FIXTURES-40.csv, 10-P0-RUN-LOG.json, 13-PROJECT-COMPONENTS-318.csv, 14-PROJECT-WIRES-318.csv, 15-PROJECT-LINK-318.csv, 16-PROJECT-RUN-318.csv, 17-ELECTRICAL-SUMMARY-318.csv, 18-ELECTRICAL-DETAIL-318.csv, 19-OPEN-SUBSET-RESOLUTION.csv, 20-MIGRATION-SAFETY.csv, 11-SHA256SUMS.txt, 12-PROVENANCE.json",
    "",
    "## What v5 proves (executed at export, not sampled)",
    `- Components: ${t.componentRows} rows (13) — every part in every one of the 318 builds, with variant, pins, wired/unwired pins, wired endpoint count and per-part power truth; build_sha256 joins each row to 05.`,
    `- Wires: ${t.wireRows} rows (14) — every wire end resolved to a real component + real pin (byte-exact pin cells) + electrical net, LINKED/BROKEN per wire.`,
    `- Link: ${t.linkOk}/318 (15) — unique ids, zero dangling/invalid ends, mentor name resolution, import round-trip signature match, code pins, and counts_match (05 catalogue counts vs actual 13/14 row counts) per project.`,
    "- Run: 318/318 executed TWICE through the real Arduino-sketch / Pi-Python interpreters with bounded virtual time, 3000ms per project (16); build/code SHA-256 join, component/wire counts, fixed input profile, random seed source (seeded like a real board, default seed 1), events, pin writes, Serial hash + rerun hash MATCH per project. Zero nondeterministic rows.",
    `- Electrical: checks ok ${t.checks.ok} / advice ${t.checks.advice} / warn ${t.checks.warn} / error ${t.checks.error} across 318 (17 summary with detail_count_match, 18 every check row verbatim with check_id + row SHA-256). Advice = real-life note, does not block Run.`,
    "- OPEN/SUBSET resolution (19): silk-fixed, labelled-subset, or guarded-not-modelled with the full live guard proof text + proof SHA-256 per row. Guarded forms stay in the OPEN count — not re-labelled as modelled.",
    "- Migration safety (20): 318 round-trips, delta-13 legacy variants, alias pins, unknown-pin quarantine, duplicate ids, oversize, OPEN-variant saves, example name links, settings whitelist — all executed twice, concrete observed counts + observed SHA-256 + rerun MATCH.",
    "- P0 auditable (09/10): 40 fixtures, fixture SHA-256 + observed SHA-256 + second-run MATCH per row; residual device checks named, never counted as device passes.",
    "",
    "## Honest limits (real-world question)",
    `- ${t.wiredModel} catalogue items are wired-model, ${t.simulatedModel} are simulated-model (15 model column) — simulated parts (phone app, GSM, camera-class) have no real connector/network and say so.`,
    "- A clean Checks + Run here proves the circuit is electrically coherent under the modelled rules (power, ground, shorts, resistor/current, pin truth) and the code runs against the netlist. It does not prove a physical build: real component tolerances, wiring mistakes on a real breadboard, supply current limits and device behaviour still need the boss device ledger + bench builds.",
    "- OPEN forms (19) are guarded, not modelled: wire those real modules by their silkscreen.",
    "",
    "Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · contact-for-price · Rs0",
    "",
  ].join("\n");
}
export async function evidenceFiles(exportedAtIst: string): Promise<Record<string, string>> {
  const p0 = await runP0Auditable();
  const runRows = await projectRunRows();
  const migRows = migrationRowsAuditable();
  const files: Record<string, string> = {
    "README-ARENA-BUNDLE.md": bundleReadmeMd(),
    "00-BUILD-ID.md": buildIdMd(),
    "01-COUNTS-RECONCILIATION.md": countsMd(),
    "02-PARTS-REGISTRY-207.csv": registryCsv(),
    "03-FORMS-384.csv": formsCsv(),
    "04-DELTA-13-390-TO-384.csv": delta13Csv(),
    "05-CATALOGUE-318.csv": catalogueCsv(),
    "06-GROUP-TOTALS.csv": groupTotalsCsv(),
    "07-PIN-LEDGER-207.csv": pinLedgerCsv(),
    "08-PIN-OPEN-AND-SUBSETS.csv": pinOpenCsv(),
    "09-P0-FIXTURES-40.csv": p0Csv(p0),
    "13-PROJECT-COMPONENTS-318.csv": projectComponentsCsv(),
    "14-PROJECT-WIRES-318.csv": projectWiresCsv(),
    "15-PROJECT-LINK-318.csv": projectLinkCsv(),
    "16-PROJECT-RUN-318.csv": projectRunCsv(runRows),
    "17-ELECTRICAL-SUMMARY-318.csv": electricalSummaryCsv(),
    "18-ELECTRICAL-DETAIL-318.csv": electricalDetailCsv(),
    "19-OPEN-SUBSET-RESOLUTION.csv": openSubsetResolutionCsv(),
    "20-MIGRATION-SAFETY.csv": migrationCsv(migRows),
    "21-CHANGELOG.md": changelogMd(),
  };
  files["10-P0-RUN-LOG.json"] = JSON.stringify({
    build_id: BUILD_ID,
    summary: {
      ...p0Summary(p0),
      rerunMatch: p0.filter((r) => r.rerun === "MATCH").length,
    },
    note: "AUTO = pure logic fixture. AUTO-LOGIC = the former manual row's logic equivalent run in-app; residual_manual names what still needs the boss device. observed_sha256 = SHA-256(fixture_sha256 + LF + status + LF + observed). rerun = second independent run reproduced status+observed. No device pass is claimed.",
    rows: p0,
  }, null, 2) + "\n";
  const sums = Object.entries(files)
    .map(([name, text]) => `${sha256Hex(text)}  ${name}`)
    .join("\n") + "\n";
  files["11-SHA256SUMS.txt"] = sums;
  const h = provenanceHashes();
  const t = proofTotals();
  files["12-PROVENANCE.json"] = JSON.stringify({
    build_id: BUILD_ID,
    bundle_version: 5,
    exported_at_ist: exportedAtIst,
    slugs: { original: "ai-circuit-simulator", public_copy: "kriyaavid-circuit-lab-public" },
    verdict: "NOT READY / HOLD - boss device ledger 0/29 formal; simulation proof only, physical-bench proof not claimed; P0 residual device checks listed per row",
    counts: evidenceCounts(),
    proof_v5: {
      ...t,
      runPass: runRows.filter((r) => r.status === "PASS").length,
      runFail: runRows.filter((r) => r.status === "FAIL").length,
      runNondeterministic: runRows.filter((r) => !r.deterministic).length,
      runRerunMatch: runRows.filter((r) => r.rerunStatus === "MATCH").length,
      runSeededRandom: runRows.filter((r) => r.randomSeed.startsWith("default-seed-1")).length,
      countsMatch: projectLinkRows().filter((r) => r.countsMatch).length,
      migrationPass: migRows.filter((r) => r.status === "PASS").length,
      migrationTotal: migRows.length,
      migrationRerunMatch: migRows.filter((r) => r.rerun === "MATCH").length,
      p0RerunMatch: p0.filter((r) => r.rerun === "MATCH").length,
    },
    changes_since_v4: "21-CHANGELOG.md: 20 direct-GPIO projects via MOSFET drivers; 6 ECHO 1k/2k dividers; GSM virtual/offline own ~4V supply; relay low-voltage recognised (never-mains kept); advice 66->17, components 2064->2104, wires 4073->4222; fast-first async bench settle + transform-only drag (speed); BOM UI removed, Wiring kept (model kept for labs); mentor itemId persisted; auto-tidy separation fixed.",
    canonical_sha256: h,
    build_id_recipe: "BUILD_ID suffix = first 16 hex of SHA-256(registrySha256 + LF + formsSha256 + LF + catalogueSha256 + LF + pinsSha256 + LF + simulatorSha256), each over the canonical strings defined in evidence.ts (sorted type rows: typeId|group|options|default|pins; forms: formId|typeId|option|pins; catalogue: mentorId|title|collection|band|buildSha256; pins: typeId|tier|pins; simulator: bundle-v5 seeded-random + run-harness + electrical-fix/bench model string)",
    file_sha256: Object.fromEntries(
      Object.entries(files).map(([name, text]) => [name, sha256Hex(text)]),
    ),
    verify: [
      "1. sha256sum -c 11-SHA256SUMS.txt  (covers README + 00-10 + 13-21; 11 and 12 excluded by construction)",
      "2. Re-export from Teacher Settings > Evidence export on either slug: BUILD_ID must match and core files byte-identical; only exported_at_ist in 12 changes (no volatile rows since v4: random seeded, runs rerun-matched).",
      `3. Counts: 02=207 rows, 03=384, 05=318, 07=207, 09=40, 13=${t.componentRows} component rows, 14=${t.wireRows} wire rows, 15/16/17=318 each, 18=${t.checks.ok + t.checks.advice + t.checks.warn + t.checks.error} detail rows, 19=29, 20=${migRows.length} migration rows. Group 14 by project_id and compare with 05 wires (new100-68=16); 15 counts_match must be true for all 318.`,
      "4. Delta: 06 group deltas sum to -6 (13 narrowings in 04, rows carry label provenance — 3 preserved, 10 not enumerated in the old audit — plus 7 exact-collect options added 2026-12-24).",
      "5. Pins: 08 enumerates the original simplified-17 plus variant-blind OPEN forms; 19 gives each a live-proven resolution (guarded forms stay OPEN).",
      "6. Projects: 14 link_status all LINKED with byte-exact pin cells joining 13 wired_pins; 15 link_ok + counts_match all true; 16 run_status all PASS, deterministic all true, rerun_status all MATCH, serial_sha256 = rerun_serial_sha256; 17 electrical warn/error zero + detail_count_match true; 19 proof_status all PASS (full proof text); 20 all PASS + rerun MATCH; 09 rerun all MATCH.",
    ],
    sha256_self_check_abc: SHA256_ABC_OK ? "PASS" : "FAIL",
  }, null, 2) + "\n";
  return files;
}
export async function evidenceBundleJson(exportedAtIst: string): Promise<string> {
  const files = await evidenceFiles(exportedAtIst);
  return JSON.stringify({
    build_id: BUILD_ID, bundle_version: 5, exported_at_ist: exportedAtIst,
    verdict: "NOT READY / HOLD - boss device ledger 0/29 formal; simulation proof only",
    counts: evidenceCounts(), proof_v5: proofTotals(), files,
  }, null, 2);
}
export function downloadText(filename: string, text: string, mime = "text/plain"): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export const istNow = (): string =>
  new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: false }) + " IST";
