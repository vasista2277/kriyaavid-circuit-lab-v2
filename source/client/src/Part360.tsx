// 360° part inspector — every one of the 207 parts can be orbited a full
// turn (including underneath), spun, viewed from preset sides, checked
// pin-by-pin, given a real-world variant, and added to the bench.
// Original clean-room viewer; models come from Bench3D/partModels.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { COMP_DEFAULTS, COMP_META, pinDefs, pinLocal, type Comp, type CompType } from "./circuit";
import { BOARD_FACTS, boardIdentityFor, nativePinLabel } from "./partVisuals";
import { signatureOf } from "./sensorSignature";
import { specSheet } from "./partSpecs";
import { GROUP_OF, applyVariantProps, defaultVariantOf, variantOf } from "./partCatalog";
import { buildPartModel } from "./Bench3D";
import { contactShadow, isShared, sharedMat } from "./materials";
import { Modal } from "./Modal";
import { searchParts, wrapIndex } from "./benchOps";

export interface Part360Props {
  type: CompType;
  initialVariant?: string;
  order: CompType[];
  onClose(): void;
  onAdd(type: CompType, variant?: string): void;
  onNavigate(type: CompType): void;
}

function pinSprite(text: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(16,42,92,0.92)";
    ctx.beginPath();
    ctx.roundRect(6, 14, 244, 68, 30);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 42px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 50, 232);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(0.72, 0.27, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function displayPins(type: CompType): string[] {
  const pins = pinDefs(type);
  if (type !== "breadboard") return pins;
  return ["+1", "-1", "1a", "5e", "8f", "15j"];
}

const VIEWS = [
  ["Front", 0, 65],
  ["Right", 90, 65],
  ["Back", 180, 65],
  ["Left", 270, 65],
  ["Top", 0, 8],
  ["Under", 0, 168],
] as const;

export function Part360({ type, initialVariant, order, onClose, onAdd, onNavigate }: Part360Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{
    setView(azimuthDeg: number, polarDeg: number): void;
    setAutoRotate(on: boolean): void;
    spin360(): void;
    setPinLabels(on: boolean): void;
    rebuild(type: CompType, variant?: string): void;
  } | null>(null);
  const [variant, setVariant] = useState<string | undefined>(undefined);
  const [autoRotate, setAutoRotate] = useState(true);
  const [pinLabels, setPinLabels] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const meta = COMP_META[type];
  const variantDef = variantOf(type);
  const pins = pinDefs(type);
  const index = Math.max(0, order.indexOf(type));

  // Reset variant when the part changes.
  useEffect(() => {
    setVariant(initialVariant ?? defaultVariantOf(type));
  }, [type, initialVariant]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");
      if (typing) return; // arrows edit the search box, Esc handled by Modal
      if (e.key === "ArrowRight") onNavigate(order[wrapIndex(index, 1, order.length)] ?? type);
      if (e.key === "ArrowLeft") onNavigate(order[wrapIndex(index, -1, order.length)] ?? type);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNavigate, order, index, type]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e9eef5");
    const pmrem = new THREE.PMREMGenerator(renderer);
    // Same procedural room environment as the 3D bench — no external HDR.
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.62;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(3.4, 3.0, 4.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0; // straight from the top…
    controls.maxPolarAngle = Math.PI; // …all the way underneath: full 360°
    controls.minDistance = 2.2;
    controls.maxDistance = 14;
    controls.target.set(0, 0.55, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2.4;

    scene.add(new THREE.HemisphereLight("#fffdf4", "#e0d2ae", 0.72));
    const key = new THREE.DirectionalLight("#fff1da", 2.8);
    key.position.set(5, 8, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight("#dfe9ff", 0.55);
    fill.position.set(-6, 3, 6);
    scene.add(fill);
    const rim = new THREE.DirectionalLight("#bcd4ff", 0.9);
    rim.position.set(-6, 4, -5);
    scene.add(rim);
    const under = new THREE.DirectionalLight("#ffe9a8", 0.55);
    under.position.set(0, -6, 2);
    scene.add(under);

    // Turntable disc
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.5, 0.14, 56),
      sharedMat("#102a5c", "plastic"),
    );
    disc.position.y = -0.07;
    disc.receiveShadow = true;
    scene.add(disc);
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.035, 10, 72),
      sharedMat("#c9a227", "gold"),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.005;
    scene.add(rimRing);
    const tableShadow = contactShadow(3.4, 3.4, 0.9);
    tableShadow.position.set(0.12, 0.012, 0.14);
    scene.add(tableShadow);

    const holder = new THREE.Group();
    scene.add(holder);
    const pinGroup = new THREE.Group();
    let spinUntil = 0;

    const disposeGroup = (group: THREE.Group) => {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !isShared(mesh.geometry)) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        const disposeMat = (m: THREE.Material) => {
          if (isShared(m)) return;
          const withMap = m as THREE.MeshStandardMaterial;
          if (withMap.map && !isShared(withMap.map)) withMap.map.dispose();
          m.dispose();
        };
        if (Array.isArray(material)) material.forEach(disposeMat);
        else if (material) disposeMat(material);
      });
      group.clear();
    };

    const rebuild = (nextType: CompType, nextVariant?: string) => {
      disposeGroup(holder);
      pinGroup.clear();
      const comp: Comp = {
        id: "inspect",
        type: nextType,
        x: 0,
        z: 0,
        props: {
          value: 512,
          angle: 90,
          distance: 100,
          ...(COMP_DEFAULTS[nextType] ?? {}),
          ...applyVariantProps(nextType, nextVariant ?? defaultVariantOf(nextType)),
        },
      };
      const model = buildPartModel(comp);
      // Centre + scale the model onto the turntable.
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const centre = bounds.getCenter(new THREE.Vector3());
      const scale = 3.35 / Math.max(size.x, size.z, size.y, 0.001);
      const inner = new THREE.Group();
      inner.add(model);
      model.position.set(-centre.x, -bounds.min.y, -centre.z);
      inner.scale.setScalar(scale);
      holder.add(inner);
      // Pin posts + labels, in the model's own coordinates.
      for (const pin of displayPins(nextType)) {
        const [lx, lz] = pinLocal(nextType, pin);
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035 / scale, 0.035 / scale, 0.34 / scale, 10),
          sharedMat("#d4a017", "gold"),
        );
        post.position.set(lx, 0.55, lz);
        pinGroup.add(post);
        const sprite = pinSprite(nativePinLabel(nextType, pin));
        sprite.scale.set(0.62 / scale, 0.23 / scale, 1);
        sprite.position.set(lx, 0.8, lz);
        pinGroup.add(sprite);
      }
      pinGroup.position.copy(model.position);
      inner.add(pinGroup);
      controls.target.set(0, Math.min(1.1, size.y * scale * 0.45), 0);
    };

    apiRef.current = {
      setView(azimuthDeg, polarDeg) {
        const dist = camera.position.distanceTo(controls.target);
        const polar = THREE.MathUtils.degToRad(polarDeg);
        const azimuth = THREE.MathUtils.degToRad(azimuthDeg);
        camera.position.set(
          controls.target.x + dist * Math.sin(polar) * Math.sin(azimuth),
          controls.target.y + dist * Math.cos(polar),
          controls.target.z + dist * Math.sin(polar) * Math.cos(azimuth),
        );
        controls.update();
      },
      setAutoRotate(on) {
        controls.autoRotate = on;
        controls.autoRotateSpeed = 2.4;
      },
      spin360() {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 20; // one full turn in ~3 seconds
        spinUntil = performance.now() + 3000;
      },
      setPinLabels(on) {
        pinGroup.visible = on;
      },
      rebuild,
    };

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (spinUntil && performance.now() > spinUntil) {
        spinUntil = 0;
        controls.autoRotateSpeed = 2.4;
        controls.autoRotate = autoRotateRef.current;
      }
      controls.update();
      // Turntable must not block the underneath view in a full 360° orbit.
      const aboveTable = camera.position.y > 0.12;
      disc.visible = aboveTable;
      rimRing.visible = aboveTable;
      tableShadow.visible = aboveTable;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      disposeGroup(holder);
      pmrem.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    apiRef.current?.rebuild(type, variant);
  }, [type, variant]);

  useEffect(() => {
    apiRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    apiRef.current?.setPinLabels(pinLabels);
  }, [pinLabels]);

  const btn =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[11px] px-4 py-2 text-sm font-bold shadow-sm transition-[background-color,box-shadow,transform] active:scale-[0.98]";
  const btnSecondary = `${btn} border border-neutral-300 bg-white text-black hover:bg-[#f2f5fa]`;

  const searchResults = searchParts(order, searchQ).slice(0, 12);
  return (
    <Modal wide label={`360 degree view of ${meta.name}`} onClose={onClose}>
      <div className="-m-1 p-1">
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold leading-tight text-[var(--navy)]">
              {meta.name}{variant ? ` · ${variant}` : ""}
            </h2>
            <p className="text-sm text-[var(--dim)]">
              {GROUP_OF[type]} · part {index + 1} of {order.length} · {pins.length} pin{pins.length === 1 ? "" : "s"} · {meta.spec}
              {boardIdentityFor(type, variant) ? ` · ${boardIdentityFor(type, variant)?.tagline}` : ""}
            </p>
          </div>
          <button type="button" className={btnSecondary} aria-label="Previous part"
            onClick={() => onNavigate(order[wrapIndex(index, -1, order.length)] ?? type)}>‹ Prev</button>
          <button type="button" className={btnSecondary} aria-label="Next part"
            onClick={() => onNavigate(order[wrapIndex(index, 1, order.length)] ?? type)}>Next ›</button>
          <button type="button" className={`${btn} bg-black text-white`} aria-label="Close 360 degree view"
            onClick={onClose}>✕ Close</button>
        </div>

        <div className="mt-2">
          <label className="block text-sm font-bold">
            Jump to part by name or id ({order.length} parts)
            <input type="search" value={searchQ}
              aria-label="Search parts by name or id"
              placeholder="e.g. pi 5, ultrasonic, led_ring_12"
              className="mt-1 w-full rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
              onChange={(e) => setSearchQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchResults[0]) {
                  onNavigate(searchResults[0]);
                  setSearchQ("");
                }
              }} />
          </label>
          {searchQ.trim() && (
            searchResults.length ? (
              <ul className="mt-1 flex flex-wrap gap-1.5" aria-label="Part search results">
                {searchResults.map((t) => (
                  <li key={t}>
                    <button type="button" className={btnSecondary}
                      aria-label={`Jump to ${COMP_META[t].name}, part ${order.indexOf(t) + 1} of ${order.length}`}
                      onClick={() => { onNavigate(t); setSearchQ(""); }}>
                      {order.indexOf(t) + 1}. {COMP_META[t].name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status" className="mt-1 text-sm font-semibold">
                No part found for “{searchQ}”.{" "}
                <button type="button" className="underline" aria-label="Clear part search"
                  onClick={() => setSearchQ("")}>Clear search</button>
              </p>
            )
          )}
        </div>

        <div className="relative mt-2 h-[46dvh] min-h-[300px] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#e9eef5] sm:h-[52dvh]">
          {failed ? (
            <p className="p-4 text-sm font-semibold">
              3D could not start here (WebGL unavailable). The part still adds, wires and simulates normally on the bench.
            </p>
          ) : (
            <div ref={mountRef} className="absolute inset-0" role="img"
              aria-label={`Rotatable 3D model of ${meta.name}. Drag to orbit a full 360 degrees, pinch or scroll to zoom.`} />
          )}
          <p className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-black/65 px-2 py-1 text-xs font-bold text-white">
            Drag to orbit 360° — top, sides and underneath · pinch to zoom
          </p>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Camera views">
          {VIEWS.map(([label, az, polar]) => (
            <button key={label} type="button" className={btnSecondary}
              aria-label={`View ${meta.name} from ${label.toLowerCase()}`}
              onClick={() => apiRef.current?.setView(az, polar)}>{label}</button>
          ))}
          <button type="button" className={`${btn} bg-[var(--burgundy)] text-white`}
            aria-label={`Spin ${meta.name} one full 360 degree turn`}
            onClick={() => apiRef.current?.spin360()}>⟳ Spin 360°</button>
          <button type="button" className={btnSecondary} aria-pressed={autoRotate}
            aria-label={autoRotate ? "Stop auto-rotate" : "Start auto-rotate"}
            onClick={() => setAutoRotate((v) => !v)}>{autoRotate ? "⏸ Auto-rotate" : "▶ Auto-rotate"}</button>
          <button type="button" className={btnSecondary} aria-pressed={pinLabels}
            aria-label={pinLabels ? "Hide pin labels" : "Show pin labels"}
            onClick={() => setPinLabels((v) => !v)}>{pinLabels ? "Pins: on" : "Pins: off"}</button>
        </div>

        <div className="mt-2 flex flex-wrap items-end gap-2">
          {variantDef && (
            <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-sm font-bold">
              {variantDef.label} variant
              <select aria-label={`${meta.name} ${variantDef.label} variant`} value={variant ?? defaultVariantOf(type)}
                className="min-h-11 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
                onChange={(e) => setVariant(e.target.value)}>
                {variant && !variantDef.options.includes(variant) && (
                  <option value={variant}>{variant} (custom)</option>
                )}
                {variantDef.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </label>
          )}
          <button type="button" className={`${btn} flex-1 bg-black px-6 text-base font-extrabold text-white hover:bg-neutral-800`}
            aria-label={`Add ${meta.name}${variant ? ` ${variant}` : ""} to bench`}
            onClick={() => onAdd(type, variant)}>
            ＋ Add to bench
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--dim)]">
          Pins: {pins.slice(0, 24).join(" · ")}{pins.length > 24 ? ` · …and ${pins.length - 24} more` : ""}
        </p>
        {(type === "raspberry_pi_4" || type === "raspberry_pi_5") && (
          <p className="mt-1 text-xs text-[var(--dim)]">
            BCM + physical header pins: GPIO2=pin3 · GPIO3=pin5 · GPIO4=pin7 · GPIO17=pin11 ·
            GPIO27=pin13 · GPIO22=pin15 · GPIO10=pin19 · GPIO9=pin21 · GPIO11=pin23 · GPIO5=pin29 ·
            GPIO6=pin31 · GPIO13=pin33 · GPIO19=pin35 · GPIO26=pin37 · GPIO14=pin8 · GPIO15=pin10 ·
            GPIO18=pin12 · GPIO23=pin16 · GPIO24=pin18 · GPIO25=pin22 · GPIO8=pin24 · GPIO7=pin26 ·
            GPIO12=pin32 · GPIO16=pin36 · GPIO20=pin38 · GPIO21=pin40 · 3.3V=pin1 · 5V=pin2 · GND=pin6.
            Python gpiozero uses BCM numbers. 3.3V logic, no analog input.
          </p>
        )}
        {signatureOf(type) && (
          <p className="mt-1 text-sm">
            <strong>Sensing organ:</strong> {signatureOf(type)?.organ} — sensing edge up, pin edge down,
            same silhouette in palette, 2D bench, 3D bench and here.
          </p>
        )}
        {(() => {
          const sheet = specSheet(type, variant);
          return (
            <div className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm"
              aria-label={`Spec sheet for ${meta.name}`}>
              <h3 className="font-extrabold text-[var(--navy)]">📐 Real spec sheet</h3>
              <p className="mt-1"><strong>Size:</strong> {sheet.sizeMm} · <strong>Supply:</strong> {sheet.supply}</p>
              <p className="mt-1"><strong>Pins:</strong> {sheet.pins}</p>
              <p className="mt-1"><strong>Capacity / range:</strong> {sheet.capacity}</p>
              {sheet.warnings.map((w) => (
                <p key={w} className="mt-1 text-[var(--burgundy)]"><strong>⚠</strong> {w}</p>
              ))}
              <p className="mt-1 text-xs text-[var(--dim)]">
                Shaded-original procedural model at true relative size — not a photoreal scan.
              </p>
            </div>
          );
        })()}
        {BOARD_FACTS[type] && (
          <div className="mt-2 rounded-2xl bg-[var(--surface2)] p-3 text-sm">
            <p><strong>Logic:</strong> {BOARD_FACTS[type]?.logic} · <strong>ADC:</strong> {BOARD_FACTS[type]?.adc}</p>
            <p className="mt-1"><strong>Native silkscreen:</strong> {BOARD_FACTS[type]?.pinNames}</p>
            <p className="mt-1"><strong>Watch out:</strong> {BOARD_FACTS[type]?.caution}</p>
            <p className="mt-1 text-[var(--dim)]">
              Pins above are the board's native silkscreen. Sketch pin numbers
              map onto them in layout order; old saved circuits migrate automatically.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
