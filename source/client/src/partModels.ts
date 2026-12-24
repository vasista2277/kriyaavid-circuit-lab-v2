// Procedural 3D models for every part shape archetype — original
// clean-room modelling (boxes, cylinders, domes, canvas silkscreen).
// Used by the 3D bench and the 360° part inspector so a part looks the
// same everywhere. No downloaded or copied models.

import * as THREE from "three";
import { COMP_META, compLabel, type Comp } from "./circuit";
import { SHAPE_OF, partAccent } from "./partCatalog";
import { motifOf, shortCode } from "./partVisuals";
import { signatureOf, type PartSignature } from "./sensorSignature";
import {
box, cyl, fresnelTexture, glassMat, mat, meshTexture, shade, sharedMat,
} from "./materials";

export { box, cyl, mat };

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.Texture {
  if (typeof document === "undefined") {
    // Headless geometry checks: plain texture, shape still truthful.
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function flatLabel(text: string, w: number): THREE.Mesh {
  const tex = canvasTexture(512, 96, (ctx) => {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.roundRect(4, 10, 504, 76, 28);
    ctx.fill();
    ctx.strokeStyle = "rgba(16,42,92,0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#102a5c";
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 50, 480);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w * 0.1875),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 3;
  return m;
}

const METAL = () => mat("#c8ccd4", 0.28, 0.95);
const DARK = () => mat("#1c2027", 0.45, 0.1);
const GOLD = () => mat("#d4a017", 0.3, 0.9);

function pcb(g: THREE.Group, comp: Comp, w: number, d: number, y = 0.3): string {
  const color = partAccent(comp.type, comp.props.variant);
  const tex = canvasTexture(512, 320, (ctx) => {
    // Solder-mask: lit top-left, deeper bottom-right (shared key light).
    const grad = ctx.createLinearGradient(0, 0, 512, 320);
    grad.addColorStop(0, shade(color, 0.22));
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, shade(color, -0.3));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 320);
    // Fine copper traces under the mask + vias + gold pads.
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.moveTo(24, 24 + i * 27);
      ctx.lineTo(180 + (i % 4) * 72, 24 + i * 27);
      ctx.lineTo(224 + (i % 4) * 72, 52 + i * 27);
      ctx.lineTo(488, 52 + i * 27);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,0,0,0.16)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(60 + i * 64, 306);
      ctx.lineTo(60 + i * 64, 210 - (i % 3) * 44);
      ctx.lineTo(120 + i * 64, 170 - (i % 3) * 44);
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const vx = 36 + ((i * 173) % 440);
      const vy = 30 + ((i * 97) % 260);
      ctx.beginPath(); ctx.arc(vx, vy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(212,160,23,0.85)"; ctx.fill();
      ctx.beginPath(); ctx.arc(vx, vy, 2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(20,16,8,0.9)"; ctx.fill();
    }
    // Silkscreen component frames.
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(150, 96, 212, 118);
    ctx.strokeRect(34, 238, 120, 52);
    ctx.strokeRect(392, 34, 86, 52);
    // One clear printed code (BMP280, HC-SR04, MQ-2…) — no overlapping
    // full-label + brand text. Variant printed small under the code.
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 58px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(shortCode(comp.type), 256, 176, 484);
    if (comp.props.variant) {
      ctx.font = "700 30px system-ui, sans-serif";
      ctx.fillText(comp.props.variant.slice(0, 30), 256, 224, 484);
    }
    // Mounting holes: gold annulus, dark bore, inner shadow crescent.
    for (const [hx, hy] of [[26, 26], [486, 26], [26, 294], [486, 294]] as const) {
      ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(212,160,23,0.95)"; ctx.fill();
      ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#14100a"; ctx.fill();
      ctx.beginPath(); ctx.arc(hx - 2.5, hy - 2.5, 6, Math.PI * 0.9, Math.PI * 1.7);
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2.5; ctx.stroke();
    }
    // Diagonal sheen streak across the mask.
    const sheen = ctx.createLinearGradient(0, 0, 512, 320);
    sheen.addColorStop(0.18, "rgba(255,255,255,0)");
    sheen.addColorStop(0.34, "rgba(255,255,255,0.13)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 320);
  });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.12, d),
    [sharedMat(shade(color, -0.32), "pcb"), sharedMat(shade(color, -0.32), "pcb"),
     new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.08, envMapIntensity: 0.8 }),
     sharedMat(shade(color, -0.45), "pcb"), sharedMat(shade(color, -0.32), "pcb"), sharedMat(shade(color, -0.32), "pcb")],
  );
  board.position.y = y;
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);
  return color;
}

function chip(g: THREE.Group, x: number, y: number, z: number, w = 0.42, d = 0.3): void {
  g.add(box(w, 0.14, d, sharedMat("#1a1d24", "epoxy"), x, y, z));
  // Moulded bevel: a slightly smaller, lighter top face + pin-1 dot.
  g.add(box(w * 0.92, 0.035, d * 0.86, sharedMat("#262b36", "epoxy"), x, y + 0.085, z));
  g.add(cyl(0.032, 0.032, 0.02, sharedMat("#4a5164", "epoxy"), x - w / 2 + 0.09, y + 0.1, z - d / 2 + 0.08, 12));
  const legs = Math.max(3, Math.round(w / 0.11));
  for (let i = 0; i < legs; i++) {
    const lx = x - w / 2 + (i + 0.5) * (w / legs);
    g.add(box(0.045, 0.04, 0.1, METAL(), lx, y - 0.05, z - d / 2 - 0.05));
    g.add(box(0.045, 0.04, 0.1, METAL(), lx, y - 0.05, z + d / 2 + 0.05));
  }
}

function headerRow(g: THREE.Group, x: number, y: number, z: number, n: number, alongX = true): void {
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * 0.16;
    g.add(box(0.09, 0.2, 0.09, DARK(), alongX ? x + off : x, y, alongX ? z : z + off));
    g.add(cyl(0.022, 0.022, 0.3, GOLD(), alongX ? x + off : x, y + 0.12, alongX ? z : z + off, 8));
  }
}

function terminalBlock(g: THREE.Group, x: number, y: number, z: number, n: number): void {
  g.add(box(0.24 * n, 0.3, 0.3, mat("#14666b", 0.5), x, y, z));
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * 0.24;
    g.add(cyl(0.06, 0.06, 0.06, METAL(), x + off, y + 0.17, z, 12));
    g.add(box(0.085, 0.02, 0.018, DARK(), x + off, y + 0.205, z));
    g.add(box(0.16, 0.16, 0.05, DARK(), x + off, y - 0.02, z + 0.16));
  }
}

function dome(g: THREE.Group, x: number, y: number, z: number, r: number, color: string, opacity = 1): void {
  const isFresnel = color === "#f2f0e9";
  const material = glassMat(color, opacity);
  if (isFresnel) {
    // PIR Fresnel lens: milky translucent with moulded facet rings.
    material.roughness = 0.42;
    material.bumpMap = fresnelTexture();
    material.bumpScale = 0.4;
  }
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    material,
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  if (!isFresnel && opacity < 1) {
    // Inner die + post visible through a translucent LED dome.
    g.add(cyl(r * 0.34, r * 0.44, r * 0.9, METAL(), x, y + r * 0.42, z, 14));
    const die = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.24, 14, 10),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.3 }),
    );
    die.position.set(x, y + r * 0.92, z);
    g.add(die);
  }
  g.add(cyl(r, r * 1.05, 0.08, mat(color, 0.4), x, y, z, 32));
}

function screenPanel(g: THREE.Group, w: number, d: number, y: number, bg: string, fg: string, lines: string[]): void {
  const tex = canvasTexture(512, 320, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = fg;
    ctx.font = "700 44px ui-monospace, monospace";
    lines.forEach((line, i) => ctx.fillText(line.slice(0, 16), 28, 78 + i * 62));
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 304);
    // Glass reflection streak baked over the dark glass depth.
    const streak = ctx.createLinearGradient(0, 0, 512, 320);
    streak.addColorStop(0.12, "rgba(255,255,255,0)");
    streak.addColorStop(0.3, "rgba(255,255,255,0.16)");
    streak.addColorStop(0.46, "rgba(255,255,255,0.03)");
    streak.addColorStop(0.62, "rgba(255,255,255,0)");
    ctx.fillStyle = streak;
    ctx.fillRect(0, 0, 512, 320);
  });
  const screenMat = new THREE.MeshPhysicalMaterial({
    map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.5,
    roughness: 0.16, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25,
    envMapIntensity: 1.15,
  });
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.07, d),
    [sharedMat("#14181f", "epoxy"), sharedMat("#14181f", "epoxy"), screenMat,
     sharedMat("#14181f", "epoxy"), sharedMat("#14181f", "epoxy"), sharedMat("#14181f", "epoxy")],
  );
  m.position.y = y;
  m.castShadow = true;
  g.add(m);
}

function variantCount(comp: Comp, fallback: number): number {
  const m = /(\d+)/.exec(comp.props.variant ?? "");
  return m ? Math.max(4, Math.min(30, Number(m[1]))) : fallback;
}

const COLOR_WORDS: Record<string, string> = {
  red: "#d32f2f", green: "#2e9e4f", blue: "#2456c8", yellow: "#f5c518",
  black: "#1c2027", white: "#f5f5f5", orange: "#ef7d1a",
  amber: "#f5a300", cyan: "#12b5cb", purple: "#8e44ad", pink: "#f06ba8",
};
function variantColor(comp: Comp, fallback: string): string {
  const v = (comp.props.variant ?? "").toLowerCase();
  for (const [word, hex] of Object.entries(COLOR_WORDS)) if (v.includes(word)) return hex;
  return fallback;
}

/** Signature organ model: board outline + raised sensing organ from the
 *  same registry that draws the 2D art, so palette / 2D / 3D / 360° agree.
 *  Sensing edge -z, pin edge +z (header row along the pin edge). */
function buildSignature3D(g: THREE.Group, comp: Comp, sig: PartSignature, w: number, d: number): void {
  const boardColor = sig.boardColor ?? partAccent(comp.type, comp.props.variant);
  const baseY = 0.3;
  if (sig.board === "round") {
    g.add(cyl(Math.min(w, d) / 2, Math.min(w, d) / 2, 0.12, mat(boardColor, 0.5), 0, baseY, 0, 36));
  } else if (sig.board === "fork") {
    g.add(box(w, 0.12, d * 0.42, mat(boardColor, 0.5), 0, baseY, d * 0.29));
    for (const dx of [-w * 0.28, w * 0.28]) {
      g.add(box(w * 0.24, 0.09, d * 0.72, mat(boardColor, 0.5), dx, baseY, -d * 0.18));
    }
  } else if (sig.board === "bar") {
    g.add(box(w, 0.3, d * 0.5, mat(boardColor, 0.35, 0.7), 0, baseY + 0.08, -d * 0.12));
  } else if (sig.board !== "none") {
    pcb(g, comp, w, d, baseY);
    // Recolour the PCB top to the signature board colour when it differs
    // from the generic accent (natural module colour wins).
    if (sig.boardColor) {
      const boardMesh = g.children[g.children.length - 1] as THREE.Mesh;
      const mats = boardMesh.material as THREE.Material[];
      if (Array.isArray(mats)) {
        for (let i = 0; i < mats.length; i++) {
          if (i !== 2) mats[i] = mat(sig.boardColor, 0.5);
        }
      }
    }
  }
  for (const top of sig.tops) {
    const material = mat(top.color, top.metal ? 0.28 : 0.45, top.metal ? 0.9 : 0.08);
    const y = baseY + 0.06 + top.h / 2;
    switch (top.kind) {
      case "cyl":
        g.add(cyl(top.r ?? 0.2, top.r ?? 0.2, top.h, material, top.x, y, top.z, 28));
        break;
      case "disc":
        g.add(cyl(top.r ?? 0.2, top.r ?? 0.2, Math.max(0.05, top.h), material, top.x, baseY + 0.06 + top.h / 2, top.z, 32));
        break;
      case "box":
        g.add(box(top.w ?? 0.4, top.h, top.d ?? 0.4, material, top.x, y, top.z));
        break;
      case "dome":
        dome(g, top.x, baseY + 0.06, top.z, top.r ?? 0.35, top.color, 0.97);
        break;
      case "ring": {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(top.r ?? 0.3, 0.045, 10, 40), material,
        );
        torus.rotation.x = Math.PI / 2;
        torus.position.set(top.x, baseY + 0.06 + top.h, top.z);
        torus.castShadow = true;
        g.add(torus);
        break;
      }
      case "cone": {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(top.r ?? 0.3, top.h, 28), material,
        );
        cone.position.set(top.x, baseY + 0.06 + top.h / 2, top.z);
        cone.castShadow = true;
        g.add(cone);
        break;
      }
    }
  }
  // Pin header along the pin edge (+z) for board-mounted organs.
  if (sig.board !== "none" && sig.board !== "bar") {
    headerRow(g, 0, baseY + 0.12, d / 2 - 0.12, Math.min(6, Math.max(3, Math.round(w / 0.26))));
  }
}

/** Build the shape for any part type into group `g` (origin at bench, y up). */
export function buildShapeInto(g: THREE.Group, comp: Comp): void {
  const meta = COMP_META[comp.type];
  const shape = SHAPE_OF[comp.type];
  // Near true footprint so pin posts sit on the body, not beside it.
  const w = Math.max(0.85, Math.min(3.1, meta.w * 0.96));
  const d = Math.max(0.7, Math.min(2.4, meta.d * 0.96));
  const accent = partAccent(comp.type, comp.props.variant);
  const label = flatLabel(compLabel(comp), Math.max(1.15, w));
  label.position.set(0, 0.04, d / 2 + 0.45);

  const sig = signatureOf(comp.type);
  if (sig) {
    buildSignature3D(g, comp, sig, w, d);
    g.add(label);
    return;
  }

  switch (shape) {
    case "rgb_led": {
      dome(g, 0, 0.42, 0, 0.24, "#f2f2f2", 0.85);
      for (const [dx, c] of [[-0.14, "#ff2d20"], [0, "#22e06c"], [0.14, "#2456c8"]] as const) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10),
          new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 }));
        dot.position.set(dx, 0.42, 0);
        g.add(dot);
        g.add(cyl(0.02, 0.02, 0.4, METAL(), dx, 0.2, 0.3, 8));
      }
      break;
    }
    case "axial": {
      const isResistor = comp.type === "resistor";
      const bodyColor = isResistor ? "#d9b380" : comp.type === "diode_zener_5v1" ? "#b5532a" : "#232833";
      const body = cyl(0.13, 0.13, 0.62, mat(bodyColor, 0.45), 0, 0.42, 0, 20);
      body.rotation.z = Math.PI / 2;
      g.add(body);
      if (!isResistor) {
        const band = cyl(0.138, 0.138, 0.09, mat("#e8ecf4", 0.4), 0.2, 0.42, 0, 20);
        band.rotation.z = Math.PI / 2;
        g.add(band);
      }
      for (const sx of [-1, 1]) {
        const lead = cyl(0.022, 0.022, 0.46, METAL(), sx * 0.52, 0.42, 0, 8);
        lead.rotation.z = Math.PI / 2;
        g.add(lead);
        g.add(cyl(0.022, 0.022, 0.3, METAL(), sx * 0.72, 0.28, 0, 8));
      }
      break;
    }
    case "cap_can": {
      const uf = parseFloat(comp.props.variant ?? "100") || 100;
      const h = 0.5 + Math.min(0.55, Math.log10(Math.max(10, uf)) * 0.22);
      g.add(cyl(0.26, 0.26, h, mat("#17233b", 0.35), 0, 0.18 + h / 2, 0, 28));
      g.add(cyl(0.26, 0.26, 0.07, METAL(), 0, 0.2 + h, 0, 28));
      // Stamped safety score (cross) + sleeve stripe on the can top.
      g.add(box(0.4, 0.015, 0.045, mat("#5a6270", 0.4, 0.8), 0, 0.24 + h, 0));
      const score2 = box(0.045, 0.015, 0.4, mat("#5a6270", 0.4, 0.8), 0, 0.24 + h, 0);
      g.add(score2);
      g.add(box(0.1, h * 0.8, 0.03, mat("#e8ecf4", 0.4), 0, 0.18 + h / 2, 0.26));
      g.add(cyl(0.02, 0.02, 0.3, METAL(), -0.1, 0.12, 0.3, 8));
      g.add(cyl(0.02, 0.02, 0.24, METAL(), 0.1, 0.15, 0.3, 8));
      break;
    }
    case "cap_ceramic": {
      dome(g, 0, 0.34, 0, (comp.props.variant ?? "").includes("1µF") ? 0.3 : (comp.props.variant ?? "").includes("10nF") ? 0.18 : 0.24, comp.type === "ntc_thermistor" ? "#232833" : "#c97b1e");
      g.add(cyl(0.02, 0.02, 0.42, METAL(), -0.11, 0.18, 0.28, 8));
      g.add(cyl(0.02, 0.02, 0.42, METAL(), 0.11, 0.18, 0.28, 8));
      break;
    }
    case "to92": {
      const body = cyl(0.24, 0.24, 0.52, DARK(), 0, 0.55, 0, 24);
      body.scale.z = 0.72;
      g.add(body);
      g.add(box(0.48, 0.52, 0.05, mat("#39415a", 0.4), 0, 0.55, 0.16));
      for (const dx of [-0.15, 0, 0.15]) g.add(box(0.05, 0.42, 0.03, METAL(), dx, 0.2, 0.3));
      break;
    }
    case "to220": {
      g.add(box(0.52, 0.62, 0.16, DARK(), 0, 0.62, 0));
      g.add(box(0.52, 0.42, 0.06, METAL(), 0, 0.95, -0.05));
      g.add(cyl(0.09, 0.09, 0.08, DARK(), 0, 1.0, -0.05, 16));
      for (const dx of [-0.17, 0, 0.17]) g.add(box(0.06, 0.45, 0.03, METAL(), dx, 0.22, 0.28));
      break;
    }
    case "dip_ic": {
      const pins = comp.type.includes("595") || comp.type.includes("165") || comp.type.includes("mcp3008") ? 8 : 4;
      const bw = pins === 8 ? 1.25 : 0.75;
      g.add(box(bw, 0.2, 0.46, DARK(), 0, 0.48, 0));
      const notch = cyl(0.09, 0.09, 0.22, mat("#39415a", 0.4), -bw / 2 + 0.02, 0.48, 0, 16);
      g.add(notch);
      for (let i = 0; i < pins; i++) {
        const x = -bw / 2 + (i + 0.5) * (bw / pins);
        g.add(box(0.05, 0.34, 0.04, METAL(), x, 0.26, -0.32));
        g.add(box(0.05, 0.34, 0.04, METAL(), x, 0.26, 0.32));
      }
      const t = flatLabel(compLabel(comp).slice(0, 18), bw);
      t.position.set(0, 0.6, 0);
      g.add(t);
      break;
    }
    case "arcade": {
      g.add(cyl(0.42, 0.46, 0.22, DARK(), 0, 0.3, 0, 32));
      dome(g, 0, 0.42, 0, 0.36, variantColor(comp, "#d32f2f"));
      g.add(cyl(0.3, 0.34, 0.4, mat("#39415a", 0.5), 0, 0.12, 0, 24));
      break;
    }
    case "slide_switch": {
      g.add(box(0.85, 0.26, 0.5, mat("#39415a", 0.5), 0, 0.36, 0));
      g.add(box(0.3, 0.24, 0.34, mat("#d32f2f", 0.4), -0.16, 0.58, 0));
      for (const dx of [-0.3, 0, 0.3]) g.add(box(0.05, 0.3, 0.04, METAL(), dx, 0.16, 0.34));
      break;
    }
    case "toggle": {
      g.add(box(0.62, 0.34, 0.62, METAL(), 0, 0.34, 0));
      const lever = cyl(0.055, 0.075, 0.62, METAL(), 0.14, 0.78, 0, 14);
      lever.rotation.z = -0.42;
      g.add(lever);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), mat("#d32f2f", 0.4));
      tip.position.set(0.27, 1.05, 0);
      tip.castShadow = true;
      g.add(tip);
      for (const dx of [-0.2, 0, 0.2]) g.add(box(0.05, 0.3, 0.04, METAL(), dx, 0.14, 0.4));
      if ((comp.props.variant ?? "").includes("DPDT")) {
        for (const dx of [-0.2, 0, 0.2]) g.add(box(0.05, 0.3, 0.04, METAL(), dx, 0.14, -0.4));
      }
      break;
    }
    case "dip_switch": {
      const ways = variantCount(comp, 4);
      const bw = Math.min(1.5, 0.22 * ways + 0.2);
      g.add(box(bw, 0.3, 0.55, mat("#b5532a", 0.5), 0, 0.42, 0));
      for (let i = 0; i < ways; i++) {
        const x = -bw / 2 + (i + 0.5) * (bw / ways);
        g.add(box(0.12, 0.14, 0.2, mat("#f5f5f5", 0.4), x, 0.62, i % 2 ? 0.1 : -0.1));
        g.add(box(0.04, 0.3, 0.04, METAL(), x, 0.16, -0.36));
        g.add(box(0.04, 0.3, 0.04, METAL(), x, 0.16, 0.36));
      }
      break;
    }
    case "slide_pot": {
      pcb(g, comp, w, d);
      g.add(box(w * 0.8, 0.12, 0.3, DARK(), 0, 0.46, 0));
      g.add(box(w * 0.72, 0.05, 0.08, mat("#8a8d91", 0.4), 0, 0.54, 0));
      g.add(box(0.18, 0.3, 0.34, mat("#d32f2f", 0.4), -w * 0.12, 0.62, 0));
      break;
    }
    case "trimmer": {
      g.add(box(0.62, 0.4, 0.62, mat("#2456c8", 0.45), 0, 0.42, 0));
      g.add(cyl(0.2, 0.2, 0.12, METAL(), 0, 0.68, 0, 24));
      g.add(box(0.3, 0.05, 0.07, DARK(), 0, 0.75, 0));
      for (const dx of [-0.2, 0, 0.2]) g.add(box(0.05, 0.3, 0.04, METAL(), dx, 0.16, 0.42));
      break;
    }
    case "encoder": {
      pcb(g, comp, w, d);
      g.add(cyl(0.3, 0.32, 0.3, METAL(), 0, 0.52, -0.05, 28));
      g.add(cyl(0.13, 0.13, 0.42, METAL(), 0, 0.85, -0.05, 18));
      g.add(box(0.2, 0.1, 0.26, DARK(), 0, 1.08, -0.05));
      break;
    }
    case "joystick": {
      pcb(g, comp, w, d);
      g.add(box(0.66, 0.34, 0.66, DARK(), 0, 0.52, 0));
      const stick = cyl(0.05, 0.06, 0.62, METAL(), 0.1, 0.95, 0, 12);
      stick.rotation.z = -0.18;
      g.add(stick);
      const ball = new THREE.Mesh(new THREE.SphereGeometry((comp.props.variant ?? "").includes("button") ? 0.21 : 0.16, 24, 18), mat("#d32f2f", 0.3));
      ball.position.set(0.16, 1.3, 0);
      ball.castShadow = true;
      g.add(ball);
      break;
    }
    case "keypad": case "membrane": {
      const cols = comp.type === "keypad_4x4" || (comp.props.variant ?? "").includes("4×4") ? 4 : 3;
      const rows = 4;
      const bw = cols * 0.34 + 0.18;
      const bd = rows * 0.3 + 0.18;
      g.add(box(bw, shape === "membrane" ? 0.1 : 0.22, bd, mat(shape === "membrane" ? "#39415a" : "#232833", 0.5), 0, 0.34, 0));
      const keys = "123A456B789C*0#D";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = -bw / 2 + 0.26 + c * 0.34;
          const z = -bd / 2 + 0.24 + r * 0.3;
          g.add(box(0.27, (comp.props.variant ?? "").includes("hard") ? 0.22 : 0.12, 0.23, sharedMat(c === cols - 1 ? "#7a1e2b" : "#f2f0e9", "rubber"), x, 0.5, z));
          const t = flatLabel(keys[r * 4 + c] ?? "", 0.2);
          t.position.set(x, 0.58, z);
          g.add(t);
        }
      }
      break;
    }
    case "buzzer": {
      g.add(cyl(0.34, 0.36, 0.5, DARK(), 0, 0.45, 0, 32));
      g.add(cyl(0.1, 0.1, 0.06, mat("#000000", 0.6), 0, 0.72, 0, 20));
      g.add(cyl(0.02, 0.02, 0.34, METAL(), -0.13, 0.16, 0.3, 8));
      g.add(cyl(0.02, 0.02, 0.28, METAL(), 0.13, 0.19, 0.3, 8));
      const t = flatLabel("+", 0.24);
      t.position.set(-0.2, 0.74, -0.14);
      g.add(t);
      break;
    }
    case "speaker": {
      const spkR = (comp.props.variant ?? "").includes("3W") ? 0.56 : (comp.props.variant ?? "").includes("0.5W") ? 0.36 : 0.46;
      g.add(cyl(spkR, spkR * 0.87, 0.3, mat("#39415a", 0.5), 0, 0.4, 0, 36));
      const cone = cyl(0.14, spkR * 0.87, 0.22, mat("#8a8d91", 0.6), 0, 0.6, 0, 36);
      g.add(cone);
      dome(g, 0, 0.68, 0, 0.15, "#232833");
      break;
    }
    case "servo": {
      const bodyColor = comp.type === "servo_mg996r" || (comp.props.variant ?? "").includes("metal") ? "#232833" : "#2456c8";
      g.add(box(0.95, 0.72, 0.55, mat(bodyColor, 0.45), 0, 0.52, 0));
      // Case seam + corner screws on the moulded shell.
      g.add(box(0.97, 0.03, 0.57, mat(shade(bodyColor, -0.35), 0.55), 0, 0.66, 0));
      for (const [sx, sz] of [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]] as const) {
        g.add(cyl(0.045, 0.045, 0.03, METAL(), sx, 0.9, sz, 12));
      }
      g.add(box(1.3, 0.14, 0.6, mat(bodyColor, 0.45), 0, 0.78, 0));
      for (const dx of [-0.55, 0.55]) g.add(cyl(0.07, 0.07, 0.16, DARK(), dx, 0.78, 0, 14));
      g.add(cyl(0.17, 0.19, 0.24, mat("#f2f0e9", 0.4), 0.28, 0.98, 0, 24));
      const horn = box(0.78, 0.07, 0.16, mat("#f2f0e9", 0.4), 0.28, 1.13, 0);
      horn.rotation.y = -((comp.props.angle ?? 90) - 90) * Math.PI / 180;
      g.add(horn);
      for (const [dx, c] of [[-0.14, "#8a5a12"], [0, "#d32f2f"], [0.14, "#232833"]] as const) {
        g.add(box(0.09, 0.08, 0.5, mat(c, 0.5), -0.55, 0.3, dx));
      }
      break;
    }
    case "motor_wheel": case "gear_motor": {
      const gear = shape === "gear_motor";
      const body = cyl(0.3, 0.3, 0.85, METAL(), -0.25, 0.55, 0, 28);
      body.rotation.z = Math.PI / 2;
      g.add(body);
      if (gear) g.add(box(0.42, 0.62, 0.62, mat("#f5c518", 0.45), 0.32, 0.55, 0));
      const shaft = cyl(0.05, 0.05, 0.4, GOLD(), gear ? 0.72 : 0.35, 0.55, 0, 12);
      shaft.rotation.z = Math.PI / 2;
      g.add(shaft);
      const wheel = cyl(0.46, 0.46, 0.24, mat("#232833", 0.6), gear ? 0.95 : 0.62, 0.55, 0, 36);
      wheel.rotation.z = Math.PI / 2;
      g.add(wheel);
      const hub = cyl(0.18, 0.18, 0.27, mat("#f5c518", 0.45), gear ? 0.95 : 0.62, 0.55, 0, 24);
      hub.rotation.z = Math.PI / 2;
      g.add(hub);
      g.add(box(0.1, 0.16, 0.05, mat("#d32f2f", 0.4), -0.68, 0.72, 0.14));
      g.add(box(0.1, 0.16, 0.05, DARK(), -0.68, 0.38, 0.14));
      break;
    }
    case "stepper": {
      g.add(cyl(0.46, 0.46, 0.55, mat("#2456c8", 0.4), -0.2, 0.5, 0, 32));
      g.add(box(0.5, 0.12, 0.9, METAL(), -0.2, 0.82, 0));
      g.add(cyl(0.07, 0.07, 0.34, GOLD(), -0.2, 1.0, 0, 14));
      pcb(g, comp, 0.85, 0.85, 0.3);
      g.children[g.children.length - 1]!.position.x = 0.62;
      chip(g, 0.62, 0.46, 0, 0.4, 0.3);
      headerRow(g, 0.62, 0.42, 0.34, 4);
      break;
    }
    case "nema": {
      g.add(box(0.92, 0.92, 0.92, mat("#39415a", 0.4, 0.3), 0, 0.62, 0));
      g.add(box(0.96, 0.18, 0.96, METAL(), 0, 1.12, 0));
      g.add(box(0.96, 0.18, 0.96, METAL(), 0, 0.16, 0));
      g.add(cyl(0.08, 0.08, 0.44, METAL(), 0, 1.42, 0, 16));
      for (const [dx, dz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]] as const) {
        g.add(cyl(0.06, 0.06, 0.1, DARK(), dx, 1.24, dz, 12));
      }
      break;
    }
    case "brushless": {
      g.add(cyl(0.42, 0.46, 0.42, mat("#232833", 0.35, 0.4), 0, 0.5, 0, 32));
      g.add(cyl(0.3, 0.42, 0.2, mat("#7a1e2b", 0.4), 0, 0.8, 0, 32));
      g.add(cyl(0.06, 0.06, 0.34, METAL(), 0, 1.02, 0, 12));
      for (let i = 0; i < 2; i++) {
        const blade = box((comp.props.variant ?? "").includes("2300") ? 1.25 : (comp.props.variant ?? "").includes("1000") ? 2.0 : 1.7, 0.05, 0.24, mat("#39415a", 0.4), 0, 1.16, 0);
        blade.rotation.y = i * Math.PI / 2 + 0.4;
        blade.rotation.x = 0.12;
        g.add(blade);
      }
      dome(g, 0, 1.16, 0, 0.14, "#d32f2f");
      break;
    }
    case "fan": {
      g.add(box(1.05, 0.28, 1.05, mat("#232833", 0.5), 0, 0.42, 0));
      g.add(cyl(0.44, 0.44, 0.1, mat("#39415a", 0.5), 0, 0.58, 0, 36));
      for (let i = 0; i < 7; i++) {
        const blade = box(0.34, 0.05, 0.2, mat("#8a8d91", 0.45), 0.26, 0.64, 0);
        const holder = new THREE.Group();
        holder.add(blade);
        holder.rotation.y = (i / 7) * Math.PI * 2;
        blade.rotation.y = 0.6;
        g.add(holder);
      }
      g.add(cyl(0.16, 0.16, 0.14, mat("#d32f2f", 0.4), 0, 0.66, 0, 24));
      break;
    }
    case "pump": case "peristaltic": {
      if (shape === "peristaltic") {
        g.add(box(0.95, 0.85, 0.85, mat("#f2f0e9", 0.45), 0, 0.58, 0));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 14, 36), mat("#9fd8e8", 0.3));
        ring.position.set(0, 0.62, 0.46);
        ring.castShadow = true;
        g.add(ring);
        g.add(cyl(0.13, 0.13, 0.16, DARK(), 0, 0.62, 0.46, 20));
        for (const dx of [-0.42, 0.42]) {
          const tube = cyl(0.07, 0.07, 0.5, mat("#9fd8e8", 0.3), dx, 0.95, 0.3, 14);
          tube.rotation.z = dx > 0 ? -0.5 : 0.5;
          g.add(tube);
        }
      } else {
        g.add(cyl(0.42, 0.46, 0.62, mat("#2456c8", 0.4), -0.25, 0.48, 0, 32));
        g.add(cyl(0.3, 0.34, 0.3, mat("#f2f0e9", 0.4), 0.38, 0.4, 0, 28));
        const outlet = cyl(0.09, 0.09, 0.44, mat("#9fd8e8", 0.3), 0.38, 0.78, 0, 14);
        g.add(outlet);
        const inlet = cyl(0.09, 0.09, 0.4, mat("#9fd8e8", 0.3), 0.68, 0.4, 0, 14);
        inlet.rotation.z = Math.PI / 2;
        g.add(inlet);
        if (comp.type === "water_pump") {
          const tank = box(0.7, 0.5, 0.7, glassMat("#bfe3f2", 0.5), -0.25, 0.28, -0.75);
          g.add(tank);
          g.add(box(0.62, 0.3, 0.62, mat("#3a9ad9", 0.3), -0.25, 0.2, -0.75));
        }
      }
      break;
    }
    case "solenoid": {
      const coilBody = cyl(0.32, 0.32, 0.95, mat("#8a5a12", 0.4, 0.5), -0.15, 0.52, 0, 28);
      coilBody.rotation.z = Math.PI / 2;
      g.add(coilBody);
      for (let i = 0; i < 6; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 10, 32), mat("#c97b1e", 0.35, 0.7));
        ring.position.set(-0.52 + i * 0.15, 0.52, 0);
        ring.rotation.y = Math.PI / 2;
        g.add(ring);
      }
      const plunger = cyl(0.11, 0.11, 0.55, METAL(), 0.55, 0.52, 0, 18);
      plunger.rotation.z = Math.PI / 2;
      g.add(plunger);
      g.add(box(0.14, 0.5, 0.5, mat("#39415a", 0.45), -0.68, 0.52, 0));
      break;
    }
    case "relay": {
      const channels = comp.type === "relay_4channel" ? 4 : comp.type === "relay_2channel" ? 2 : 1;
      const bw = Math.max(1.0, channels * 0.52 + 0.3);
      pcb(g, comp, bw, 1.0);
      for (let i = 0; i < channels; i++) {
        const x = channels === 1 ? -0.18 : -bw / 2 + 0.42 + i * 0.52;
        g.add(box(0.44, 0.52, 0.62, mat("#1450a0", 0.4), x, 0.62, -0.08));
        const t = flatLabel("5V", 0.34);
        t.position.set(x, 0.9, -0.08);
        g.add(t);
      }
      terminalBlock(g, 0, 0.5, 0.42, Math.min(6, channels * 2 + 1));
      break;
    }
    case "battery_pack": case "aa_pack": {
      const cells = shape === "aa_pack" ? (parseInt(comp.props.variant ?? "4", 10) || 4) : 2;
      g.add(box(cells * 0.34 + 0.24, 0.3, 0.78, DARK(), 0, 0.3, 0));
      for (let i = 0; i < cells; i++) {
        const x = (i - (cells - 1) / 2) * 0.34;
        const cell = cyl(0.15, 0.15, 0.72, sharedMat(i % 2 ? "#7a1e2b" : "#102a5c", "plastic"), x, 0.58, 0, 24);
        cell.rotation.x = Math.PI / 2;
        g.add(cell);
        g.add(cyl(0.06, 0.06, 0.08, METAL(), x, 0.58, 0.4, 12));
      }
      g.add(box(0.1, 0.08, 0.5, mat("#d32f2f", 0.5), cells * 0.2, 0.5, 0.55));
      g.add(box(0.1, 0.08, 0.5, DARK(), -cells * 0.2, 0.5, 0.55));
      break;
    }
    case "nine_volt": {
      g.add(box(0.62, 1.0, 0.42, mat("#232833", 0.4), 0, 0.66, 0));
      g.add(box(0.62, 0.34, 0.43, mat("#c9a227", 0.4), 0, 1.0, 0));
      g.add(cyl(0.09, 0.09, 0.1, METAL(), -0.15, 1.22, 0, 16));
      const hex = cyl(0.11, 0.11, 0.1, METAL(), 0.16, 1.22, 0, 6);
      g.add(hex);
      const t = flatLabel("9V", 0.44);
      t.position.set(0, 0.66, 0.24);
      t.rotation.x = 0;
      g.add(t);
      break;
    }
    case "lipo": {
      g.add(box(1.05, 0.34, 0.72, mat("#c8ccd4", 0.35, 0.6), 0, 0.42, 0));
      g.add(box(1.06, 0.2, 0.73, mat("#7a1e2b", 0.45), 0, 0.42, 0));
      g.add(box(0.12, 0.07, 0.44, mat("#d32f2f", 0.5), 0.62, 0.5, 0.14));
      g.add(box(0.12, 0.07, 0.44, DARK(), 0.62, 0.5, -0.14));
      g.add(box(0.2, 0.16, 0.3, mat("#f2f0e9", 0.45), 0.72, 0.5, 0));
      break;
    }
    case "solar": {
      const tex = canvasTexture(512, 320, (ctx) => {
        ctx.fillStyle = "#102a5c";
        ctx.fillRect(0, 0, 512, 320);
        ctx.strokeStyle = "rgba(180,210,255,0.85)";
        ctx.lineWidth = 4;
        for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, 320); ctx.stroke(); }
        for (let i = 0; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(0, i * 160); ctx.lineTo(512, i * 160); ctx.stroke(); }
        ctx.fillStyle = "rgba(255,214,10,0.9)";
        ctx.font = "700 34px system-ui, sans-serif";
        ctx.fillText(comp.props.variant ?? "SOLAR", 24, 292);
      });
      const watts = parseFloat((comp.props.variant ?? "2W").split(" ").pop() ?? "2") || 2;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1 + watts * 0.22, 0.09, 0.8 + watts * 0.1),
        [METAL(), METAL(), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.14, metalness: 0.25, clearcoat: 0.85, clearcoatRoughness: 0.2, envMapIntensity: 1.2 }), mat("#e8ecf4"), METAL(), METAL()]);
      panel.position.y = 0.55;
      panel.rotation.x = -0.32;
      panel.castShadow = true;
      g.add(panel);
      for (const dx of [-0.6, 0.6]) {
        const leg = box(0.08, 0.55, 0.08, METAL(), dx, 0.28, 0.32);
        leg.rotation.x = 0.3;
        g.add(leg);
      }
      break;
    }
    case "pir_dome": {
      pcb(g, comp, w, d);
      dome(g, 0, 0.42, -0.05, (comp.props.variant ?? "").includes("wide") ? 0.44 : 0.36, "#f2f0e9", 0.92);
      chip(g, -w * 0.28, 0.44, d * 0.22, 0.34, 0.26);
      g.add(cyl(0.09, 0.09, 0.2, mat("#f5c518", 0.45), w * 0.32, 0.46, d * 0.2, 16));
      break;
    }
    case "gas_can": {
      pcb(g, comp, w, d);
      const canMat = new THREE.MeshStandardMaterial({
        map: meshTexture(), bumpMap: meshTexture(), bumpScale: 0.5,
        roughness: 0.42, metalness: 0.85, envMapIntensity: 1.0,
      });
      g.add(cyl(0.3, 0.32, 0.52, canMat, -0.15, 0.66, -0.05, 28));
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 32), mat("#5a6270", 0.4, 0.8));
        ring.position.set(-0.15, 0.5 + i * 0.16, -0.05);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      g.add(cyl(0.1, 0.1, 0.18, mat("#2456c8", 0.45), w * 0.32, 0.46, d * 0.18, 16));
      break;
    }
    case "probe": {
      pcb(g, comp, w, d);
      chip(g, -w * 0.22, 0.44, 0, 0.4, 0.3);
      const cable = cyl(0.045, 0.045, (comp.props.variant ?? "").includes("3m") ? 1.5 : 0.85, DARK(), w * 0.32, 0.44, 0.35, 10);
      cable.rotation.z = Math.PI / 2.4;
      g.add(cable);
      const tip = cyl(0.09, 0.11, 0.62, METAL(), w * 0.62, 0.3, 0.62, 18);
      tip.rotation.z = Math.PI / 3;
      g.add(tip);
      if (comp.type === "capacitive_soil_v2" || (comp.type === "soil_moisture" && (comp.props.variant ?? "").includes("capacitive"))) {
        g.add(box(0.42, 0.06, 1.0, mat("#14666b", 0.45), 0, 0.3, 0.8));
      } else if (comp.type === "soil_moisture" || comp.type === "water_level") {
        for (const dx of [-0.16, 0.16]) {
          g.add(box(0.14, 0.06, 0.95, mat("#c9a227", 0.35, 0.7), dx, 0.3, 0.75));
        }
      }
      break;
    }
    case "rain_plate": {
      pcb(g, comp, w, d);
      const plate = box(0.95, 0.07, 0.8, mat("#17233b", 0.4), 0, 0.62, -0.1);
      plate.rotation.x = -0.25;
      g.add(plate);
      for (let i = 0; i < 5; i++) {
        const trace = box(0.8, 0.03, 0.07, GOLD(), 0, 0.68 - i * 0.035, -0.38 + i * 0.15);
        trace.rotation.x = -0.25;
        g.add(trace);
      }
      break;
    }
    case "flex_strip": {
      const strip = box((comp.props.variant ?? "").includes("11cm") ? 2.0 : 1.5, 0.06, 0.42, mat(comp.type === "force_sensor_fsr" ? "#39415a" : "#d9d4c5", 0.45), 0, 0.48, 0);
      strip.rotation.z = 0.16;
      g.add(strip);
      for (let i = 0; i < 6; i++) {
        const seg = box(0.18, 0.04, 0.34, mat("#8a8d91", 0.4, 0.5), -0.62 + i * 0.25, 0.52 + i * 0.04, 0);
        seg.rotation.z = 0.16;
        g.add(seg);
      }
      if (comp.type === "force_sensor_fsr") g.add(cyl((comp.props.variant ?? "").includes("38") ? 0.42 : 0.3, (comp.props.variant ?? "").includes("38") ? 0.42 : 0.3, 0.08, mat("#7a1e2b", 0.45), 0.45, 0.62, 0, 28));
      g.add(box(0.3, 0.1, 0.5, DARK(), -0.85, 0.36, 0));
      break;
    }
    case "load_bar": {
      g.add(box(1.6, 0.3, 0.42, METAL(), -0.15, 0.48, -0.15));
      g.add(cyl(0.13, 0.13, 0.34, DARK(), -0.15, 0.48, -0.15, 20));
      for (const dx of [-0.75, 0.45]) g.add(cyl(0.07, 0.07, 0.36, DARK(), dx, 0.48, -0.15, 14));
      pcb(g, comp, 0.8, 0.7, 0.3);
      g.children[g.children.length - 1]!.position.set(0.55, 0.3, 0.42);
      chip(g, 0.55, 0.46, 0.42, 0.36, 0.26);
      break;
    }
    case "flow": {
      g.add(cyl(0.36, 0.36, 0.85, mat("#232833", 0.45), 0, 0.52, 0, 28));
      for (const sx of [-1, 1]) {
        const pipeR = (comp.props.variant ?? "").includes("3/4") ? 0.23 : 0.17;
        const pipe = cyl(pipeR, pipeR, 0.55, mat("#39415a", 0.45), sx * 0.62, 0.52, 0, 20);
        pipe.rotation.z = Math.PI / 2;
        g.add(pipe);
        for (let i = 0; i < 3; i++) {
          const thread = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 24), mat("#5a6270", 0.4));
          thread.position.set(sx * (0.48 + i * 0.14), 0.52, 0);
          thread.rotation.y = Math.PI / 2;
          g.add(thread);
        }
      }
      g.add(box(0.4, 0.3, 0.4, mat("#1450a0", 0.45), 0, 0.98, 0));
      break;
    }
    case "wind_cups": {
      g.add(cyl(0.07, 0.09, 0.85, METAL(), 0, 0.55, 0, 14));
      g.add(cyl(0.16, 0.16, 0.2, DARK(), 0, 1.02, 0, 20));
      const cups = (comp.props.variant ?? "").includes("5-cup") ? 5 : 3;
      for (let i = 0; i < cups; i++) {
        const holder = new THREE.Group();
        holder.position.y = 1.12;
        holder.rotation.y = (i / cups) * Math.PI * 2;
        const arm = cyl(0.03, 0.03, 0.55, METAL(), 0.28, 0, 0, 8);
        arm.rotation.z = Math.PI / 2;
        holder.add(arm);
        const cup = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14, 0, Math.PI), mat("#f2f0e9", 0.4));
        cup.position.set(0.58, 0, 0);
        cup.rotation.z = Math.PI / 2;
        cup.castShadow = true;
        holder.add(cup);
        g.add(holder);
      }
      g.add(cyl(0.3, 0.36, 0.24, DARK(), 0, 0.18, 0, 24));
      break;
    }
    case "lidar": {
      g.add(cyl(0.44, 0.48, 0.3, DARK(), 0, 0.32, 0, 32));
      g.add(cyl(0.38, 0.42, 0.55, mat("#39415a", 0.35), 0, 0.75, 0, 32));
      g.add(box(0.2, 0.24, 0.08, new THREE.MeshStandardMaterial({ color: "#5db9ff", emissive: "#1d6fb8", emissiveIntensity: 0.8 }), 0, 0.78, 0.4));
      g.add(cyl(0.3, 0.34, 0.12, mat("#d32f2f", 0.4), 0, 1.08, 0, 32));
      break;
    }
    case "camera": {
      pcb(g, comp, w, d);
      g.add(box(0.55, 0.34, 0.55, DARK(), 0, 0.55, -0.05));
      const lensR = (comp.props.variant ?? "").includes("OV2640") ? 0.26 : 0.2;
      const lens = cyl(lensR, lensR + 0.04, 0.34, mat("#17233b", 0.25, 0.4), 0, 0.88, -0.05, 28);
      g.add(lens);
      const glass = cyl(0.14, 0.14, 0.05, new THREE.MeshStandardMaterial({ color: "#3a6ad9", emissive: "#1d3a8a", emissiveIntensity: 0.7, roughness: 0.15 }), 0, 1.06, -0.05, 28);
      g.add(glass);
      break;
    }
    case "fingerprint": {
      g.add(box(0.85, 0.85, 0.3, mat("#232833", 0.4), 0, 0.66, 0));
      if ((comp.props.variant ?? "").includes("capacitive")) {
        g.add(box(0.52, 0.52, 0.06, mat("#39415a", 0.3), 0, 0.72, 0.17));
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 12, 36), mat("#5db9ff", 0.3));
      ring.position.set(0, 0.72, 0.17);
      g.add(ring);
      g.add(cyl(0.24, 0.24, 0.06, mat("#39415a", 0.3), 0, 0.72, 0.16, 28));
      g.children[g.children.length - 1]!.rotation.x = Math.PI / 2;
      g.add(box(0.5, 0.24, 0.5, DARK(), 0, 0.14, 0));
      break;
    }
    case "rfid_plate": {
      pcb(g, comp, 1.55, 1.05);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.09, 0.028, 8, 40), GOLD());
        ring.position.set(-0.3, 0.42, 0);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      chip(g, 0.45, 0.46, 0.15, 0.42, 0.32);
      const card = (comp.props.variant ?? "").includes("fob")
        ? cyl(0.24, 0.24, 0.08, mat("#2456c8", 0.4), 0.15, 0.78, -0.35, 28)
        : box(0.72, 0.04, 0.48, mat("#f2f0e9", 0.35), 0.15, 0.78, -0.35);
      card.rotation.set(-0.2, 0.3, 0.08);
      g.add(card);
      break;
    }
    case "antenna": {
      pcb(g, comp, w, d);
      chip(g, -w * 0.15, 0.46, 0, 0.46, 0.36);
      const shield = box(0.52, 0.2, 0.44, METAL(), w * 0.24, 0.48, -d * 0.14);
      g.add(shield);
      const aerial = cyl(0.035, 0.05, (comp.props.variant ?? "").includes("SMA") ? 1.45 : 0.95, DARK(), w * 0.42, 0.95, -d * 0.3, 12);
      aerial.rotation.z = -0.22;
      g.add(aerial);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat("#d32f2f", 0.4));
      tip.position.set(w * 0.42 + 0.21, 1.42, -d * 0.3);
      g.add(tip);
      headerRow(g, 0, 0.42, d / 2 - 0.12, 5);
      break;
    }
    case "gps_patch": {
      pcb(g, comp, w, d);
      g.add(box(0.52, 0.2, 0.52, mat("#e8e2d0", 0.35), -w * 0.18, 0.48, -0.05));
      g.add(box(0.4, 0.06, 0.4, mat("#c9a227", 0.35, 0.6), -w * 0.18, 0.6, -0.05));
      chip(g, w * 0.3, 0.46, 0.1, 0.36, 0.3);
      g.add(cyl(0.11, 0.11, 0.08, METAL(), w * 0.32, 0.42, -d * 0.28, 18));
      if ((comp.props.variant ?? "").includes("external")) {
        g.add(cyl(0.3, 0.34, 0.22, DARK(), w * 0.75, 0.32, -d * 0.55, 28));
        const gpsCable = cyl(0.03, 0.03, 0.8, DARK(), w * 0.55, 0.36, -d * 0.42, 8);
        gpsCable.rotation.z = Math.PI / 2.3;
        g.add(gpsCable);
      }
      break;
    }
    case "smartphone": {
      g.add(box(0.82, 1.55, 0.12, DARK(), 0, 0.95, 0));
      const tex = canvasTexture(320, 600, (ctx) => {
        ctx.fillStyle = "#102a5c";
        ctx.fillRect(0, 0, 320, 600);
        ctx.fillStyle = "#ffd60a";
        ctx.font = "700 40px system-ui, sans-serif";
        ctx.fillText("KRIYAAVID", 34, 80);
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 30px system-ui, sans-serif";
        ctx.fillText("Circuit App", 34, 130);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ["#22e06c", "#5db9ff", "#ff9db1"][i] ?? "#fff";
          ctx.beginPath();
          ctx.roundRect(34, 180 + i * 120, 252, 84, 24);
          ctx.fill();
        }
        ctx.fillStyle = "#102a5c";
        ctx.font = "700 30px system-ui, sans-serif";
        ctx.fillText("▶ Run", 54, 236);
        ctx.fillText("Serial", 54, 356);
        ctx.fillText("Parts 206", 54, 476);
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.4), new THREE.MeshBasicMaterial({ map: tex }));
      screen.position.set(0, 0.95, 0.07);
      g.add(screen);
      g.add(box(0.5, 0.3, 0.5, mat("#39415a", 0.5), 0, 0.15, -0.1));
      break;
    }
    case "lcd": {
      pcb(g, comp, Math.max(1.6, w), 0.95);
      const rows = comp.type === "lcd_20x4" ? ["KRIYAAVID LAB", "Std 3-12 · 20x4", "Temp 28.5 C", "Ready"] : ["KRIYAAVID LAB", "Hello, World!"];
      screenPanel(g, Math.max(1.45, w * 0.92), 0.68, 0.48,
        (comp.props.variant ?? "").includes("green") ? "#1e7a46" : "#1d4e89", "#e8fbff", rows);
      if ((comp.props.variant ?? "").includes("parallel")) headerRow(g, 0, 0.42, -0.42, 8);
      g.add(cyl(0.1, 0.1, 0.16, mat("#2456c8", 0.45), -w * 0.42, 0.44, 0.38, 16));
      break;
    }
    case "oled": case "tft": case "epaper": {
      pcb(g, comp, w, d);
      const inches = parseFloat(comp.props.variant ?? "1") || 1;
      const sizeScale = Math.max(0.75, Math.min(1.5, inches / 1.3));
      if (shape === "oled") screenPanel(g, w * 0.82 * sizeScale, d * 0.62 * sizeScale, 0.46, "#05070a", "#f4f8ff", ["OLED 128x64", "KRIYAAVID"]);
      else if (shape === "tft") screenPanel(g, w * 0.86 * sizeScale, d * 0.72 * sizeScale, 0.46, "#7a1e2b", "#ffffff", ["TFT COLOUR", "BUILD FUTURE"]);
      else screenPanel(g, w * 0.86, d * 0.72, 0.46,
        (comp.props.variant ?? "").includes("red") ? "#fdf0f0" : "#f2f0e9",
        (comp.props.variant ?? "").includes("red") ? "#7a1e2b" : "#171717", ["e-Paper", "Std 3-12"]);
      headerRow(g, 0, 0.42, -d / 2 + 0.1, (comp.props.variant ?? "").includes("SPI") ? 7 : 4);
      break;
    }
    case "seven_seg": {
      const digits = comp.type === "seven_seg_4digit" ? 4 : 1;
      const bw = digits === 4 ? 1.45 : 0.72;
      if (digits === 4) pcb(g, comp, bw + 0.2, 0.95);
      g.add(box(bw, 0.34, 0.85, DARK(), 0, digits === 4 ? 0.55 : 0.5, 0));
      const tex = canvasTexture(512, 256, (ctx) => {
        ctx.fillStyle = "#14060a";
        ctx.fillRect(0, 0, 512, 256);
        ctx.fillStyle = "#ff2d20";
        ctx.font = "700 170px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(digits === 4 ? "12:45" : "8", 256, 195);
      });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.92, 0.68), new THREE.MeshBasicMaterial({ map: tex }));
      face.rotation.x = -Math.PI / 2;
      face.position.y = (digits === 4 ? 0.55 : 0.5) + 0.18;
      g.add(face);
      if (digits === 1) for (let i = 0; i < 5; i++) {
        g.add(box(0.04, 0.3, 0.04, METAL(), -0.28 + i * 0.14, 0.18, -0.5));
        g.add(box(0.04, 0.3, 0.04, METAL(), -0.28 + i * 0.14, 0.18, 0.5));
      }
      break;
    }
    case "dot_matrix": case "led_matrix": {
      const modules = shape === "dot_matrix" ? ((comp.props.variant ?? "").includes("8") ? 8 : 4) : 1;
      const bw = modules > 1 ? modules * 0.48 : 1.15;
      pcb(g, comp, bw, modules > 1 ? 0.95 : 1.15);
      for (let mIdx = 0; mIdx < modules; mIdx++) {
        const cx = modules > 1 ? -bw / 2 + 0.24 + mIdx * 0.48 : 0;
        const size = modules > 1 ? 0.42 : 0.92;
        g.add(box(size, 0.24, size, DARK(), cx, 0.52, 0));
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const on = (r * 8 + c + mIdx * 3) % 5 === 0 || r === c;
            const dot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.038, 10, 8),
              new THREE.MeshStandardMaterial({ color: on ? "#ff2d20" : "#3a2028", emissive: on ? "#ff2d20" : "#000000", emissiveIntensity: on ? 1.1 : 0 }));
            dot.position.set(cx - size / 2 + (c + 0.5) * (size / 8), 0.66, -size / 2 + (r + 0.5) * (size / 8));
            g.add(dot);
          }
        }
      }
      break;
    }
    case "led_bar": {
      g.add(box(1.55, 0.3, 0.55, DARK(), 0, 0.48, 0));
      const colors = ["#22e06c", "#22e06c", "#a8e063", "#f5c518", "#f5c518", "#ef7d1a", "#ef7d1a", "#ff2d20", "#ff2d20", "#ff2d20"];
      for (let i = 0; i < 10; i++) {
        const c = variantColor(comp, colors[i] ?? "#ff2d20");
        g.add(box(0.11, 0.1, 0.4, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.75 }), -0.68 + i * 0.15, 0.66, 0));
        g.add(box(0.035, 0.3, 0.035, METAL(), -0.68 + i * 0.15, 0.2, 0.38));
      }
      break;
    }
    case "led_strip": {
      const count = comp.type === "neopixel_strip" ? 8
        : Math.min(30, variantCount(comp, 10));
      const bw = Math.min(2.2, 0.24 * count + 0.2);
      g.add(box(bw, 0.09, 0.42, mat("#f2f0e9", 0.45), 0, 0.4, 0));
      const hues = ["#ff2d20", "#ef7d1a", "#f5c518", "#22e06c", "#5db9ff", "#7b3fa0"];
      for (let i = 0; i < count; i++) {
        const c = hues[i % hues.length] ?? "#fff";
        const x = -bw / 2 + (i + 0.5) * (bw / count);
        g.add(box(0.15, 0.12, 0.24, new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: c, emissiveIntensity: 1.0 }), x, 0.5, 0));
      }
      break;
    }
    case "led_ring": {
      // Larger ring defaults to 24 pixels (16-pixel variant).
      const count = comp.type === "led_ring_16" ? variantCount(comp, 24) : 12;
      const ringR = count === 24 ? 0.68 : count === 16 ? 0.56 : 0.463;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.13, 12, 48), mat("#f2f0e9", 0.45));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.42;
      ring.castShadow = true;
      g.add(ring);
      const hues = ["#ff2d20", "#ef7d1a", "#f5c518", "#22e06c", "#5db9ff", "#7b3fa0"];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const c = hues[i % hues.length] ?? "#fff";
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10),
          new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: c, emissiveIntensity: 1.1 }));
        dot.position.set(Math.cos(a) * ringR, 0.56, Math.sin(a) * ringR);
        g.add(dot);
      }
      break;
    }
    case "traffic": {
      pcb(g, comp, 0.85, 1.25);
      g.add(box(0.55, 0.22, 1.05, DARK(), 0, 0.5, 0));
      for (const [dz, c] of [[-0.34, "#ff2d20"], [0, "#f5c518"], [0.34, "#22e06c"]] as const) {
        dome(g, 0, 0.62, dz, 0.16, c);
      }
      break;
    }
    case "laser": {
      pcb(g, comp, w, d);
      const barrel = cyl(0.14, 0.16, 0.62, mat("#c9a227", 0.3, 0.85), 0.25, 0.58, -0.1, 20);
      barrel.rotation.z = Math.PI / 2;
      g.add(barrel);
      const beam = cyl(0.018, 0.018, 0.85, new THREE.MeshBasicMaterial({ color: (comp.props.variant ?? "").includes("green") ? "#22e06c" : "#ff2d20" }), 0.95, 0.58, -0.1, 8);
      beam.rotation.z = Math.PI / 2;
      g.add(beam);
      chip(g, -w * 0.3, 0.44, 0.12, 0.34, 0.26);
      break;
    }
    case "sd_module": {
      pcb(g, comp, w, d);
      g.add(box(0.72, 0.16, 0.62, METAL(), 0.05, 0.46, -0.05));
      g.add(box(0.6, 0.06, 0.5, DARK(), 0.05, 0.56, -0.05));
      const card = box(0.44, 0.05, 0.5, mat("#232833", 0.4), 0.05, 0.5, 0.55);
      g.add(card);
      break;
    }
    case "rtc_coin": {
      pcb(g, comp, w, d);
      g.add(cyl(0.3, 0.3, 0.1, METAL(), -w * 0.22, 0.46, -0.05, 32));
      g.add(cyl(0.24, 0.24, 0.12, mat("#e8ecf4", 0.3, 0.7), -w * 0.22, 0.48, -0.05, 32));
      chip(g, w * 0.3, 0.46, 0.08, 0.36, 0.3);
      g.add(cyl(0.09, 0.09, 0.24, mat("#2456c8", 0.4), w * 0.32, 0.48, -d * 0.28, 16));
      break;
    }
    case "peltier": {
      const peltierSize = (comp.props.variant ?? "").includes("12710") ? 1.2 : 1.0;
      g.add(box(peltierSize, 0.14, peltierSize, mat("#e8ecf4", 0.3), 0, 0.52, 0));
      g.add(box(1.0, 0.14, 1.0, mat("#f2f0e9", 0.35), 0, 0.3, 0));
      for (let i = 0; i < 5; i++) {
        g.add(box(0.12, 0.12, 0.9, mat("#8a8d91", 0.4, 0.5), -0.4 + i * 0.2, 0.41, 0));
      }
      g.add(box(0.1, 0.07, 0.55, mat("#d32f2f", 0.5), 0.62, 0.42, 0.16));
      g.add(box(0.1, 0.07, 0.55, DARK(), 0.62, 0.42, -0.16));
      break;
    }
    case "coil": {
      g.add(cyl(0.34, 0.38, 0.7, mat("#39415a", 0.4, 0.4), 0, 0.55, 0, 28));
      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 10, 36), mat("#c97b1e", 0.35, 0.7));
        ring.position.y = 0.32 + i * 0.13;
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      g.add(cyl(0.16, 0.16, 0.12, METAL(), 0, 0.95, 0, 20));
      break;
    }
    case "vibration_coin": {
      if ((comp.props.variant ?? "").includes("cylinder")) {
        const vibBody = cyl(0.2, 0.2, 0.85, METAL(), 0, 0.45, 0, 24);
        vibBody.rotation.z = Math.PI / 2;
        g.add(vibBody);
      } else {
        g.add(cyl(0.34, 0.34, 0.18, METAL(), 0, 0.42, 0, 32));
      }
      g.add(cyl(0.2, 0.2, 0.06, mat("#8a8d91", 0.35, 0.8), 0, 0.53, 0, 24));
      g.add(box(0.09, 0.06, 0.55, mat("#d32f2f", 0.5), 0.45, 0.42, 0.14));
      g.add(box(0.09, 0.06, 0.55, mat("#2456c8", 0.5), 0.45, 0.42, -0.14));
      break;
    }
    case "heatsink_module": {
      pcb(g, comp, Math.max(1.35, w), 1.05);
      // finned heatsink
      g.add(box(0.75, 0.14, 0.6, METAL(), -0.25, 0.55, -0.1));
      for (let i = 0; i < 6; i++) g.add(box(0.07, 0.42, 0.6, METAL(), -0.55 + i * 0.12, 0.82, -0.1));
      chip(g, 0.45, 0.46, 0.18, 0.4, 0.3);
      g.add(cyl(0.11, 0.11, 0.3, mat("#17233b", 0.4), 0.55, 0.52, -0.28, 18));
      terminalBlock(g, 0.1, 0.5, 0.42, 4);
      break;
    }
    case "terminal_module": {
      pcb(g, comp, Math.max(1.45, w), 1.05);
      chip(g, -0.3, 0.48, -0.12, 0.5, 0.38);
      g.add(cyl(0.1, 0.1, 0.26, mat("#2456c8", 0.4), 0.42, 0.5, -0.25, 18));
      if (comp.type === "pca9685_servo_driver") {
        for (let i = 0; i < 8; i++) headerRow(g, -0.72 + i * 0.2, 0.44, 0.36, 1);
        terminalBlock(g, 0.62, 0.5, 0.3, 2);
        if ((comp.props.variant ?? "").includes("chained")) {
          const second = box(1.45, 0.12, 1.05, mat("#3b2a6b", 0.45), 0, 0.16, 0.95);
          g.add(second);
          for (let i = 0; i < 8; i++) headerRow(g, -0.72 + i * 0.2, 0.3, 1.3, 1);
        }
      } else {
        terminalBlock(g, 0.25, 0.5, 0.38, 3);
        headerRow(g, -0.45, 0.42, 0.38, 4);
      }
      break;
    }
    case "usb_module": {
      pcb(g, comp, w, d);
      g.add(box(0.52, 0.24, 0.5, METAL(), -w * 0.28, 0.48, 0));
      g.add(box(0.4, 0.1, 0.34, DARK(), -w * 0.28, 0.48, 0.28));
      chip(g, w * 0.3, 0.46, 0, 0.36, 0.3);
      terminalBlock(g, w * 0.28, 0.5, d * 0.32, 2);
      break;
    }
    case "charger": {
      pcb(g, comp, Math.max(1.45, w), 1.0);
      g.add(box((comp.props.variant ?? "").includes("micro") ? 0.42 : 0.5, 0.24, 0.48, METAL(), -0.55, 0.48, -0.1));
      chip(g, 0.05, 0.46, -0.12, 0.42, 0.32);
      const ledDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10),
        new THREE.MeshStandardMaterial({ color: "#ff2d20", emissive: "#ff2d20", emissiveIntensity: 1.2 }));
      ledDot.position.set(0.45, 0.44, 0.28);
      g.add(ledDot);
      const ledDot2 = ledDot.clone();
      (ledDot2.material as THREE.MeshStandardMaterial) = new THREE.MeshStandardMaterial({ color: "#22e06c", emissive: "#22e06c", emissiveIntensity: 0.4 });
      ledDot2.position.x = 0.62;
      g.add(ledDot2);
      terminalBlock(g, 0.45, 0.5, -0.3, 2);
      break;
    }
    case "converter": {
      pcb(g, comp, Math.max(1.3, w), 1.0);
      const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.11, 14, 36), mat("#2e7d5b", 0.45));
      toroid.position.set(-0.35, 0.58, -0.08);
      toroid.rotation.x = Math.PI / 2;
      toroid.castShadow = true;
      g.add(toroid);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.add(cyl(0.035, 0.035, 0.2, mat("#c97b1e", 0.35, 0.7), -0.35 + Math.cos(a) * 0.24, 0.58, -0.08 + Math.sin(a) * 0.24, 8));
      }
      g.add(cyl(0.14, 0.14, 0.42, mat("#17233b", 0.4), 0.42, 0.58, -0.22, 20));
      g.add(box(0.34, 0.3, 0.34, mat("#2456c8", 0.45), 0.42, 0.52, 0.28));
      g.add(cyl(0.1, 0.1, 0.1, METAL(), 0.42, 0.72, 0.28, 16));
      terminalBlock(g, -0.45, 0.5, 0.38, 2);
      break;
    }
    case "dht_box": {
      g.add(box(0.68, 0.95, 0.34, mat(comp.type === "dht11" ? "#5db9ff" : "#f2f0e9", 0.45), 0, 0.72, 0));
      for (let i = 0; i < 4; i++) {
        g.add(box(0.5, 0.07, 0.04, mat("#39415a", 0.5), 0, 0.5 + i * 0.18, 0.18));
      }
      for (const dx of [-0.18, 0, 0.18]) g.add(box(0.05, 0.36, 0.04, METAL(), dx, 0.18, 0.28));
      break;
    }
    case "mic_capsule": {
      pcb(g, comp, w, d);
      g.add(cyl(0.17, 0.17, 0.3, METAL(), -w * 0.28, 0.55, -0.08, 24));
      g.add(cyl(0.13, 0.13, 0.05, mat("#5a6270", 0.5), -w * 0.28, 0.72, -0.08, 24));
      chip(g, w * 0.22, 0.46, 0.1, 0.4, 0.3);
      g.add(cyl(0.1, 0.1, 0.18, mat("#2456c8", 0.45), w * 0.36, 0.46, -d * 0.26, 16));
      break;
    }
    case "touch_pad": {
      pcb(g, comp, w, d);
      const pad = cyl(0.34, 0.34, 0.07, mat("#c9a227", 0.3, 0.75), 0, 0.42, -0.08, 36);
      g.add(pad);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 40), mat("#102a5c", 0.4));
      ring.position.set(0, 0.47, -0.08);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      chip(g, w * 0.3, 0.44, d * 0.26, 0.3, 0.24);
      break;
    }
    case "limit_arm": {
      g.add(box(0.85, 0.42, 0.42, mat("#232833", 0.5), -0.1, 0.45, 0));
      const arm = box(0.95, 0.07, 0.16, METAL(), 0.42, 0.78, 0);
      arm.rotation.z = 0.38;
      g.add(arm);
      const roller = cyl(0.13, 0.13, 0.14, mat("#d32f2f", 0.4), 0.82, 0.97, 0, 20);
      if ((comp.props.variant ?? "").includes("straight")) roller.visible = false;
      roller.rotation.x = Math.PI / 2;
      g.add(roller);
      for (const dx of [-0.35, -0.05, 0.25]) g.add(box(0.05, 0.3, 0.04, METAL(), dx, 0.16, 0.34));
      break;
    }
    case "float_ball": {
      g.add(cyl(0.05, 0.05, 0.95, METAL(), 0, 0.62, 0, 12));
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20), mat("#f2f0e9", 0.35));
      ball.position.y = 0.42;
      if ((comp.props.variant ?? "").includes("horizontal")) { ball.position.x = 0.45; ball.scale.x = 1.35; }
      ball.scale.y = 0.78;
      ball.castShadow = true;
      g.add(ball);
      g.add(cyl(0.14, 0.16, 0.22, mat("#2456c8", 0.45), 0, 1.12, 0, 18));
      break;
    }
    case "door_contact": {
      g.add(box(0.95, 0.3, 0.42, mat("#f2f0e9", 0.4), -0.35, 0.42, 0));
      g.add(box(0.95, 0.3, 0.42, mat("#e3ded0", 0.4), 0.72, 0.42, 0));
      g.add(box(0.08, 0.34, 0.46, mat("#d32f2f", 0.4), 0.16, 0.42, 0));
      g.add(box(0.09, 0.06, 0.55, mat("#39415a", 0.5), -0.95, 0.42, 0.16));
      break;
    }
    case "glass_fuse": {
      const tube = cyl(0.13, 0.13, 0.85, new THREE.MeshStandardMaterial({ color: "#d8ecf5", roughness: 0.1, transparent: true, opacity: 0.45 }), 0, 0.48, 0, 24);
      tube.rotation.z = Math.PI / 2;
      g.add(tube);
      const wire = cyl(0.018, 0.018, 0.8, mat("#8a5a12", 0.35, 0.8), 0, 0.48, 0, 8);
      wire.rotation.z = Math.PI / 2;
      g.add(wire);
      for (const sx of [-1, 1]) {
        const capEnd = cyl(0.145, 0.145, 0.2, METAL(), sx * 0.5, 0.48, 0, 24);
        capEnd.rotation.z = Math.PI / 2;
        g.add(capEnd);
        g.add(cyl(0.02, 0.02, 0.32, METAL(), sx * 0.66, 0.3, 0.28, 8));
      }
      break;
    }
    case "inductor": {
      g.add(cyl(0.3, 0.32, 0.55, mat("#2e7d5b", 0.45), 0, 0.55, 0, 28));
      const windings = (comp.props.variant ?? "").includes("1mH") ? 7 : (comp.props.variant ?? "").includes("100") ? 5 : 3;
      for (let i = 0; i < windings; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 10, 36), mat("#c97b1e", 0.35, 0.7));
        ring.position.y = 0.34 + i * (0.42 / windings);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      for (const dx of [-0.14, 0.14]) g.add(cyl(0.02, 0.02, 0.36, METAL(), dx, 0.16, 0.3, 8));
      break;
    }
    case "dfplayer": {
      pcb(g, comp, Math.max(1.35, w), 1.0);
      chip(g, -0.3, 0.48, -0.1, 0.52, 0.4);
      g.add(box(0.62, 0.16, 0.55, METAL(), 0.42, 0.46, -0.12));
      g.add(box(0.5, 0.06, 0.44, DARK(), 0.42, 0.56, -0.12));
      headerRow(g, -0.4, 0.42, 0.4, 4);
      headerRow(g, 0.45, 0.42, 0.4, 4);
      break;
    }
    case "esc": {
      g.add(box(1.35, 0.32, 0.75, mat("#232833", 0.45), 0, 0.5, 0));
      g.add(box(1.2, 0.1, 0.6, mat("#7a1e2b", 0.4), 0, 0.7, 0));
      for (const [dx, c] of [[-0.3, "#d32f2f"], [0, "#f5c518"], [0.3, "#232833"]] as const) {
        g.add(box((comp.props.variant ?? "").includes("40A") ? 0.18 : 0.12, 0.1, 0.6, mat(c, 0.5), 0.85, 0.55, dx));
      }
      g.add(box(0.12, 0.1, 0.6, mat("#d32f2f", 0.5), -0.85, 0.55, 0.18));
      g.add(box(0.12, 0.1, 0.6, DARK(), -0.85, 0.55, -0.18));
      const t = flatLabel(comp.props.variant ?? "ESC 30A", 0.8);
      t.position.set(0, 0.77, 0);
      g.add(t);
      break;
    }
    case "pushbutton": {
      g.add(box(0.62, 0.28, 0.62, mat("#232833", 0.55), 0, 0.2, 0));
      g.add(cyl(0.2, 0.22, 0.2, mat(variantColor(comp, "#7f1d2d"), 0.4), 0, 0.46, 0, 28));
      for (const dx of [-0.18, 0.18]) g.add(box(0.05, 0.3, 0.04, METAL(), dx, 0.14, 0.4));
      break;
    }
    case "pot": {
      g.add(cyl(0.34, 0.36, 0.28, mat("#2456c8", 0.5), 0, 0.22, 0));
      g.add(cyl(0.27, 0.29, 0.3, mat("#1c2027", 0.45), 0, 0.52, 0, 28));
      g.add(box(0.07, 0.05, 0.24, mat("#ffd60a", 0.4), 0, 0.68, -0.13));
      break;
    }
    case "ultrasonic": {
      g.add(box(1.35, 0.12, 0.7, mat("#1450a0", 0.5), 0, 0.42, 0));
      for (const dx of [-0.34, 0.34]) {
        g.add(cyl(0.24, 0.24, 0.3, METAL(), dx, 0.62, -0.05, 28));
        g.add(cyl(0.17, 0.17, 0.05, mat("#5a6270", 0.4, 0.8), dx, 0.78, -0.05, 28));
      }
      break;
    }
    default: {
      // Natural PCB colour + printed code + the part's real sensing organ
      // (lens / vents / dome / mesh can / antenna / heart pads…), so no
      // two modules share one identical model.
      pcb(g, comp, w, d);
      const motif = motifOf(comp.type);
      const mx = -w * 0.16;
      const mz = -d * 0.08;
      switch (motif) {
        case "lens":
          g.add(cyl(0.3, 0.34, 0.34, DARK(), mx, 0.55, mz, 28));
          g.add(cyl(0.18, 0.18, 0.1, mat("#1d4e89", 0.25, 0.4), mx, 0.76, mz, 24));
          break;
        case "dual-window":
          for (const dx of [-0.26, 0.26]) {
            g.add(cyl(0.2, 0.2, 0.3, METAL(), mx + dx, 0.53, mz, 24));
            g.add(cyl(0.13, 0.13, 0.06, mat("#101418", 0.35), mx + dx, 0.7, mz, 20));
          }
          break;
        case "vents":
          g.add(box(0.78, 0.5, 0.66, mat(comp.type.includes("dht") ? "#f2f0e9" : "#e8ecf4", 0.6), mx, 0.62, mz));
          for (let i = 0; i < 5; i++) g.add(box(0.6, 0.06, 0.05, mat("#9aa3b2", 0.6), mx, 0.44 + i * 0.1, mz - 0.35));
          break;
        case "hole-grid":
          g.add(box(0.7, 0.34, 0.6, mat("#3a4256", 0.5), mx, 0.54, mz));
          for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 4; c2++)
            g.add(cyl(0.045, 0.045, 0.06, DARK(), mx - 0.24 + c2 * 0.16, 0.73, mz - 0.16 + r * 0.16, 10));
          break;
        case "dome":
          dome(g, mx, 0.38, mz, 0.4, "#f5f7ff", 0.95);
          break;
        case "mesh":
          g.add(cyl(0.34, 0.36, 0.52, METAL(), mx, 0.64, mz, 28));
          for (let i = 0; i < 3; i++) g.add(cyl(0.37, 0.37, 0.05, mat("#5a6270", 0.4, 0.8), mx, 0.5 + i * 0.16, mz, 28));
          break;
        case "antenna":
          g.add(box(0.8, 0.2, 0.64, mat("#c8ccd4", 0.3, 0.9), mx, 0.48, mz));
          g.add(cyl(0.035, 0.05, 0.95, DARK(), w * 0.36, 0.85, -d * 0.2, 10));
          g.add(cyl(0.07, 0.07, 0.16, mat("#c8ccd4", 0.3, 0.9), w * 0.36, 0.42, -d * 0.2, 12));
          break;
        case "shield":
          g.add(box(0.85, 0.24, 0.7, mat("#c8ccd4", 0.3, 0.9), mx, 0.5, mz));
          break;
        case "heart": {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12),
            new THREE.MeshStandardMaterial({ color: "#22e06c", emissive: "#22e06c", emissiveIntensity: 1.1 }));
          dot.position.set(mx, 0.48, mz);
          g.add(dot);
          g.add(cyl(0.16, 0.16, 0.08, mat("#d4a017", 0.3, 0.9), mx + 0.45, 0.42, mz, 20));
          break;
        }
        case "coil":
          for (let i = 0; i < 3; i++) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.07, 0.035, 10, 36), mat("#b87333", 0.35, 0.85));
            ring.rotation.x = Math.PI / 2;
            ring.position.set(mx, 0.42 + i * 0.02, mz);
            ring.castShadow = true;
            g.add(ring);
          }
          break;
        case "fork":
          for (const dx of [-0.16, 0.16]) g.add(box(0.16, 0.08, 0.95, mat("#d4a017", 0.3, 0.9), mx + dx, 0.4, mz + 0.3));
          chip(g, w * 0.3, 0.46, -d * 0.18, 0.4, 0.3);
          break;
        case "axes":
          chip(g, mx, 0.48, mz, 0.52, 0.52);
          g.add(box(0.5, 0.05, 0.07, mat("#e63946", 0.5), mx, 0.58, mz));
          g.add(box(0.07, 0.05, 0.5, mat("#22a06c", 0.5), mx, 0.58, mz));
          break;
        default:
          chip(g, mx, 0.46, mz, w * 0.4, d * 0.36);
          break;
      }
      g.add(box(0.26, 0.1, 0.18, METAL(), w * 0.34, 0.43, -d * 0.24));
      g.add(cyl(0.1, 0.1, 0.26, mat("#2456c8", 0.4), w * 0.36, 0.5, d * 0.14, 18));
      headerRow(g, 0, 0.42, d / 2 - 0.1, Math.min(6, Math.max(3, Math.round(w / 0.24))));
      break;
    }
  }
  void accent;
  g.add(label);
}
