// Interactive 3D bench — procedural Three.js models of every component,
// curved jumper wires, click-to-wire pins, drag-to-move, orbit camera.
// Original modelling code for KRIYAAVID Circuit Lab.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
BOARD_LAYOUTS,
COMP_META,
LED_COLORS,
compLabel,
pinDefs,
pinLocal,
pinLocalRotated,
type Comp,
type Project,
type WireEnd,
} from "./circuit";
import { buildShapeInto } from "./partModels";
import {
box, contactShadow, cyl, isShared, mat, meshTexture, shade, sharedMat,
} from "./materials";
import { boardIdentityFor, nativePinLabel } from "./partVisuals";

export interface BenchProps {
  project: Project;
  brightness: Map<string, number>;
  pressed: ReadonlySet<string>;
  oledLines: string[];
  selectedId: string | null;
  selectedWireId: string | null;
  pendingPin: WireEnd | null;
  resetSignal: number;
  onSelect(id: string | null): void;
  onSelectWire(id: string | null): void;
  onPinClick(end: WireEnd): void;
  onMove(id: string, x: number, z: number, phase: "start" | "move" | "end"): void;
  onButtonPress(id: string, pressed: boolean): void;
  onPotChange(id: string, value: number): void;
}

const BENCH = { w: 13, d: 7.4 };

/** Frame counters for the Device Check harness (B2K-1387/1388):
 *  draws = real renderer.render calls, activeLoops = live rAF owners.
 *  Single-owner render-on-demand: idle draws must stay ~0. */
export const bench3dStats = {
  draws: 0,
  rafCallbacks: 0,
  activeLoops: 0,
  mounted: false,
  lastDrawAt: 0,
};

/** Camera-facing pin label sprite — billboards never mirror, unlike a
 *  flat plane seen from behind/underneath (B2K-1353). */
function pinLabelSprite(text: string): THREE.Sprite {
  const tex = canvasTexture(256, 96, (ctx) => {
    ctx.fillStyle = "rgba(16,42,92,0.92)";
    ctx.beginPath();
    ctx.roundRect(6, 14, 244, 68, 30);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 42px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 50, 232);
  });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  sprite.scale.set(0.62, 0.23, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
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


function flatLabel(text: string, w: number, color = "#102a5c", bg = "rgba(255,255,255,0.92)"): THREE.Mesh {
  const tex = canvasTexture(512, 96, (ctx) => {
    ctx.fillStyle = bg;
    const r = 28;
    ctx.beginPath();
    ctx.roundRect(4, 10, 504, 76, r);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = "600 44px 'Space Grotesk', system-ui, sans-serif";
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

const DIGIT_COLORS = ["#111111", "#7a4a21", "#d32f2f", "#ef7d1a", "#f5c518", "#2e9e4f", "#2456c8", "#7b3fa0", "#8a8d91", "#f5f5f5"];

function resistorBands(ohms: number): string[] {
  if (ohms >= 1000) {
    const v = Math.round(ohms / 100);
    return [DIGIT_COLORS[Math.floor(v / 10)] ?? "#111", DIGIT_COLORS[v % 10] ?? "#111", "#d32f2f", "#c9a227"];
  }
  const v = Math.round(ohms / 10);
  return [DIGIT_COLORS[Math.floor(v / 10)] ?? "#111", DIGIT_COLORS[v % 10] ?? "#111", "#7a4a21", "#c9a227"];
}

interface DynamicRefs {
  ledMaterials: Map<string, THREE.MeshStandardMaterial>;
  ledHalos: Map<string, THREE.Sprite>;
  ledLights: Map<string, THREE.PointLight>;
  buttonCaps: Map<string, THREE.Mesh>;
  oledCanvas: HTMLCanvasElement | null;
  oledTexture: THREE.CanvasTexture | null;
  pendingRing: THREE.Mesh | null;
  ultraRings: THREE.Mesh[];
}

export function Bench3D(props: BenchProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const dynRef = useRef<DynamicRefs>({
    ledMaterials: new Map(),
    ledHalos: new Map(),
    ledLights: new Map(),
    buttonCaps: new Map(),
    oledCanvas: null,
    oledTexture: null,
    pendingRing: null,
    ultraRings: [],
  });
  const sceneApiRef = useRef<{
    rebuild: () => void;
    resetCamera: () => void;
    applyDynamics: () => void;
  } | null>(null);

  // ---- renderer / scene setup (once) ----
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      mount.textContent = "3D bench could not start (WebGL unavailable). The wiring panel, code editor and simulation still work below.";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Shadows only change when the circuit changes — don't re-render
    // the shadow map every frame (big saving on phone GPUs).
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    // Render on demand: an idle bench must not burn GPU / block the
    // main thread with a continuous full-scene render loop.
    const renderState: { dirty: boolean; request?: () => void } = { dirty: true };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f5efdc");
    scene.fog = new THREE.Fog("#f5efdc", 30, 55);

    const pmrem = new THREE.PMREMGenerator(renderer);
    // Procedural room environment only — no external HDR/assets.
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.62;

    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 4;
    controls.maxDistance = 34;
    controls.target.set(0, 0, 0);

    const resetCamera = () => {
      const w = mount.clientWidth || 800;
      const h = mount.clientHeight || 500;
      const aspect = w / h;
      // Frame the circuit's real bounding box (part sizes included) so
      // nothing is cut off and no empty sky band sits above the mat,
      // on phone and desktop alike.
      const comps = propsRef.current.project.components;
      let minX = -3.2, maxX = 3.2, minZ = -1.8, maxZ = 1.8;
      if (comps.length) {
        minX = Infinity; maxX = -Infinity; minZ = Infinity; maxZ = -Infinity;
        for (const c of comps) {
          const meta = COMP_META[c.type];
          const hw = (meta?.w ?? 1) / 2 + 0.35;
          const hd = (meta?.d ?? 1) / 2 + 0.35;
          minX = Math.min(minX, c.x - hw); maxX = Math.max(maxX, c.x + hw);
          minZ = Math.min(minZ, c.z - hd); maxZ = Math.max(maxZ, c.z + hd);
        }
      }
      const tx = (minX + maxX) / 2;
      const tz = (minZ + maxZ) / 2;
      const spanX = Math.max(4, maxX - minX);
      const spanZ = Math.max(3, maxZ - minZ);
      // Projected height of the tilted bench plane + wire headroom.
      const fitH = spanZ * 0.78 + 1.4;
      const fitW = (spanX + 0.8) / Math.max(0.45, aspect);
      const dist = Math.max(7, Math.min(23,
        Math.max(fitH, fitW) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))));
      const elev = THREE.MathUtils.degToRad(52);
      camera.position.set(tx, dist * Math.sin(elev), tz + dist * Math.cos(elev));
      controls.target.set(tx, 0, tz);
      controls.update();
    };

    // Lights
    scene.add(new THREE.HemisphereLight("#fffdf4", "#e0d2ae", 0.72));
    const key = new THREE.DirectionalLight("#fff1da", 2.7);
    key.position.set(6, 12, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight("#dfe9ff", 0.55);
    fill.position.set(-7, 5, 7);
    scene.add(fill);
    const rim = new THREE.DirectionalLight("#bcd4ff", 0.85);
    rim.position.set(-8, 6, -7);
    scene.add(rim);

    // Work mat
    const matTex = canvasTexture(1024, 640, (ctx) => {
      const base = ctx.createRadialGradient(512, 300, 120, 512, 320, 760);
      base.addColorStop(0, "#fffef6");
      base.addColorStop(0.7, "#fdf6e0");
      base.addColorStop(1, "#f0e4c4");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 1024, 640);
      // Matte bench grain.
      let seed = 4242;
      const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      for (let i = 0; i < 9000; i++) {
        const v = 226 + Math.floor(rand() * 26);
        ctx.fillStyle = `rgba(${v},${v - 12},${v - 52},0.5)`;
        ctx.fillRect(rand() * 1024, rand() * 640, 1.6, 1.6);
      }
      ctx.strokeStyle = "rgba(16,42,92,0.14)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= 1024; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 640);
        ctx.stroke();
      }
      for (let y = 0; y <= 640; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(122,30,43,0.55)";
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, 996, 612);
      ctx.fillStyle = "rgba(16,42,92,0.75)";
      ctx.font = "700 30px 'Space Grotesk', system-ui, sans-serif";
      ctx.fillText("KRIYAAVID · BUILD THE FUTURE", 34, 606);
    });
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(BENCH.w, 0.22, BENCH.d),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.92, metalness: 0, envMapIntensity: 0.32 }),
    );
    bench.position.y = -0.11;
    bench.receiveShadow = true;
    scene.add(bench);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      sharedMat("#ece1c6", "paper"),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.24;
    floor.receiveShadow = true;
    scene.add(floor);

    const world = new THREE.Group();
    scene.add(world);

    const pinHitMeshes: THREE.Object3D[] = [];
    const compHitMeshes: THREE.Object3D[] = [];
    const wireHitMeshes: THREE.Object3D[] = [];

    // Shared geometry/materials for the hundreds of pin posts, tips and
    // invisible hit spheres — one GPU buffer each, not one per pin.
    const sharedPinSphere = new THREE.SphereGeometry(0.13, 10, 8);
    const sharedHoleSphere = new THREE.SphereGeometry(0.11, 10, 8);
    const sharedTipSphere = new THREE.SphereGeometry(0.055, 10, 8);
    const sharedPost = new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8);
    const sharedHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const sharedPostMat = sharedMat("#c8ccd4", "metal");
    const sharedGoldMat = sharedMat("#d4a017", "gold");
    const sharedSilverMat = sharedMat("#e8ecf4", "metal");
    const sharedGeos = new Set<THREE.BufferGeometry>([sharedPinSphere, sharedHoleSphere, sharedTipSphere, sharedPost]);
    const sharedMats = new Set<THREE.Material>([sharedHitMat, sharedPostMat, sharedGoldMat, sharedSilverMat]);

    const disposeGroup = (group: THREE.Group) => {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !sharedGeos.has(mesh.geometry) && !isShared(mesh.geometry)) {
          mesh.geometry.dispose();
        }
        const material = (mesh as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        const disposeMat = (m: THREE.Material) => {
          if (sharedMats.has(m) || isShared(m)) return;
          const withMap = m as THREE.MeshStandardMaterial;
          if (withMap.map && !isShared(withMap.map)) withMap.map.dispose();
          m.dispose();
        };
        if (Array.isArray(material)) material.forEach(disposeMat);
        else if (material) disposeMat(material);
      });
      group.clear();
    };

    const pinWorld = (project: Project, end: WireEnd): THREE.Vector3 => {
      const comp = project.components.find((c) => c.id === end.comp);
      if (!comp) return new THREE.Vector3(0, 0.6, 0);
      const [lx, lz] = pinLocalRotated(comp, end.pin);
      return new THREE.Vector3(comp.x + lx, 0.62, comp.z + lz);
    };

    const rebuild = () => {
      const p = propsRef.current;
      disposeGroup(world);
      pinHitMeshes.length = 0;
      compHitMeshes.length = 0;
      wireHitMeshes.length = 0;
      const dyn = dynRef.current;
      dyn.ledMaterials.clear();
      dyn.ledHalos.clear();
      dyn.ledLights.clear();
      dyn.buttonCaps.clear();
      dyn.oledCanvas = null;
      dyn.oledTexture = null;
      dyn.pendingRing = null;
      dyn.ultraRings = [];

      for (const comp of p.project.components) {
        const meta0 = COMP_META[comp.type];
        const shadow = contactShadow(Math.max(meta0.w, 0.8), Math.max(meta0.d, 0.8), 0.85);
        shadow.position.set(comp.x + 0.07, 0.012, comp.z + 0.09);
        world.add(shadow);
        const group = buildComponent(comp, p, dyn);
        group.position.set(comp.x, 0, comp.z);
        group.rotation.y = -((comp.props.rotation ?? 0) * Math.PI) / 180;
        world.add(group);
        // Hit box for selecting / dragging
        const meta = COMP_META[comp.type];
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(meta.w, 0.7), 1.1, Math.max(meta.d, 0.7)),
          sharedHitMat,
        );
        hit.position.set(comp.x, 0.55, comp.z);
        hit.userData = { kind: "comp", id: comp.id, type: comp.type };
        world.add(hit);
        compHitMeshes.push(hit);
        // Pin hit spheres
        for (const pin of pinDefs(comp.type)) {
          const [lx, lz] = pinLocalRotated(comp, pin);
          const isBreadboard = comp.type === "breadboard";
          const sphere = new THREE.Mesh(
            isBreadboard ? sharedHoleSphere : sharedPinSphere,
            sharedHitMat,
          );
          sphere.position.set(comp.x + lx, 0.62, comp.z + lz);
          sphere.userData = { kind: "pin", comp: comp.id, pin };
          world.add(sphere);
          pinHitMeshes.push(sphere);
          // Pin name labels (billboard sprites, never mirrored) for
          // ultrasonic Trig/Echo and whichever part is selected.
          if (
            !isBreadboard &&
            (comp.type.startsWith("ultrasonic") || p.selectedId === comp.id)
          ) {
            const label = pinLabelSprite(nativePinLabel(comp.type, pin));
            label.position.set(comp.x + lx, 0.92, comp.z + lz);
            world.add(label);
          }
          // Visible pin post (not for breadboard holes — texture shows them)
          if (!isBreadboard) {
            const post = new THREE.Mesh(sharedPost, sharedPostMat);
            post.position.set(comp.x + lx, 0.45, comp.z + lz);
            post.castShadow = true;
            world.add(post);
            const tip = new THREE.Mesh(
              sharedTipSphere,
              comp.type === "arduino_uno" ? sharedGoldMat : sharedSilverMat,
            );
            tip.position.set(comp.x + lx, 0.62, comp.z + lz);
            world.add(tip);
          }
        }
        if (p.selectedId === comp.id) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(Math.max(meta.w, meta.d) * 0.62, Math.max(meta.w, meta.d) * 0.62 + 0.07, 48),
            new THREE.MeshBasicMaterial({ color: "#d4a017", transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(comp.x, 0.03, comp.z);
          world.add(ring);
        }
      }

      // Wires as curved tubes
      for (const wire of p.project.wires) {
        const a = pinWorld(p.project, wire.from);
        const b = pinWorld(p.project, wire.to);
        const dist = a.distanceTo(b);
        const mid1 = a.clone().lerp(b, 0.3);
        mid1.y = 0.85 + dist * 0.16;
        const mid2 = a.clone().lerp(b, 0.7);
        mid2.y = 0.85 + dist * 0.16;
        const curve = new THREE.CatmullRomCurve3([a, mid1, mid2, b]);
        const selected = p.selectedWireId === wire.id;
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 28, selected ? 0.055 : 0.038, 10),
          sharedMat(wire.color, "pvc"),
        );
        // Insulation collars where the wire meets each pin.
        for (const end of [a, b]) {
          const collar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.062, 0.07, 0.16, 12),
            sharedMat(wire.color, "pvc"),
          );
          collar.position.set(end.x, end.y - 0.05, end.z);
          collar.castShadow = true;
          world.add(collar);
        }
        if (selected) {
          const selMat = (tube.material as THREE.MeshStandardMaterial).clone();
          selMat.emissive = new THREE.Color("#d4a017");
          selMat.emissiveIntensity = 0.55;
          tube.material = selMat;
        }
        tube.castShadow = true;
        tube.userData = { kind: "wire", id: wire.id };
        world.add(tube);
        wireHitMeshes.push(tube);
      }

      // Pending wire pin ring
      if (p.pendingPin) {
        const pos = pinWorld(p.project, p.pendingPin);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.2, 0.035, 10, 32),
          new THREE.MeshBasicMaterial({ color: "#ffd60a" }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.copy(pos);
        world.add(ring);
        dyn.pendingRing = ring;
      }
      applyDynamics();
      renderer.shadowMap.needsUpdate = true;
      renderState.dirty = true;
      renderState.request?.();
    };

    const applyDynamics = () => {
      renderState.dirty = true;
      renderState.request?.();
      const p = propsRef.current;
      const dyn = dynRef.current;
      for (const [id, material] of dyn.ledMaterials) {
        const b = p.brightness.get(id) ?? 0;
        material.emissiveIntensity = 0.08 + b * 2.6;
        material.opacity = 0.55 + b * 0.45;
        const halo = dyn.ledHalos.get(id);
        if (halo) {
          (halo.material as THREE.SpriteMaterial).opacity = b * 0.85;
          const s = 0.9 + b * 1.5;
          halo.scale.set(s, s, 1);
        }
        const light = dyn.ledLights.get(id);
        if (light) light.intensity = b * 2.2;
      }
      for (const [id, cap] of dyn.buttonCaps) {
        cap.position.y = p.pressed.has(id) ? 0.34 : 0.46;
      }
      if (dyn.oledCanvas && dyn.oledTexture) {
        drawOled(dyn.oledCanvas, p.oledLines);
        dyn.oledTexture.needsUpdate = true;
      }
    };

    sceneApiRef.current = { rebuild, resetCamera, applyDynamics };

    // ---- pointer interaction ----
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
    let dragId: string | null = null;
    let dragOffset = new THREE.Vector3();
    let downAt = 0;
    let downPos = { x: 0, y: 0 };
    let buttonHeld: string | null = null;
    let potDrag: { id: string; startY: number; startValue: number } | null = null;
    let moved = false;

    const setPointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };

    const onPointerDown = (ev: PointerEvent) => {
      const p = propsRef.current;
      setPointer(ev);
      downAt = performance.now();
      downPos = { x: ev.clientX, y: ev.clientY };
      moved = false;
      const pinHits = raycaster.intersectObjects(pinHitMeshes, false);
      const pinHit = pinHits[0];
      if (pinHit) {
        const { comp, pin } = pinHit.object.userData as { comp: string; pin: string };
        p.onPinClick({ comp, pin });
        controls.enabled = false;
        return;
      }
      const compHits = raycaster.intersectObjects(compHitMeshes, false);
      const compHit = compHits[0];
      if (compHit) {
        const { id, type } = compHit.object.userData as { id: string; type: Comp["type"] };
        p.onSelect(id);
        p.onSelectWire(null);
        if (type === "pushbutton") {
          buttonHeld = id;
          p.onButtonPress(id, true);
          controls.enabled = false;
          return;
        }
        if (type === "potentiometer") {
          const comp = p.project.components.find((c) => c.id === id);
          potDrag = { id, startY: ev.clientY, startValue: comp?.props.value ?? 512 };
          controls.enabled = false;
          return;
        }
        dragId = id;
        const point = new THREE.Vector3();
        raycaster.ray.intersectPlane(dragPlane, point);
        const comp = p.project.components.find((c) => c.id === id);
        if (comp) dragOffset.set(comp.x - point.x, 0, comp.z - point.z);
        controls.enabled = false;
        p.onMove(id, comp?.x ?? 0, comp?.z ?? 0, "start");
        return;
      }
      const wireHits = raycaster.intersectObjects(wireHitMeshes, false);
      const wireHit = wireHits[0];
      if (wireHit) {
        p.onSelectWire((wireHit.object.userData as { id: string }).id);
        p.onSelect(null);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const p = propsRef.current;
      if (Math.abs(ev.clientX - downPos.x) + Math.abs(ev.clientY - downPos.y) > 6) moved = true;
      if (dragId) {
        setPointer(ev);
        const point = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(dragPlane, point)) {
          const x = THREE.MathUtils.clamp(point.x + dragOffset.x, -BENCH.w / 2 + 0.4, BENCH.w / 2 - 0.4);
          const z = THREE.MathUtils.clamp(point.z + dragOffset.z, -BENCH.d / 2 + 0.4, BENCH.d / 2 - 0.4);
          p.onMove(dragId, Math.round(x * 20) / 20, Math.round(z * 20) / 20, "move");
        }
        return;
      }
      if (potDrag) {
        const delta = (potDrag.startY - ev.clientY) * 4;
        p.onPotChange(potDrag.id, Math.max(0, Math.min(1023, Math.round(potDrag.startValue + delta))));
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const p = propsRef.current;
      if (buttonHeld) {
        p.onButtonPress(buttonHeld, false);
        buttonHeld = null;
      }
      if (dragId) {
        const comp = p.project.components.find((c) => c.id === dragId);
        if (comp) p.onMove(dragId, comp.x, comp.z, "end");
        dragId = null;
      }
      potDrag = null;
      controls.enabled = true;
      // Tap on empty bench clears selection
      if (!moved && performance.now() - downAt < 350) {
        setPointer(ev);
        const hits = raycaster.intersectObjects([...pinHitMeshes, ...compHitMeshes, ...wireHitMeshes], false);
        if (hits.length === 0) {
          p.onSelect(null);
          p.onSelectWire(null);
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // The mount often changes size right after mount (panels settle,
    // Serial strip opens). Reframe on resize until the user orbits
    // themselves, so the circuit never sits cut off in a corner.
    let userOrbited = false;
    controls.addEventListener("start", () => { userOrbited = true; });
    controls.addEventListener("change", () => { renderState.dirty = true; });
    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!userOrbited) resetCamera();
      renderState.dirty = true;
      renderState.request?.();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();
    resetCamera();
    rebuild();

    // Single-owner render-on-demand loop (B2K-1387/1388): a frame is
    // scheduled only when something changed (dirty flag, damping,
    // pending-wire pulse). Idle = no rAF, no draws, no battery burn.
    // Ultrasonic rings are static — a perpetual pulse would force
    // idle renders forever.
    let raf = 0;
    const clock = new THREE.Clock();
    bench3dStats.mounted = true;
    const schedule = () => {
      if (raf || document.visibilityState === "hidden") return;
      raf = requestAnimationFrame(frame);
      bench3dStats.activeLoops = 1;
    };
    const frame = () => {
      raf = 0;
      bench3dStats.activeLoops = 0;
      bench3dStats.rafCallbacks += 1;
      const t = clock.getElapsedTime();
      const dyn = dynRef.current;
      if (dyn.pendingRing) {
        const s = 1 + Math.sin(t * 6) * 0.18;
        dyn.pendingRing.scale.set(s, s, s);
        renderState.dirty = true;
      }
      const dampingMoved = controls.update();
      if (renderState.dirty) {
        renderState.dirty = false;
        renderer.render(scene, camera);
        bench3dStats.draws += 1;
        bench3dStats.lastDrawAt = performance.now();
      }
      if (dampingMoved || dyn.pendingRing) schedule();
    };
    const requestRender = () => {
      renderState.dirty = true;
      schedule();
    };
    renderState.request = requestRender;
    controls.addEventListener("change", requestRender);
    const onVis = () => {
      if (document.visibilityState === "visible") requestRender();
    };
    document.addEventListener("visibilitychange", onVis);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      bench3dStats.activeLoops = 0;
      bench3dStats.mounted = false;
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      disposeGroup(world);
      pmrem.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      sceneApiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild geometry when the circuit / selection changes
  useEffect(() => {
    sceneApiRef.current?.rebuild();
  }, [props.project, props.selectedId, props.selectedWireId, props.pendingPin]);

  // Dynamics-only updates (LED glow, button cap, OLED) without rebuilding.
  useEffect(() => {
    sceneApiRef.current?.applyDynamics();
  }, [props.brightness, props.pressed, props.oledLines]);

  useEffect(() => {
    if (props.resetSignal > 0) sceneApiRef.current?.resetCamera();
  }, [props.resetSignal]);

  return <div ref={mountRef} className="absolute inset-0" aria-label="3D circuit bench. Drag to orbit, tap pins to wire." role="img" />;
}

function drawOled(canvas: HTMLCanvasElement, lines: string[]): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f4f8ff";
  ctx.font = "700 34px 'JetBrains Mono', monospace";
  ctx.textBaseline = "top";
  const wrapped: string[] = [];
  for (const raw of lines) {
    let rest = raw;
    while (rest.length > 16) { wrapped.push(rest.slice(0, 16)); rest = rest.slice(16); }
    wrapped.push(rest);
  }
  const shown = wrapped.slice(-4);
  if (shown.length === 0) {
    ctx.fillStyle = "rgba(244,248,255,0.55)";
    ctx.font = "24px 'JetBrains Mono', monospace";
    ctx.fillText("OLED ready", 16, 16);
    ctx.fillText("press Play", 16, 52);
  } else {
    shown.forEach((line, i) => {
      ctx.fillText(line, 14, 12 + i * 42);
    });
  }
  // Glass reflection streak over the dark OLED glass.
  const streak = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  streak.addColorStop(0.1, "rgba(255,255,255,0)");
  streak.addColorStop(0.3, "rgba(255,255,255,0.14)");
  streak.addColorStop(0.48, "rgba(255,255,255,0.02)");
  streak.addColorStop(0.65, "rgba(255,255,255,0)");
  ctx.fillStyle = streak;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function buildComponent(comp: Comp, props: BenchProps, dyn: DynamicRefs): THREE.Group {
  const g = new THREE.Group();
  switch (comp.type) {
    case "arduino_uno":
    case "esp32":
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
    case "esp8266_wifi": {
      // Distinct natural board per type, at its true bench footprint so
      // drawn pins and wire snap centres coincide: Uno/Mega teal with
      // USB-B + barrel jack, Nano/Micro narrow strips, ESP32/S3/NodeMCU
      // black with shield can + antenna keep-out, Pico green castellated,
      // STM32 blue pill with yellow jumpers, Teensy short green, ATtiny
      // tiny with USB-A tongue. Identity from partVisuals.ts.
      const meta = COMP_META[comp.type];
      const id = boardIdentityFor(comp.type, comp.props.variant);
      const W = meta.w;
      const D = meta.d;
      const pcbColor = id?.pcb ?? "#0e7c86";
      const silk = id?.silk ?? "#ffffff";
      const cam = (comp.props.variant ?? "").toLowerCase().includes("cam");
      const pcbTex = canvasTexture(1024, Math.round(1024 * D / W), (ctx) => {
        const H = ctx.canvas.height;
        const grad = ctx.createLinearGradient(0, 0, 1024, H);
        grad.addColorStop(0, shade(pcbColor, 0.24));
        grad.addColorStop(0.45, pcbColor);
        grad.addColorStop(1, shade(pcbColor, -0.3));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, H);
        ctx.strokeStyle = "rgba(255,255,255,0.17)";
        ctx.lineWidth = 3;
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          const y = 30 + i * (H / 16);
          ctx.moveTo(26, y);
          ctx.lineTo(300 + (i % 5) * 130, y);
          ctx.lineTo(340 + (i % 5) * 130, y + 44);
          ctx.lineTo(998, y + 44);
          ctx.stroke();
        }
        // Vias + gold pads + silkscreen frames + mounting holes.
        for (let i = 0; i < 44; i++) {
          const vx = 40 + ((i * 211) % 944);
          const vy = 34 + ((i * 131) % Math.max(60, H - 68));
          ctx.beginPath(); ctx.arc(vx, vy, 5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(212,160,23,0.85)"; ctx.fill();
          ctx.beginPath(); ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(20,16,8,0.9)"; ctx.fill();
        }
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(300, H / 2 - 92, 330, 150);
        ctx.strokeRect(56, H - 120, 180, 64);
        for (const [hx, hy] of [[34, 34], [990, H - 34]] as const) {
          ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(212,160,23,0.95)"; ctx.fill();
          ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, Math.PI * 2);
          ctx.fillStyle = "#14100a"; ctx.fill();
          ctx.beginPath(); ctx.arc(hx - 3, hy - 3, 6.5, Math.PI * 0.9, Math.PI * 1.7);
          ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3; ctx.stroke();
        }
        const sheen = ctx.createLinearGradient(0, 0, 1024, H);
        sheen.addColorStop(0.16, "rgba(255,255,255,0)");
        sheen.addColorStop(0.32, "rgba(255,255,255,0.14)");
        sheen.addColorStop(0.5, "rgba(255,255,255,0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, 1024, H);
        ctx.fillStyle = silk;
        ctx.textAlign = "center";
        ctx.font = "800 58px system-ui, sans-serif";
        ctx.fillText(id?.short ?? compLabel(comp).toUpperCase(), 380, H / 2 - 6, 560);
        ctx.font = "700 34px system-ui, sans-serif";
        ctx.globalAlpha = 0.92;
        ctx.fillText(`${id?.logic ?? "5V"} LOGIC · KRIYAAVID LAB`, 380, H / 2 + 46, 560);
        ctx.globalAlpha = 1;
        // Silkscreen pin names from the ONE registry, at each pin's
        // exact x — never an invented D0…D13 row (pin-truth law).
        const layout = BOARD_LAYOUTS[comp.type];
        const silkRow = (pins: string[], y: number) => {
          const size = pins.length > 18 ? 19 : pins.length > 13 ? 22 : 26;
          ctx.font = `700 ${size}px ui-monospace, monospace`;
          for (const pin of pins) {
            const [lx] = pinLocal(comp.type, pin);
            ctx.fillText(nativePinLabel(comp.type, pin), (lx / W + 0.5) * 1024, y);
          }
        };
        if (layout) {
          silkRow(layout.top, 42);
          silkRow(layout.bottom, H - 24);
        }
      });
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(W, 0.13, D),
        [
          sharedMat(id?.pcbDark ?? "#0a5a61", "pcb"), sharedMat(id?.pcbDark ?? "#0a5a61", "pcb"),
          new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.36, metalness: 0.08, envMapIntensity: 0.8 }),
          sharedMat(id?.pcbDark ?? "#0a5a61", "pcb"), sharedMat(id?.pcbDark ?? "#0a5a61", "pcb"), sharedMat(id?.pcbDark ?? "#0a5a61", "pcb"),
        ],
      );
      pcb.position.y = 0.16;
      pcb.castShadow = true;
      pcb.receiveShadow = true;
      g.add(pcb);
      const topZ = -D / 2 + 0.24;
      const botZ = D / 2 - 0.24;
      // Header rows in the board's own style
      if (id?.headers === "female") {
        g.add(box(W - 0.36, 0.24, 0.32, mat("#14181f", 0.6), 0, 0.34, topZ));
        g.add(box(W - 0.36, 0.24, 0.32, mat("#14181f", 0.6), 0, 0.34, botZ));
      } else if (id?.headers === "castellated" || id?.headers === "pads") {
        for (const pin of pinDefs(comp.type)) {
          const [lx, lz] = pinLocal(comp.type, pin);
          g.add(box(0.15, 0.06, 0.2, mat("#d4a017", 0.3, 0.9), lx, 0.25, lz));
        }
      } else {
        g.add(box(W - 0.4, 0.18, 0.22, mat("#1c2027", 0.6), 0, 0.3, topZ));
        g.add(box(W - 0.4, 0.18, 0.22, mat("#1c2027", 0.6), 0, 0.3, botZ));
      }
      if (id?.doubleHeader) {
        g.add(box(0.44, 0.24, D - 1.1, mat("#14181f", 0.6), W / 2 - 0.4, 0.34, 0));
      }
      // USB port on the left edge, in the board's own connector style
      const usbX = -W / 2 + 0.1;
      const usbY = 0.36;
      const usbZ = id?.barrel ? -D / 4 : 0;
      if (id?.usb === "usb-b") {
        g.add(box(0.62, 0.52, 0.68, mat("#c8ccd4", 0.28, 0.95), usbX, usbY, usbZ));
        g.add(box(0.4, 0.34, 0.46, mat("#3a4256", 0.5), usbX - 0.18, usbY, usbZ));
      } else if (id?.usb === "dual-c") {
        for (const dz of [-0.26, 0.26]) {
          g.add(box(0.58, 0.2, 0.34, mat("#c8ccd4", 0.28, 0.95), usbX, 0.3, dz));
          g.add(box(0.4, 0.1, 0.2, mat("#3a4256", 0.5), usbX - 0.16, 0.3, dz));
        }
      } else if (id?.usb === "usb-c") {
        g.add(box(0.58, 0.2, 0.36, mat("#c8ccd4", 0.28, 0.95), usbX, 0.3, usbZ));
        g.add(box(0.4, 0.1, 0.22, mat("#3a4256", 0.5), usbX - 0.16, 0.3, usbZ));
      } else if (id?.usb === "usb-a") {
        g.add(box(0.66, 0.3, 0.62, mat("#232833", 0.55), usbX - 0.24, 0.3, usbZ));
        for (const dz of [-0.18, -0.06, 0.06, 0.18]) {
          g.add(box(0.42, 0.05, 0.08, mat("#d4a017", 0.3, 0.9), usbX - 0.3, 0.47, dz));
        }
      } else {
        // mini / micro-USB shell
        g.add(box(0.54, 0.26, id?.usb === "mini" ? 0.44 : 0.38, mat("#c8ccd4", 0.28, 0.95), usbX, 0.32, usbZ));
        g.add(box(0.36, 0.14, 0.24, mat("#3a4256", 0.5), usbX - 0.16, 0.32, usbZ));
      }
      if (id?.barrel) {
        const jack = cyl(0.3, 0.3, 0.62, mat("#14181f", 0.6), usbX, 0.42, D / 4, 24);
        jack.rotation.z = Math.PI / 2;
        g.add(jack);
        const hole = cyl(0.14, 0.14, 0.66, mat("#000000", 0.7), usbX, 0.42, D / 4, 18);
        hole.rotation.z = Math.PI / 2;
        g.add(hole);
      }
      // Main silicon / shield can
      const chipX = W * 0.16;
      if (id?.chip === "dip") {
        g.add(box(1.7, 0.18, 0.68, mat("#17233b", 0.45), chipX, 0.32, 0));
        for (let i = 0; i < 9; i++) {
          g.add(box(0.06, 0.05, 0.14, mat("#c8ccd4", 0.3, 0.9), chipX - 0.72 + i * 0.18, 0.26, -0.42));
          g.add(box(0.06, 0.05, 0.14, mat("#c8ccd4", 0.3, 0.9), chipX - 0.72 + i * 0.18, 0.26, 0.42));
        }
      } else if (id?.chip === "shield") {
        g.add(box(1.24, 0.3, 1.04, mat("#c8ccd4", 0.3, 0.9), chipX, 0.38, 0));
        if (cam) {
          g.add(cyl(0.34, 0.38, 0.34, mat("#101418", 0.4), chipX, 0.68, 0, 28));
          g.add(cyl(0.2, 0.2, 0.1, mat("#1d4e89", 0.25, 0.4), chipX, 0.88, 0, 24));
        }
      } else if (id?.chip === "tiny") {
        g.add(box(0.84, 0.16, 0.52, mat("#17233b", 0.45), chipX, 0.3, 0));
      } else {
        g.add(box(0.68, 0.16, 0.68, mat("#17233b", 0.45), chipX, 0.3, 0));
        for (let i = 0; i < 6; i++) {
          g.add(box(0.05, 0.04, 0.12, mat("#c8ccd4", 0.3, 0.9), chipX - 0.27 + i * 0.11, 0.25, -0.42));
          g.add(box(0.05, 0.04, 0.12, mat("#c8ccd4", 0.3, 0.9), chipX - 0.27 + i * 0.11, 0.25, 0.42));
        }
      }
      if (id?.antenna && !cam) {
        // Antenna keep-out zone at the far end: dark hatched pad + meander
        g.add(box(0.85, 0.05, 0.78, mat("#0c0d10", 0.6), W / 2 - 0.55, 0.25, -D / 2 + 0.66));
        for (let i = 0; i < 4; i++) {
          g.add(box(0.62, 0.04, 0.07, mat("#d4a017", 0.3, 0.9), W / 2 - 0.55, 0.3, -D / 2 + 0.4 + i * 0.18));
        }
      }
      if (id?.caps) {
        g.add(cyl(0.2, 0.2, 0.42, mat("#2456c8", 0.4), chipX - 0.55, 0.44, 0.8, 22));
        g.add(cyl(0.2, 0.2, 0.42, mat("#2456c8", 0.4), chipX - 0.05, 0.44, 0.8, 22));
        g.add(box(0.44, 0.14, 0.26, mat("#c8ccd4", 0.3, 0.9), chipX + 0.55, 0.3, -0.85));
      }
      if (id?.jumpers) {
        for (const dx of [-0.16, 0.16]) {
          g.add(box(0.18, 0.22, 0.6, mat("#f5c518", 0.45), chipX - 0.85 + dx, 0.36, 0));
        }
      }
      // Buttons beside USB (RESET / EN / BOOT / BOOTSEL…)
      (id?.buttons ?? []).forEach((label, i, arr) => {
        const bx = -W / 2 + 0.66;
        const bz = id?.barrel ? -D / 2 + 0.66 + i * 0.52 : (i - (arr.length - 1) / 2) * 0.64 + (D > 2 ? 0.58 : 0.5);
        const white = label === "BOOTSEL";
        g.add(box(0.34, 0.16, 0.28, mat(white ? "#f2f0e9" : "#232833", 0.5), bx, 0.3, bz));
        g.add(cyl(0.08, 0.08, 0.12, mat(white ? "#c8ccd4" : label.includes("RESET") || label === "RST" ? "#d32f2f" : "#39415a", 0.45), bx, 0.42, bz, 16));
      });
      if (comp.type === "raspberry_pi_4" || comp.type === "raspberry_pi_5") {
        const is5 = comp.type === "raspberry_pi_5";
        // Gigabit Ethernet + 2x USB stacks on the right edge
        g.add(box(0.66, 0.62, 0.8, mat("#c8ccd4", 0.28, 0.95), W / 2 - 0.3, 0.5, -D / 2 + 0.85));
        g.add(box(0.2, 0.42, 0.58, mat("#14181f", 0.6), W / 2 + 0.02, 0.5, -D / 2 + 0.85));
        for (const dz of [-0.1, 0.85]) {
          g.add(box(0.6, 0.58, 0.68, mat("#c8ccd4", 0.28, 0.95), W / 2 - 0.28, 0.48, dz));
          g.add(box(0.16, 0.18, 0.48, mat(dz < 0 ? "#2456c8" : "#14181f", 0.5), W / 2 + 0.02, 0.62, dz));
          g.add(box(0.16, 0.18, 0.48, mat(dz < 0 ? "#2456c8" : "#14181f", 0.5), W / 2 + 0.02, 0.36, dz));
        }
        // 2x micro-HDMI on the bottom edge + CSI ribbon connector
        for (const dx of [-1.0, -0.4]) {
          g.add(box(0.44, 0.18, 0.3, mat("#c8ccd4", 0.28, 0.95), dx, 0.3, D / 2 - 0.12));
        }
        g.add(box(0.16, 0.22, 1.1, mat("#f2f0e9", 0.55), 0.55, 0.34, -0.2));
        if (is5) {
          // PCIe FPC + RTC battery connector + second CAM/DISP
          g.add(box(0.52, 0.14, 0.22, mat("#14181f", 0.6), -W / 2 + 0.85, 0.3, D / 2 - 0.5));
          g.add(cyl(0.12, 0.12, 0.14, mat("#f2f0e9", 0.55), -W / 2 + 1.6, 0.3, D / 2 - 0.52, 18));
          g.add(box(0.16, 0.22, 1.1, mat("#f2f0e9", 0.55), 1.05, 0.34, -0.2));
        }
      }
      const pwr = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 10),
        new THREE.MeshStandardMaterial({ color: "#22e06c", emissive: "#22e06c", emissiveIntensity: 1.4 }),
      );
      pwr.position.set(W / 2 - 0.34, 0.3, -D / 2 + 0.6);
      g.add(pwr);
      break;
    }
    case "breadboard": {
      const perfboard = (comp.props.variant ?? "").includes("perfboard");
      const bbTex = canvasTexture(1024, 540, (ctx) => {
        if (perfboard) {
          ctx.fillStyle = "#1f6b4a";
          ctx.fillRect(0, 0, 1024, 540);
          for (let col = 0; col < 15; col++) {
            for (let row = 0; row < 12; row++) {
              const x = 66 + col * (892 / 14);
              const y = 52 + row * (436 / 11);
              ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
              ctx.fillStyle = "#d9a441"; ctx.fill();
              ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
              ctx.fillStyle = "#173d2b"; ctx.fill();
            }
          }
          ctx.fillStyle = "#ffffff";
          ctx.font = "800 30px sans-serif";
          ctx.fillText("PERFBOARD 5×7cm · ISOLATED PADS", 250, 522);
          return;
        }
        ctx.fillStyle = "#f2f0e9";
        ctx.fillRect(0, 0, 1024, 540);
        // Rails
        ctx.fillStyle = "#d32f2f";
        ctx.fillRect(30, 26, 964, 7);
        ctx.fillStyle = "#2456c8";
        ctx.fillRect(30, 506, 964, 7);
        ctx.font = "700 34px 'Space Grotesk', sans-serif";
        ctx.fillStyle = "#d32f2f";
        ctx.fillText("+", 8, 44);
        ctx.fillStyle = "#2456c8";
        ctx.fillText("−", 8, 522);
        // Centre gap
        ctx.fillStyle = "#ddd8ca";
        ctx.fillRect(20, 252, 984, 36);
        // Holes
        ctx.fillStyle = "#3a3f47";
        const hole = (x: number, y: number) => {
          ctx.beginPath();
          ctx.arc(x, y + 2, 10, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, Math.PI * 2);
          ctx.fillStyle = "#2c3038";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x - 2.5, y - 2.5, 5.5, Math.PI * 0.85, Math.PI * 1.65);
          ctx.strokeStyle = "rgba(0,0,0,0.65)";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = "#3a3f47";
        };
        for (let i = 0; i < 15; i++) {
          const x = 66 + i * (892 / 14);
          hole(x, 52);
          hole(x, 488);
          for (let c = 0; c < 5; c++) {
            hole(x, 118 + c * 40);
            hole(x, 330 + c * 40);
          }
          ctx.fillStyle = "#8a8d91";
          ctx.font = "600 22px 'JetBrains Mono', monospace";
          ctx.fillText(String(i + 1), x - 8, 96);
          ctx.fillStyle = "#3a3f47";
        }
        ctx.fillStyle = "#8a8d91";
        ctx.font = "600 22px 'JetBrains Mono', monospace";
        "abcde".split("").forEach((c, i) => { ctx.fillText(c, 18, 126 + i * 40); ctx.fillText(c, 982, 126 + i * 40); });
        "fghij".split("").forEach((c, i) => { ctx.fillText(c, 18, 338 + i * 40); ctx.fillText(c, 982, 338 + i * 40); });
      });
      const bbScale = (comp.props.variant ?? "").includes("mini") ? 0.82
        : (comp.props.variant ?? "").includes("full") ? 1.18 : 1;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(5.6 * bbScale, 0.3, 2.2),
        [
          sharedMat("#e3ded0", "paper"), sharedMat("#e3ded0", "paper"),
          new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.86, metalness: 0, envMapIntensity: 0.32 }),
          sharedMat("#e3ded0", "paper"), sharedMat("#e3ded0", "paper"), sharedMat("#e3ded0", "paper"),
        ],
      );
      board.position.y = 0.15;
      board.castShadow = true;
      board.receiveShadow = true;
      g.add(board);
      for (const [dx, dz] of [[-2.0, -0.95], [2.0, -0.95], [-2.0, 0.95], [2.0, 0.95]] as const) {
        g.add(cyl(0.14, 0.16, 0.1, mat("#232833", 0.6), dx, 0.02, dz, 16));
      }
      const bbLabel = flatLabel(perfboard ? "Perfboard · isolated pads" : "Breadboard · rails + rows", 2.2);
      bbLabel.position.set(0, 0.04, 1.55);
      g.add(bbLabel);
      break;
    }
    case "led": {
      const color = LED_COLORS[comp.props.color ?? "red"] ?? "#ff2d20";
      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.08,
        roughness: 0.18,
        metalness: 0,
        clearcoat: 0.85,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.1,
        transparent: true,
        opacity: 0.6,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18, 0, Math.PI * 2, 0, Math.PI / 2), material);
      dome.position.y = 0.52;
      dome.castShadow = true;
      g.add(dome);
      const body = cyl(0.21, 0.23, 0.3, material, 0, 0.38, 0);
      g.add(body);
      // Inner reflector cup + die + post, seen through the dome.
      g.add(cyl(0.085, 0.13, 0.2, sharedMat("#c8ccd4", "metal"), -0.05, 0.42, 0, 16));
      g.add(cyl(0.028, 0.028, 0.3, sharedMat("#c8ccd4", "metal"), 0.09, 0.4, 0, 10));
      const die = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 14, 10),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.3 }),
      );
      die.position.set(-0.05, 0.55, 0);
      g.add(die);
      g.add(cyl(0.24, 0.24, 0.07, material, 0, 0.22, 0));
      // Legs (anode longer)
      g.add(cyl(0.025, 0.025, 0.42, mat("#c8ccd4", 0.3, 0.9), -0.13, 0.2, 0.28, 8));
      g.add(cyl(0.025, 0.025, 0.34, mat("#c8ccd4", 0.3, 0.9), 0.13, 0.24, 0.28, 8));
      const haloTex = canvasTexture(128, 128, (ctx) => {
        const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
        grad.addColorStop(0, "rgba(255,255,255,0.9)");
        grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
      });
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: haloTex,
          color: new THREE.Color(color),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      halo.position.y = 0.55;
      halo.scale.set(1, 1, 1);
      halo.renderOrder = 5;
      g.add(halo);
      const light = new THREE.PointLight(new THREE.Color(color), 0, 3.2);
      light.position.y = 0.8;
      g.add(light);
      dyn.ledMaterials.set(comp.id, material);
      dyn.ledHalos.set(comp.id, halo);
      dyn.ledLights.set(comp.id, light);
      const label = flatLabel(compLabel(comp), 1.15);
      label.position.set(0, 0.04, 0.72);
      g.add(label);
      break;
    }
    case "resistor": {
      const ohms = comp.props.resistance ?? 220;
      const bodyMat = sharedMat("#d9b380", "ceramic");
      const body = cyl(0.13, 0.13, 0.62, bodyMat, 0, 0.42, 0, 20);
      body.rotation.z = Math.PI / 2;
      g.add(body);
      const bands = resistorBands(ohms);
      bands.forEach((bandColor, i) => {
        const band = cyl(0.138, 0.138, 0.07, mat(bandColor, 0.5), -0.2 + i * 0.13, 0.42, 0, 20);
        band.rotation.z = Math.PI / 2;
        g.add(band);
      });
      for (const sx of [-1, 1]) {
        const lead = cyl(0.022, 0.022, 0.4, sharedMat("#c8ccd4", "metal"), sx * 0.5, 0.42, 0, 8);
        lead.rotation.z = Math.PI / 2;
        g.add(lead);
        // Bent-down tinned lead into the breadboard.
        g.add(cyl(0.022, 0.022, 0.3, sharedMat("#c8ccd4", "metal"), sx * 0.7, 0.28, 0, 8));
      }
      const label = flatLabel(`${ohms}Ω`, 0.8);
      label.position.set(0, 0.04, 0.45);
      g.add(label);
      break;
    }
    case "pushbutton": {
      g.add(box(0.62, 0.28, 0.62, mat("#232833", 0.55), 0, 0.2, 0));
      g.add(box(0.5, 0.1, 0.5, mat("#39415a", 0.5), 0, 0.38, 0));
      const capMesh = cyl(0.19, 0.21, 0.18, mat("#7f1d2d", 0.4), 0, props.pressed.has(comp.id) ? 0.34 : 0.46, 0);
      g.add(capMesh);
      dyn.buttonCaps.set(comp.id, capMesh);
      const label = flatLabel(compLabel(comp), 1.5);
      label.position.set(0, 0.04, 0.78);
      g.add(label);
      break;
    }
    case "potentiometer": {
      g.add(cyl(0.34, 0.36, 0.28, mat("#2456c8", 0.5), 0, 0.22, 0));
      const value = comp.props.value ?? 512;
      const angle = -2.35 + (value / 1023) * 4.7;
      const knob = new THREE.Group();
      knob.position.y = 0.52;
      knob.rotation.y = -angle;
      const knobMesh = cyl(0.27, 0.29, 0.3, mat("#1c2027", 0.45), 0, 0, 0, 28);
      knob.add(knobMesh);
      knob.add(box(0.07, 0.05, 0.24, mat("#ffd60a", 0.4), 0, 0.16, -0.13));
      g.add(knob);
      const label = flatLabel(`${compLabel(comp)} · ${Math.round(value)}`, 1.7);
      label.position.set(0, 0.04, 0.85);
      g.add(label);
      break;
    }
    case "ultrasonic_hcsr04": {
      g.add(box(1.35, 0.12, 0.7, mat("#1450a0", 0.5), 0, 0.42, 0));
      for (const dx of [-0.34, 0.34]) {
        const eye = cyl(0.24, 0.24, 0.3, mat("#c8ccd4", 0.28, 0.95), dx, 0.62, -0.05, 28);
        g.add(eye);
        const meshMat = new THREE.MeshStandardMaterial({
          map: meshTexture(), bumpMap: meshTexture(), bumpScale: 0.5,
          roughness: 0.42, metalness: 0.85, envMapIntensity: 1.0,
        });
        g.add(cyl(0.17, 0.17, 0.05, meshMat, dx, 0.78, -0.05, 28));
      }
      g.add(box(0.22, 0.1, 0.18, mat("#1c2027", 0.5), 0, 0.52, 0.12));
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.42, 0.47, 40),
          new THREE.MeshBasicMaterial({ color: "#5db9ff", transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.85, -0.05);
        ring.renderOrder = 4;
        g.add(ring);
        dyn.ultraRings.push(ring);
      }
      const label = flatLabel(`HC-SR04 · ${comp.props.distance ?? 100} cm`, 1.7);
      label.position.set(0, 0.04, 0.85);
      g.add(label);
      break;
    }
    case "oled_ssd1306": {
      g.add(box(1.25, 0.1, 0.9, mat("#14181f", 0.5), 0, 0.34, 0));
      const canvas = document.createElement("canvas");
      canvas.width = 384;
      canvas.height = 220;
      drawOled(canvas, props.oledLines);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.08, 0.62),
        new THREE.MeshPhysicalMaterial({
          map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.55,
          roughness: 0.15, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.22,
          envMapIntensity: 1.2,
        }),
      );
      screen.rotation.x = -Math.PI / 2;
      screen.position.set(0, 0.4, 0.05);
      g.add(screen);
      dyn.oledCanvas = canvas;
      dyn.oledTexture = tex;
      for (let i = 0; i < 4; i++) {
        g.add(box(0.07, 0.3, 0.07, mat("#d4a017", 0.3, 0.9), -0.36 + i * 0.24, 0.2, -0.55));
      }
      const label = flatLabel("OLED SSD1306", 1.4);
      label.position.set(0, 0.04, 0.85);
      g.add(label);
      break;
    }
    default: {
      buildShapeInto(g, comp);
      break;
    }
  }
  return g;
}

/** Build one part's full 3D model (for the 360° inspector). */
export function buildPartModel(comp: Comp): THREE.Group {
  const dyn: DynamicRefs = {
    ledMaterials: new Map(),
    ledHalos: new Map(),
    ledLights: new Map(),
    buttonCaps: new Map(),
    oledCanvas: null,
    oledTexture: null,
    pendingRing: null,
    ultraRings: [],
  };
  const props = {
    project: { name: "", components: [comp], wires: [], code: "", explanation: [] },
    brightness: new Map([[comp.id, 0.85]]),
    pressed: new Set<string>(),
    oledLines: ["KRIYAAVID", "360 inspect"],
    selectedId: null,
    selectedWireId: null,
    pendingPin: null,
    resetSignal: 0,
    onSelect: () => undefined,
    onSelectWire: () => undefined,
    onPinClick: () => undefined,
    onMove: () => undefined,
    onButtonPress: () => undefined,
    onPotChange: () => undefined,
  } satisfies BenchProps;
  const group = buildComponent(comp, props, dyn);
  // The flat ground name-label belongs on the bench, not the turntable.
  const groundLabels: THREE.Object3D[] = [];
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry?.type === "PlaneGeometry" &&
        Math.abs(mesh.rotation.x + Math.PI / 2) < 0.01 && mesh.position.y <= 0.1) {
      groundLabels.push(obj);
    }
  });
  for (const label of groundLabels) label.removeFromParent();
  // light the LED model in the inspector
  for (const material of dyn.ledMaterials.values()) {
    material.emissiveIntensity = 1.6;
    material.opacity = 0.95;
  }
  for (const halo of dyn.ledHalos.values()) {
    (halo.material as THREE.SpriteMaterial).opacity = 0.55;
  }
  return group;
}
