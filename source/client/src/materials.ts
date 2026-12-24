// Shared procedural material system for the KRIYAAVID Circuit Lab.
//
// One definition of "what things are made of" drives every surface —
// palette tiles, the 2D bench, the 3D bench and the 360° inspector —
// so a part reads as the same physical object everywhere: solder-mask
// PCB with sheen, matte black epoxy ICs, brushed metal shells, gold
// pins, translucent LED domes, display glass, rubber keys, PVC wire.
//
// Everything here is original procedural shading (gradients, canvas
// micro-textures, PBR parameters). No photographs, no downloaded
// textures, no competitor assets. These are shaded-original models,
// not photoreal scans — and the UI never claims otherwise.

import * as THREE from "three";

// ------------------------------------------------------------------ colour
/** Parse #rgb / #rrggbb into [r,g,b] 0–255. Falls back to mid grey. */
export function rgbOf(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  if (h.length === 3) {
    return [0, 1, 2].map((i) => parseInt(h[i]! + h[i]!, 16)) as [number, number, number];
  }
  if (h.length >= 6) {
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  }
  return [128, 128, 128];
}

function toHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** amt −1..1: negative darkens toward black, positive lightens toward white. */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = rgbOf(hex);
  if (amt >= 0) return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  return toHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
}

/** Multiply brightness (keeps hue/saturation feel for saturated colours). */
export function scaleColor(hex: string, f: number): string {
  const [r, g, b] = rgbOf(hex);
  return toHex(r * f, g * f, b * f);
}

// ------------------------------------------------------------- material class
export type MaterialClass =
  | "pcb"        // solder-mask board: semi-gloss, slight clearcoat feel
  | "epoxy"      // IC / DIP / transistor matte black epoxy
  | "metal"      // brushed tin/steel shell (USB, motor can, shield)
  | "gold"       // gold-plated pins / pads
  | "plastic"    // coloured moulded plastic (servo, relay, buttons)
  | "rubber"     // keypad keys, joystick ball, feet
  | "glass"      // display glass / camera lens
  | "ceramic"    // resistor body, capacitor sleeve
  | "paper"      // e-paper, breadboard matte off-white
  | "translucent"// LED dome, PIR Fresnel, light pipe
  | "pvc";       // insulated jumper wire

export interface MaterialSpec {
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  /** 2D: how strong the top-left key-light gradient is (0..1). */
  sheen: number;
  /** 2D: edge bevel highlight strength (0..1). */
  bevel: number;
}

export const MATERIAL_SPECS: Record<MaterialClass, MaterialSpec> = {
  pcb:         { roughness: 0.38, metalness: 0.08, envMapIntensity: 0.75, sheen: 0.34, bevel: 0.5 },
  epoxy:       { roughness: 0.62, metalness: 0.02, envMapIntensity: 0.4,  sheen: 0.22, bevel: 0.65 },
  metal:       { roughness: 0.3,  metalness: 0.92, envMapIntensity: 1.15, sheen: 0.55, bevel: 0.8 },
  gold:        { roughness: 0.26, metalness: 0.95, envMapIntensity: 1.25, sheen: 0.6,  bevel: 0.8 },
  plastic:     { roughness: 0.46, metalness: 0.02, envMapIntensity: 0.65, sheen: 0.38, bevel: 0.6 },
  rubber:      { roughness: 0.92, metalness: 0.0,  envMapIntensity: 0.25, sheen: 0.12, bevel: 0.35 },
  glass:       { roughness: 0.12, metalness: 0.1,  envMapIntensity: 1.3,  sheen: 0.7,  bevel: 0.85 },
  ceramic:     { roughness: 0.5,  metalness: 0.02, envMapIntensity: 0.55, sheen: 0.3,  bevel: 0.5 },
  paper:       { roughness: 0.88, metalness: 0.0,  envMapIntensity: 0.3,  sheen: 0.1,  bevel: 0.3 },
  translucent: { roughness: 0.24, metalness: 0.0,  envMapIntensity: 0.9,  sheen: 0.55, bevel: 0.7 },
  pvc:         { roughness: 0.42, metalness: 0.0,  envMapIntensity: 0.7,  sheen: 0.45, bevel: 0.6 },
};

/** Infer a material class from the legacy (roughness, metalness) call
 *  shape used across partModels/Bench3D, so existing call sites gain
 *  the shared treatment without a per-part rewrite. */
export function classFromParams(color: string, roughness: number, metalness: number): MaterialClass {
  if (metalness >= 0.7) {
    const [r, g, b] = rgbOf(color);
    return r > 150 && g > 100 && b < 110 ? "gold" : "metal";
  }
  if (roughness <= 0.2) return "glass";
  if (roughness <= 0.34) return "plastic";
  if (roughness >= 0.85) return "rubber";
  if (roughness >= 0.68) return "paper";
  return "plastic";
}

// ------------------------------------------------------- procedural textures
// Tiny canvas micro-textures, generated once and shared by every part.
// Used as bump/roughness maps so flat colour gains a physical surface:
// moulded-plastic grain, brushed metal lines, mesh, Fresnel facets.
const textureCache = new Map<string, THREE.Texture>();

function makeTexture(
  key: string, w: number, h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat = true,
): THREE.Texture {
  const hit = textureCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    // Headless geometry checks: plain texture, shape still truthful.
    const tex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    tex.needsUpdate = true;
    textureCache.set(key, tex);
    return tex;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

/** Deterministic pseudo-random so textures are identical every load. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Fine moulded grain for plastic / epoxy / rubber (bump). */
export function grainTexture(): THREE.Texture {
  return makeTexture("grain", 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    const rand = rng(12345);
    for (let i = 0; i < 5200; i++) {
      const v = 104 + Math.floor(rand() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * w, rand() * h, 1.4, 1.4);
    }
  });
}

/** Horizontal brushed lines for metal shells (roughness variation). */
export function brushedTexture(): THREE.Texture {
  return makeTexture("brushed", 256, 64, (ctx, w, h) => {
    ctx.fillStyle = "#8c8c8c";
    ctx.fillRect(0, 0, w, h);
    const rand = rng(777);
    for (let y = 0; y < h; y++) {
      const v = 96 + Math.floor(rand() * 80);
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 260; i++) {
      const v = 70 + Math.floor(rand() * 120);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(rand() * w, rand() * h, 18 + rand() * 60, 1);
    }
  });
}

/** Woven mesh for HC-SR04 transducer faces and MQ gas cans (map+bump). */
export function meshTexture(): THREE.Texture {
  return makeTexture("mesh", 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#9aa0ab";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(40,44,54,0.85)";
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 9) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + h, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    for (let x = -h + 2; x < w + h; x += 9) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke();
    }
  });
}

/** Concentric Fresnel rings for the PIR dome (bump). */
export function fresnelTexture(): THREE.Texture {
  return makeTexture("fresnel", 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#8a8a8a";
    ctx.fillRect(0, 0, w, h);
    for (let r = 60; r > 4; r -= 7) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.strokeStyle = r % 14 < 7 ? "rgba(255,255,255,0.75)" : "rgba(30,30,30,0.55)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Facet spokes
    ctx.strokeStyle = "rgba(60,60,60,0.35)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 + Math.cos(a) * 62, h / 2 + Math.sin(a) * 62);
      ctx.stroke();
    }
  }, false);
}

/** Soft radial contact-shadow sprite texture (shared). */
export function contactShadowTexture(): THREE.Texture {
  return makeTexture("contact", 128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grad.addColorStop(0, "rgba(24,20,12,0.52)");
    grad.addColorStop(0.55, "rgba(24,20,12,0.3)");
    grad.addColorStop(1, "rgba(24,20,12,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }, false);
}

const contactGeoCache = new Map<string, THREE.PlaneGeometry>();
/** A soft AO/contact shadow plane sized to a part footprint. Cheap:
 *  one shared texture, cached geometry, no shadow-map cost. */
export function contactShadow(w: number, d: number, opacity = 1): THREE.Mesh {
  const key = `${w.toFixed(2)}x${d.toFixed(2)}`;
  let geo = contactGeoCache.get(key);
  if (!geo) {
    geo = new THREE.PlaneGeometry(w * 1.28, d * 1.28);
    geo.userData.shared = true;
    contactGeoCache.set(key, geo);
  }
  const mat = new THREE.MeshBasicMaterial({
    map: contactShadowTexture(), transparent: true, depthWrite: false, opacity,
  });
  mat.userData.shared = true;
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.renderOrder = 1;
  return m;
}

// ------------------------------------------------------------ 3D materials
// Shared + cached: hundreds of pins/legs/headers reuse one GPU program
// and one material instead of allocating per mesh per rebuild. Callers
// must never mutate a shared material — dynamic parts (lit LED domes)
// build their own via uniqueMat().
const materialCache = new Map<string, THREE.MeshStandardMaterial>();

export function sharedMat(color: string, cls: MaterialClass): THREE.MeshStandardMaterial {
  const key = `${cls}|${color.toLowerCase()}`;
  const hit = materialCache.get(key);
  if (hit) return hit;
  const spec = MATERIAL_SPECS[cls];
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: spec.roughness,
    metalness: spec.metalness,
    envMapIntensity: spec.envMapIntensity,
  });
  if (cls === "metal" || cls === "gold") {
    m.roughnessMap = brushedTexture();
  } else if (cls === "plastic" || cls === "epoxy" || cls === "rubber" || cls === "ceramic") {
    m.bumpMap = grainTexture();
    m.bumpScale = cls === "rubber" ? 0.6 : 0.25;
  } else if (cls === "pcb") {
    m.bumpMap = grainTexture();
    m.bumpScale = 0.08;
  }
  m.userData.shared = true;
  materialCache.set(key, m);
  return m;
}

/** Legacy-shaped helper: mat(color, roughness, metalness) → shared
 *  material of the inferred class, with the caller's exact roughness
 *  honoured by snapping to the nearest class band. */
export function mat(color: string, roughness = 0.55, metalness = 0.05): THREE.MeshStandardMaterial {
  const cls = classFromParams(color, roughness, metalness);
  // Keep distinct roughness values distinct where they matter (e.g. a
  // 0.45 plastic vs a 0.6 plastic) without exploding the cache.
  const band = Math.round(roughness * 10) / 10;
  const key = `${cls}|${color.toLowerCase()}|${band}|${metalness >= 0.7 ? "m" : ""}`;
  const hit = materialCache.get(key);
  if (hit) return hit;
  const base = sharedMat(color, cls);
  if (Math.abs(base.roughness - roughness) < 0.06 && metalness < 0.7) {
    materialCache.set(key, base);
    return base;
  }
  const m = base.clone();
  m.roughness = roughness;
  if (metalness >= 0.7) m.metalness = metalness;
  m.userData.shared = true;
  materialCache.set(key, m);
  return m;
}

/** A fresh, mutable material for dynamic parts (LED emissive etc.). */
export function uniqueMat(color: string, cls: MaterialClass): THREE.MeshStandardMaterial {
  const spec = MATERIAL_SPECS[cls];
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: spec.roughness,
    metalness: spec.metalness,
    envMapIntensity: spec.envMapIntensity,
  });
}

/** Physical material for glass / translucent domes: clearcoat gives the
 *  hard specular streak that sells glass and LED epoxy. Used sparingly
 *  (few meshes) because clearcoat costs more than standard shading. */
export function glassMat(color: string, opacity = 1): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.14,
    metalness: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.25,
    transparent: opacity < 1,
    opacity,
  });
}

// ------------------------------------------------------------- geometry cache
const boxCache = new Map<string, THREE.BoxGeometry>();
const cylCache = new Map<string, THREE.CylinderGeometry>();

export function boxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  let geo = boxCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    geo.userData.shared = true;
    boxCache.set(key, geo);
  }
  return geo;
}

export function cylGeo(rTop: number, rBottom: number, h: number, segments = 24): THREE.CylinderGeometry {
  const key = `${rTop.toFixed(3)}|${rBottom.toFixed(3)}|${h.toFixed(3)}|${segments}`;
  let geo = cylCache.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(rTop, rBottom, h, segments);
    geo.userData.shared = true;
    cylCache.set(key, geo);
  }
  return geo;
}

export function box(
  w: number, h: number, d: number, material: THREE.Material,
  x = 0, y = 0, z = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(boxGeo(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function cyl(
  rTop: number, rBottom: number, h: number, material: THREE.Material,
  x = 0, y = 0, z = 0, segments = 24,
): THREE.Mesh {
  const m = new THREE.Mesh(cylGeo(rTop, rBottom, h, segments), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** True when a geometry/material is shared-cached and must survive the
 *  per-rebuild dispose sweep. */
export function isShared(obj: { userData?: Record<string, unknown> } | undefined | null): boolean {
  return Boolean(obj?.userData?.shared);
}

// ------------------------------------------------------------------ 2D side
/** Gradient stops (offset, colour) for a flat fill lit from top-left,
 *  per material class. Used to build SVG linearGradients in PartArt
 *  and the 2D bench so flat silhouettes gain a lit face, a darker
 *  lower edge, and (for metal/glass) a bright specular band. */
export function gradientStops(color: string, cls: MaterialClass): Array<[number, string]> {
  const spec = MATERIAL_SPECS[cls];
  const s = spec.sheen;
  if (cls === "metal" || cls === "gold") {
    return [
      [0, shade(color, 0.42)],
      [0.28, shade(color, 0.12)],
      [0.52, shade(color, -0.14)],
      [0.74, shade(color, 0.3)],
      [1, shade(color, -0.28)],
    ];
  }
  if (cls === "glass" || cls === "translucent") {
    return [
      [0, shade(color, 0.5)],
      [0.35, shade(color, 0.14)],
      [0.62, color],
      [1, shade(color, -0.34)],
    ];
  }
  return [
    [0, shade(color, s * 0.85)],
    [0.38, shade(color, s * 0.3)],
    [0.72, color],
    [1, shade(color, -0.24 - s * 0.25)],
  ];
}
