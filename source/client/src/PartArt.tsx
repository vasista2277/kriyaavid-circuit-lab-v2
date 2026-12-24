// Distinct natural artwork for every part — one identity table
// (partVisuals.ts) drives palette tiles, the 2D bench (BoardFace /
// ModuleFace below), the 3D bench and the 360° inspector, so a Pico is
// green castellated everywhere and an ESP32 is black with an antenna
// keep-out everywhere. Original clean-room SVG drawings from generic
// factual form factors; no competitor assets or branding.

import { BOARD_LAYOUTS, COMP_META, pinLocal, type CompType } from "./circuit";
import { SHAPE_OF, type PartShape } from "./partCatalog";
import {
boardIdentityFor, bodyColor, detailSeed, motifOf, shortCode,
type BoardIdentity,
} from "./partVisuals";
import { signatureOf } from "./sensorSignature";
import { useId, type ReactNode } from "react";
import { gradientStops, shade, type MaterialClass } from "./materials";

/** Unique-id SVG gradient for one lit face (top-left key light).
 *  Shared material classes from materials.ts drive the stops, so the
 *  2D face matches the 3D material of the same part. */
function FaceGradient({ id, color, cls }: { id: string; color: string; cls: MaterialClass }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0.55" y2="1">
      {gradientStops(color, cls).map(([off, col]) => (
        <stop key={off} offset={`${off * 100}%`} stopColor={col} />
      ))}
    </linearGradient>
  );
}

function useFaceId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
}

/** Mounting hole with gold annulus + dark bore + inner shadow. */
function MountHole({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g pointerEvents="none">
      <circle cx={cx} cy={cy} r={r} fill="#d4a017" />
      <circle cx={cx} cy={cy} r={r * 0.64} fill="#14100a" />
      <path d={`M ${cx - r * 0.45} ${cy - r * 0.2} A ${r * 0.55} ${r * 0.55} 0 0 1 ${cx + r * 0.2} ${cy - r * 0.5}`}
        fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={r * 0.22} />
    </g>
  );
}

// ------------------------------------------------------------------ helpers
function pinXs(w: number, n: number): number[] {
  const x0 = -w / 2 + 0.3;
  const x1 = w / 2 - 0.3;
  return Array.from({ length: n }, (_, i) => (n === 1 ? 0 : x0 + (i / (n - 1)) * (x1 - x0)));
}

function UsbPort({ id, x, y, s = 1 }: { id: BoardIdentity; x: number; y: number; s?: number }) {
  const metal = "#c8ccd4";
  const dark = "#3a4256";
  switch (id.usb) {
    case "usb-b":
      return (<g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x={-0.3} y={-0.34} width={0.6} height={0.68} rx={0.07} fill={metal} stroke="#6b7280" strokeWidth={0.035} />
        <rect x={-0.2} y={-0.24} width={0.4} height={0.48} rx={0.05} fill={dark} />
        <rect x={-0.2} y={-0.05} width={0.4} height={0.1} fill="#e8ecf4" />
      </g>);
    case "mini":
      return (<g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M -0.26 -0.2 L 0.26 -0.14 L 0.26 0.14 L -0.26 0.2 Z" fill={metal} stroke="#6b7280" strokeWidth={0.035} />
        <rect x={-0.18} y={-0.08} width={0.34} height={0.16} fill={dark} />
      </g>);
    case "usb-c":
      return (<g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x={-0.3} y={-0.15} width={0.6} height={0.3} rx={0.15} fill={metal} stroke="#6b7280" strokeWidth={0.035} />
        <rect x={-0.2} y={-0.06} width={0.4} height={0.12} rx={0.06} fill={dark} />
      </g>);
    case "dual-c":
      return (<g transform={`translate(${x} ${y}) scale(${s})`}>
        {[-0.24, 0.24].map((dy) => (
          <g key={dy} transform={`translate(0 ${dy})`}>
            <rect x={-0.3} y={-0.15} width={0.6} height={0.3} rx={0.15} fill={metal} stroke="#6b7280" strokeWidth={0.035} />
            <rect x={-0.2} y={-0.06} width={0.4} height={0.12} rx={0.06} fill={dark} />
          </g>
        ))}
      </g>);
    case "usb-a":
      return (<g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x={-0.55} y={-0.3} width={0.62} height={0.6} rx={0.04} fill="#232833" stroke="#46536e" strokeWidth={0.035} />
        {[-0.18, -0.06, 0.06, 0.18].map((dy) => (
          <rect key={dy} x={-0.48} y={dy - 0.035} width={0.4} height={0.07} fill="#d4a017" />
        ))}
      </g>);
    default: // micro
      return (<g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M -0.28 -0.17 L 0.28 -0.12 L 0.28 0.12 L -0.28 0.17 Z" fill={metal} stroke="#6b7280" strokeWidth={0.035} />
        <rect x={-0.2} y={-0.07} width={0.38} height={0.14} fill={dark} />
      </g>);
  }
}

function AntennaZone({ x, y, w, h, silk }: { x: number; y: number; w: number; h: number; silk: string }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={0.06}
        fill="#000000" fillOpacity={0.35} stroke={silk} strokeOpacity={0.5} strokeWidth={0.025} strokeDasharray="0.09 0.06" />
      <path d={`M ${x - w / 2 + 0.1} ${y + h / 2 - 0.14}
        l ${w * 0.28} 0 l 0 ${-h * 0.28} l ${-w * 0.2} 0 l 0 ${-h * 0.28}
        l ${w * 0.28} 0 l 0 ${-h * 0.24}`}
        fill="none" stroke="#d4a017" strokeWidth={0.055} strokeLinejoin="round" />
      <text x={x} y={y + h / 2 - 0.04} textAnchor="middle" fontSize={0.13} fontWeight={700} fill={silk} opacity={0.85}>ANT</text>
    </g>
  );
}

/** 2D board face in bench units, centred on origin. Used on the bench and
 *  scaled into palette tiles. Pin rows align with pinLocal() geometry. */
export function BoardFace({ type, variant, running, titleUnits, minorSilk = true }: {
  type: CompType; variant?: string; running?: boolean;
  /** Counter-scaled board-title size in bench units so the title
   *  renders at its screen-px floor at any zoom (board letters). */
  titleUnits?: number;
  /** Minor silkscreen (logic line, PWR, button words) — hidden
   *  below 100% zoom instead of rendering tiny. */
  minorSilk?: boolean;
}) {
  const meta = COMP_META[type];
  const id = boardIdentityFor(type, variant);
  const gradId = useFaceId("pcb");
  const metalId = useFaceId("metal");
  if (!id) return null;
  const w = meta.w;
  const d = meta.d;
  const isEsp8266 = type === "esp8266_wifi";
  const wemos = (variant ?? "").toLowerCase().includes("wemos");
  const cam = (variant ?? "").toLowerCase().includes("cam");
  const topZ = -d / 2 + 0.24;
  const botZ = d / 2 - 0.24;
  const layout = BOARD_LAYOUTS[type];
  const topXs = pinXs(w, layout?.top.length ?? 14);
  const botXs = pinXs(w, layout?.bottom.length ?? 9);
  const xs = topXs;
  const nameSize = Math.min(
    Math.max(0.36, (w * 0.8) / Math.max(4, id.short.length * 0.62)),
    Math.max(Math.min(0.36, (w * 0.42) / Math.max(4, id.short.length * 0.62)), titleUnits ?? 0),
  );
  const headerRow = (z: number, key: string, rowXs: number[] = xs) => {
    if (id.headers === "female") {
      return (
        <g key={key}>
          <rect x={-w / 2 + 0.18} y={z - 0.16} width={w - 0.36} height={0.32} rx={0.04} fill="#14181f" />
          {rowXs.map((x, i) => <circle key={i} cx={x} cy={z} r={0.062} fill="#000" stroke="#3a4256" strokeWidth={0.02} />)}
        </g>
      );
    }
    if (id.headers === "castellated") {
      return (
        <g key={key}>
          {rowXs.map((x, i) => (
            <path key={i} d={`M ${x - 0.09} ${z} A 0.09 0.09 0 0 1 ${x + 0.09} ${z} Z`}
              fill="#d4a017" stroke="#8a6d1a" strokeWidth={0.02}
              transform={z < 0 ? `rotate(180 ${x} ${z})` : undefined} />
          ))}
        </g>
      );
    }
    if (id.headers === "pads") {
      return (
        <g key={key}>
          {rowXs.map((x, i) => <rect key={i} x={x - 0.07} y={z - 0.1} width={0.14} height={0.2} rx={0.03} fill="#d4a017" />)}
        </g>
      );
    }
    return (
      <g key={key}>
        <rect x={-w / 2 + 0.2} y={z - 0.11} width={w - 0.4} height={0.22} rx={0.03} fill="#1c2027" />
        {rowXs.map((x, i) => <rect key={i} x={x - 0.035} y={z - 0.13} width={0.07} height={0.26} fill="#d4a017" />)}
      </g>
    );
  };
  const chipX = w * 0.16;
  return (
    <g>
      <defs>
        <FaceGradient id={gradId} color={id.pcb} cls="pcb" />
        <FaceGradient id={metalId} color="#c8ccd4" cls="metal" />
      </defs>
      {/* Board edge thickness under the lit top face */}
      <rect x={-w / 2} y={-d / 2 + 0.09} width={w} height={d} rx={0.14} fill={shade(id.pcb, -0.48)} pointerEvents="none" />
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.14} fill={`url(#${gradId})`} stroke={id.pcbDark} strokeWidth={0.05} />
      {/* Bevel highlight along the lit edges */}
      <path d={`M ${-w / 2 + 0.14} ${-d / 2 + 0.035} H ${w / 2 - 0.14} M ${-w / 2 + 0.035} ${-d / 2 + 0.14} V ${d / 2 - 0.14}`}
        stroke="#ffffff" strokeOpacity={0.4} strokeWidth={0.035} fill="none" pointerEvents="none" />
      <rect x={-w / 2} y={-d / 2} width={w} height={d * 0.42} rx={0.14} fill="#ffffff" opacity={0.08} pointerEvents="none" />
      {/* PCB traces */}
      <g stroke="#ffffff" strokeOpacity={0.16} strokeWidth={0.03} fill="none">
        <path d={`M ${-w / 2 + 0.3} ${-d / 4} L ${-w / 6} ${-d / 4} L 0 ${-d / 8} L ${w / 3} ${-d / 8}`} />
        <path d={`M ${-w / 2 + 0.3} ${d / 4} L ${-w / 8} ${d / 4} L ${w / 8} ${d / 8} L ${w / 2 - 0.4} ${d / 8}`} />
      </g>
      <MountHole cx={-w / 2 + 0.16} cy={-d / 2 + 0.16} r={0.075} />
      <MountHole cx={w / 2 - 0.16} cy={d / 2 - 0.16} r={0.075} />
      {!isEsp8266 && headerRow(topZ, "top")}
      {headerRow(botZ, "bot", botXs)}
      {/* End header (Mega D22–D53): holes at the exact pinLocal dots,
          one per real pin — no decorative fake holes. */}
      {(layout?.right?.length ?? 0) > 0 && (
        <g>
          <rect x={w / 2 - 0.42} y={-d / 2 + 0.1} width={0.36} height={d - 0.2} rx={0.04} fill="#14181f" />
          {(layout?.right ?? []).map((pin) => {
            const [lx, lz] = pinLocal(type, pin);
            return <circle key={pin} cx={lx} cy={lz} r={0.045} fill="#000" stroke="#3a4256" strokeWidth={0.016} />;
          })}
        </g>
      )}
      {/* USB + barrel jack on the left edge */}
      <UsbPort id={id} x={-w / 2 + 0.02} y={id.barrel ? -d / 4 : 0} s={d > 2.6 ? 0.88 : 0.9} />
      {id.barrel && (
        <g>
          <rect x={-w / 2 - 0.05} y={d / 4 - 0.24} width={0.46} height={0.48} rx={0.09} fill="#14181f" stroke="#3a4256" strokeWidth={0.03} />
          <circle cx={-w / 2 + 0.05} cy={d / 4} r={0.17} fill="#000" stroke="#46536e" strokeWidth={0.03} />
          <circle cx={-w / 2 + 0.05} cy={d / 4} r={0.06} fill="#c8ccd4" />
        </g>
      )}
      {/* Raspberry Pi port cluster: Ethernet + 2x USB stacks on the right
          edge, micro-HDMI pair on the bottom edge, CSI ribbon; Pi 5 adds
          power button, RTC + PCIe FPC and dual camera/display connectors. */}
      {(type === "raspberry_pi_4" || type === "raspberry_pi_5") && (
        <g>
          <rect x={w / 2 - 0.62} y={-d / 2 + 0.42} width={0.66} height={0.78} rx={0.05} fill={`url(#${metalId})`} stroke="#7d8590" strokeWidth={0.03} />
          <rect x={w / 2 - 0.5} y={-d / 2 + 0.56} width={0.42} height={0.5} fill="#14181f" />
          <text x={w / 2 - 0.29} y={-d / 2 + 0.38} fontSize={0.17} fontWeight={800} fill="#ffffff" textAnchor="middle">ETH</text>
          {[-0.28, 0.52].map((dy, i) => (
            <g key={i}>
              <rect x={w / 2 - 0.56} y={dy} width={0.6} height={0.62} rx={0.04} fill={`url(#${metalId})`} stroke="#7d8590" strokeWidth={0.03} />
              <rect x={w / 2 - 0.46} y={dy + 0.1} width={0.4} height={0.16} fill={i === 0 ? "#2456c8" : "#14181f"} />
              <rect x={w / 2 - 0.46} y={dy + 0.36} width={0.4} height={0.16} fill={i === 0 ? "#2456c8" : "#14181f"} />
            </g>
          ))}
          <text x={w / 2 - 0.26} y={1.32} fontSize={0.16} fontWeight={800} fill="#ffffff" textAnchor="middle">USB</text>
          {[-1.15, -0.55].map((dx, i) => (
            <g key={i}>
              <rect x={dx} y={d / 2 - 0.3} width={0.44} height={0.3} rx={0.05} fill={`url(#${metalId})`} stroke="#7d8590" strokeWidth={0.025} />
              <rect x={dx + 0.07} y={d / 2 - 0.2} width={0.3} height={0.12} fill="#14181f" />
            </g>
          ))}
          <text x={-0.85} y={d / 2 - 0.38} fontSize={0.15} fontWeight={800} fill="#ffffff" textAnchor="middle">2×micro-HDMI</text>
          <rect x={0.55} y={-0.75} width={0.16} height={1.1} rx={0.03} fill="#f2f0e9" stroke="#8a8d91" strokeWidth={0.025} />
          <text x={0.63} y={0.52} fontSize={0.14} fontWeight={800} fill="#ffffff" textAnchor="middle">{type === "raspberry_pi_5" ? "CAM/DISP×2" : "CSI"}</text>
          {/* Pi micro-detail (procedural original, datasheet facts):
              40-pin GPIO silkscreen, ACT/PWR LEDs, SoC + RAM labels,
              microSD edge, USB-C power, Pi4 audio jack vs Pi5 power
              button + fan header. Never a photo/scan claim. */}
          <text x={-w / 2 + 0.55} y={-d / 2 + 0.62} fontSize={0.15} fontWeight={800} fill="#ffffff">40-PIN GPIO · 3.3V</text>
          <circle cx={-w / 2 + 0.42} cy={d / 2 - 0.95} r={0.075} fill="#2ec46b" stroke="#14532d" strokeWidth={0.02} />
          <text x={-w / 2 + 0.58} y={d / 2 - 0.9} fontSize={0.13} fontWeight={800} fill="#ffffff">ACT</text>
          <circle cx={-w / 2 + 0.42} cy={d / 2 - 0.68} r={0.075} fill="#e63946" stroke="#7a1e2b" strokeWidth={0.02} />
          <text x={-w / 2 + 0.58} y={d / 2 - 0.63} fontSize={0.13} fontWeight={800} fill="#ffffff">PWR</text>
          <text x={chipX} y={0.62} fontSize={0.15} fontWeight={800} fill="#ffffff" textAnchor="middle">
            {type === "raspberry_pi_5" ? "BCM2712 · 2.4GHz" : "BCM2711 · 1.8GHz"}
          </text>
          <text x={chipX} y={0.84} fontSize={0.13} fontWeight={700} fill="#ffffff" textAnchor="middle" opacity={0.9}>
            {type === "raspberry_pi_5" ? "LPDDR4X RAM · RP1 I/O" : "LPDDR4 RAM"}
          </text>
          <rect x={-w / 2 - 0.04} y={-0.28} width={0.34} height={0.56} rx={0.04} fill="#14181f" stroke="#3a4256" strokeWidth={0.025} />
          <text x={-w / 2 + 0.42} y={0.05} fontSize={0.12} fontWeight={800} fill="#ffffff">microSD</text>
          <text x={-w / 2 + 0.55} y={d / 2 - 0.34} fontSize={0.12} fontWeight={800} fill="#ffffff" textAnchor="middle">USB-C 5V</text>
          {type === "raspberry_pi_4" ? (
            <g>
              <circle cx={0.05} cy={d / 2 - 0.42} r={0.17} fill="#14181f" stroke="#3a4256" strokeWidth={0.025} />
              <circle cx={0.05} cy={d / 2 - 0.42} r={0.07} fill="#000" />
              <text x={0.05} y={d / 2 - 0.68} fontSize={0.12} fontWeight={800} fill="#ffffff" textAnchor="middle">AUDIO</text>
            </g>
          ) : (
            <g>
              <circle cx={0.05} cy={d / 2 - 0.42} r={0.14} fill="#f2f0e9" stroke="#8a8d91" strokeWidth={0.025} />
              <text x={0.05} y={d / 2 - 0.68} fontSize={0.12} fontWeight={800} fill="#ffffff" textAnchor="middle">POWER BTN</text>
              <rect x={0.38} y={d / 2 - 0.58} width={0.42} height={0.2} rx={0.03} fill="#f2f0e9" stroke="#8a8d91" strokeWidth={0.02} />
              <text x={0.59} y={d / 2 - 0.68} fontSize={0.11} fontWeight={800} fill="#ffffff" textAnchor="middle">FAN</text>
            </g>
          )}
          {type === "raspberry_pi_5" && (
            <g>
              <rect x={-w / 2 + 0.55} y={d / 2 - 0.62} width={0.5} height={0.2} rx={0.04} fill="#14181f" stroke="#3a4256" strokeWidth={0.025} />
              <text x={-w / 2 + 0.8} y={d / 2 - 0.7} fontSize={0.14} fontWeight={800} fill="#ffffff" textAnchor="middle">PCIe FPC</text>
              <circle cx={-w / 2 + 1.45} cy={d / 2 - 0.52} r={0.11} fill="#f2f0e9" stroke="#8a8d91" strokeWidth={0.025} />
              <text x={-w / 2 + 1.45} y={d / 2 - 0.74} fontSize={0.13} fontWeight={800} fill="#ffffff" textAnchor="middle">RTC</text>
            </g>
          )}
        </g>
      )}
      {/* main silicon */}
      {id.chip === "dip" && (
        <g>
          <rect x={chipX - 0.85} y={-0.34} width={1.7} height={0.68} rx={0.05} fill="#17233b" stroke="#3a4256" strokeWidth={0.03} />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} stroke="#c8ccd4" strokeWidth={0.04}>
              <line x1={chipX - 0.72 + i * 0.18} y1={-0.34} x2={chipX - 0.72 + i * 0.18} y2={-0.48} />
              <line x1={chipX - 0.72 + i * 0.18} y1={0.34} x2={chipX - 0.72 + i * 0.18} y2={0.48} />
            </g>
          ))}
          <path d={`M ${chipX - 0.85} -0.14 A 0.14 0.14 0 0 1 ${chipX - 0.85} 0.14 Z`} fill="#39415a" />
        </g>
      )}
      {(id.chip === "qfp" || id.chip === "square") && (
        <g>
          <rect x={chipX - 0.34} y={-0.34} width={0.68} height={0.68} rx={0.04} fill="#17233b" stroke="#3a4256" strokeWidth={0.03}
            transform={id.chip === "qfp" ? `rotate(0 ${chipX} 0)` : undefined} />
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i} stroke="#c8ccd4" strokeWidth={0.035}>
              <line x1={chipX - 0.27 + i * 0.11} y1={-0.34} x2={chipX - 0.27 + i * 0.11} y2={-0.46} />
              <line x1={chipX - 0.27 + i * 0.11} y1={0.34} x2={chipX - 0.27 + i * 0.11} y2={0.46} />
              <line x1={chipX - 0.34} y1={-0.27 + i * 0.11} x2={chipX - 0.46} y2={-0.27 + i * 0.11} />
              <line x1={chipX + 0.34} y1={-0.27 + i * 0.11} x2={chipX + 0.46} y2={-0.27 + i * 0.11} />
            </g>
          ))}
          <circle cx={chipX - 0.22} cy={-0.22} r={0.05} fill="#ffe9a8" />
        </g>
      )}
      {id.chip === "shield" && (
        <g>
          <rect x={chipX - 0.62} y={-0.52} width={1.24} height={1.04} rx={0.12} fill={`url(#${metalId})`} stroke="#8a8d91" strokeWidth={0.035} />
          <rect x={chipX - 0.62} y={-0.52} width={1.24} height={0.34} rx={0.12} fill="#ffffff" opacity={0.35} />
          <circle cx={chipX - 0.42} cy={-0.32} r={0.05} fill="#8a8d91" />
          <circle cx={chipX + 0.42} cy={0.32} r={0.05} fill="#8a8d91" />
          {cam && (
            <g>
              <circle cx={chipX} cy={0} r={0.34} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
              <circle cx={chipX} cy={0} r={0.2} fill="#1d4e89" />
              <circle cx={chipX - 0.07} cy={-0.08} r={0.06} fill="#7ee2ff" />
            </g>
          )}
        </g>
      )}
      {id.chip === "tiny" && (
        <g>
          <rect x={chipX - 0.42} y={-0.26} width={0.84} height={0.52} rx={0.04} fill="#17233b" stroke="#3a4256" strokeWidth={0.03} />
          {Array.from({ length: 4 }, (_, i) => (
            <g key={i} stroke="#c8ccd4" strokeWidth={0.04}>
              <line x1={chipX - 0.3 + i * 0.2} y1={-0.26} x2={chipX - 0.3 + i * 0.2} y2={-0.4} />
              <line x1={chipX - 0.3 + i * 0.2} y1={0.26} x2={chipX - 0.3 + i * 0.2} y2={0.4} />
            </g>
          ))}
        </g>
      )}
      {id.antenna && !cam && (
        <AntennaZone x={w / 2 - (wemos ? 0.42 : 0.5)} y={-d / 2 + 0.62} w={wemos ? 0.7 : 0.85} h={0.72} silk={id.silk} />
      )}
      {id.caps && (
        <g>
          <circle cx={chipX - 0.55} cy={0.78} r={0.2} fill="#2456c8" stroke="#102a5c" strokeWidth={0.03} />
          <circle cx={chipX - 0.05} cy={0.78} r={0.2} fill="#2456c8" stroke="#102a5c" strokeWidth={0.03} />
          <path d={`M ${chipX - 0.68} 0.78 h 0.26 M ${chipX - 0.55} 0.65 v 0.26 M ${chipX - 0.18} 0.78 h 0.26 M ${chipX - 0.05} 0.65 v 0.26`} stroke="#e8ecf4" strokeWidth={0.04} />
          <ellipse cx={chipX - 0.62} cy={0.7} rx={0.07} ry={0.045} fill="#ffffff" opacity={0.5} pointerEvents="none" />
          <ellipse cx={chipX - 0.12} cy={0.7} rx={0.07} ry={0.045} fill="#ffffff" opacity={0.5} pointerEvents="none" />
          <rect x={chipX + 0.55} y={-0.85} width={0.44} height={0.26} rx={0.1} fill="#c8ccd4" stroke="#8a8d91" strokeWidth={0.025} />
        </g>
      )}
      {id.jumpers && (
        <g>
          {[-0.16, 0.16].map((dx) => (
            <rect key={dx} x={chipX - 0.85 + dx - 0.09} y={-0.3} width={0.18} height={0.6} rx={0.04} fill="#f5c518" stroke="#8a6d1a" strokeWidth={0.025} />
          ))}
        </g>
      )}
      {/* buttons beside USB */}
      {id.buttons.map((label, i) => {
        const bx = -w / 2 + 0.62;
        const by = id.barrel ? -d / 2 + 0.62 + i * 0.5 : (i - (id.buttons.length - 1) / 2) * 0.62 + (d > 2 ? 0.55 : 0.48);
        const white = label === "BOOTSEL";
        return (
          <g key={label}>
            <rect x={bx - 0.17} y={by - 0.13} width={0.34} height={0.26} rx={0.05}
              fill={white ? "#f2f0e9" : "#232833"} stroke="#46536e" strokeWidth={0.025} />
            <circle cx={bx} cy={by} r={0.07} fill={white ? "#c8ccd4" : label === "RESET" || label === "RST" ? "#d32f2f" : "#39415a"} />
            {minorSilk && <text x={bx} y={by + 0.3} textAnchor="middle" fontSize={0.13} fontWeight={700} fill={id.silk}>{label}</text>}
          </g>
        );
      })}
      {/* power LED */}
      <circle cx={w / 2 - 0.66} cy={-d / 2 + 0.58} r={0.09} fill={running ? "#22e06c" : "#2e7d5b"} stroke="#0c0d10" strokeWidth={0.02} />
      {minorSilk && <text x={w / 2 - 0.66} y={-d / 2 + 0.86} textAnchor="middle" fontSize={0.14} fontWeight={700} fill={id.silk}>PWR</text>}
      {/* silkscreen name — one layer, clear of chip and pin rows */}
      <text x={-w * 0.24} y={0.02} textAnchor="middle" fontSize={nameSize} fontWeight={800} fill={id.silk}
        stroke={id.pcb} strokeWidth={0.05} paintOrder="stroke">
        {id.short}
      </text>
      {minorSilk && (
      <text x={-w * 0.24} y={0.02 + nameSize + 0.1} textAnchor="middle" fontSize={0.16} fontWeight={700}
        fill={id.silk} opacity={0.9} stroke={id.pcb} strokeWidth={0.04} paintOrder="stroke">
        {id.logic} LOGIC
      </text>
      )}
    </g>
  );
}

// ------------------------------------------------------------- module face
function MotifArt({ type, cx, cy, s }: { type: CompType; cx: number; cy: number; s: number }) {
  const motif = motifOf(type);
  const seed = detailSeed(type);
  const ink = "#e8ecf4";
  switch (motif) {
    case "lens":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <circle r={0.34} fill="#101418" stroke="#c8ccd4" strokeWidth={0.05} />
        <circle r={0.2} fill={["#1d4e89", "#4a2d82", "#14666b", "#7a1e2b"][seed]} />
        <circle cx={-0.08} cy={-0.09} r={0.06} fill="#7ee2ff" />
        {seed % 2 === 0 && <circle cx={0.3} cy={-0.26} r={0.07} fill="#ffd60a" />}
      </g>);
    case "dual-window":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        {[-0.26, 0.26].map((dx) => (
          <g key={dx}>
            <rect x={dx - 0.18} y={-0.2} width={0.36} height={0.4} rx={0.07} fill="#101418" stroke="#c8ccd4" strokeWidth={0.04} />
            <circle cx={dx} cy={0} r={0.1} fill="#3a6ad9" />
          </g>
        ))}
      </g>);
    case "vents":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.3} y={-0.42} width={0.6} height={0.84} rx={0.09} fill={ink} opacity={0.92} />
        {[-0.26, -0.09, 0.08, 0.25].map((y) => (
          <line key={y} x1={-0.2} y1={y} x2={0.2} y2={y} stroke="#39415a" strokeWidth={0.07} strokeLinecap="round" />
        ))}
      </g>);
    case "hole-grid":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.34} y={-0.3} width={0.68} height={0.6} rx={0.06} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        {[-0.18, 0, 0.18].map((x) => [-0.14, 0.02, 0.18].map((y) => (
          <circle key={`${x}-${y}`} cx={x} cy={y - 0.02} r={0.045} fill="#8a8d91" />
        )))}
      </g>);
    case "dome":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <path d="M -0.4 0.3 A 0.4 0.44 0 0 1 0.4 0.3 Z" fill="#f2f0e9" stroke="#d8d2c0" strokeWidth={0.04} />
        <path d="M 0 -0.14 V 0.3 M -0.26 -0.02 L -0.14 0.3 M 0.26 -0.02 L 0.14 0.3" stroke="#d8d2c0" strokeWidth={0.04} fill="none" />
      </g>);
    case "mesh":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.3} y={-0.42} width={0.6} height={0.84} rx={0.18} fill="#c8ccd4" stroke="#8a8d91" strokeWidth={0.04} />
        {[-0.26, -0.1, 0.06, 0.22].map((y) => (
          <line key={y} x1={-0.28} y1={y} x2={0.28} y2={y} stroke="#5a6270" strokeWidth={0.05} />
        ))}
        <rect x={-0.3} y={0.3} width={0.6} height={0.12} fill={["#d32f2f", "#2456c8", "#f5c518", "#1e7a46"][seed]} />
      </g>);
    case "fork":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        {[-0.22, 0.22].map((dx) => (
          <g key={dx}>
            <path d={`M ${dx - 0.11} -0.42 L ${dx + 0.11} -0.42 L ${dx + 0.05} 0.42 L ${dx} 0.52 L ${dx - 0.05} 0.42 Z`} fill="#17233b" stroke="#d4a017" strokeWidth={0.035} />
            {[-0.24, -0.04, 0.16].map((y) => (
              <line key={y} x1={dx - 0.07} y1={y} x2={dx + 0.07} y2={y} stroke="#d4a017" strokeWidth={0.045} />
            ))}
          </g>
        ))}
      </g>);
    case "antenna":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.42} y={-0.34} width={0.84} height={0.68} rx={0.09} fill="#c8ccd4" stroke="#8a8d91" strokeWidth={0.04} />
        <rect x={-0.42} y={-0.34} width={0.84} height={0.2} rx={0.09} fill="#ffffff" opacity={0.35} />
        <path d="M 0.18 0.42 l 0.34 -0.5 l -0.2 0 l 0.3 -0.42" fill="none" stroke="#d4a017" strokeWidth={0.06} strokeLinejoin="round" />
        <circle cx={-0.24} cy={0.14} r={0.06} fill={seed % 2 ? "#ff2d20" : "#22e06c"} />
      </g>);
    case "heart":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <circle r={0.38} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        <path d="M 0 0.24 C -0.34 -0.02 -0.26 -0.3 -0.1 -0.3 C -0.03 -0.3 0 -0.24 0 -0.18 C 0 -0.24 0.03 -0.3 0.1 -0.3 C 0.26 -0.3 0.34 -0.02 0 0.24 Z" fill="#ff5a76" />
        <circle cx={-0.24} cy={0.28} r={0.06} fill="#22e06c" />
        <circle cx={0.24} cy={0.28} r={0.06} fill="#ff2d20" />
      </g>);
    case "axes":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.3} y={-0.3} width={0.6} height={0.6} rx={0.06} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        <path d="M 0 0.18 V -0.2 M -0.06 -0.12 L 0 -0.22 L 0.06 -0.12" stroke="#ff5a76" strokeWidth={0.055} fill="none" />
        <path d="M -0.18 0.12 H 0.2 M 0.12 0.06 L 0.22 0.12 L 0.12 0.18" stroke="#5dff9d" strokeWidth={0.055} fill="none" />
        <circle cx={-0.18} cy={-0.18} r={0.05} fill="#ffd60a" />
      </g>);
    case "coil":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        {[0.4, 0.3, 0.2].map((r) => (
          <rect key={r} x={-r} y={-r * 0.72} width={r * 2} height={r * 1.44} rx={0.09} fill="none" stroke="#d4a017" strokeWidth={0.045} />
        ))}
        <rect x={-0.13} y={-0.11} width={0.26} height={0.22} rx={0.03} fill="#101418" />
      </g>);
    case "chip-pins":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.44} y={-0.26} width={0.88} height={0.52} rx={0.05} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        {Array.from({ length: 5 + seed }, (_, i) => {
          const x = -0.36 + (i / Math.max(1, 4 + seed)) * 0.72;
          return (<g key={i} stroke="#c8ccd4" strokeWidth={0.04}>
            <line x1={x} y1={-0.26} x2={x} y2={-0.4} /><line x1={x} y1={0.26} x2={x} y2={0.4} />
          </g>);
        })}
        <circle cx={-0.34} cy={-0.15} r={0.05} fill="#46536e" />
      </g>);
    case "terminals":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.42} y={-0.2} width={0.84} height={0.42} rx={0.05} fill="#14666b" stroke="#0b3d40" strokeWidth={0.04} />
        {[-0.28, 0, 0.28].map((x) => (
          <g key={x}>
            <circle cx={x} cy={0.01} r={0.1} fill="#c8ccd4" stroke="#6b7280" strokeWidth={0.03} />
            <line x1={x - 0.07} y1={0.01} x2={x + 0.07} y2={0.01} stroke="#39415a" strokeWidth={0.04} />
          </g>
        ))}
        <rect x={-0.3} y={-0.46} width={0.6} height={0.18} rx={0.03} fill="#101418" />
      </g>);
    case "blades":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-0.26} rx={0.13} ry={0.26} fill="#8a8d91" transform={`rotate(${a})`} />
        ))}
        <circle r={0.13} fill="#232833" />
      </g>);
    case "dial":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <circle r={0.36} fill="#101418" stroke="#c8ccd4" strokeWidth={0.05} />
        <line x1={0} y1={0} x2={0.24} y2={-0.2} stroke="#ffd60a" strokeWidth={0.07} strokeLinecap="round" />
        <circle r={0.07} fill="#c8ccd4" />
      </g>);
    case "screen":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.48} y={-0.32} width={0.96} height={0.64} rx={0.04} fill="#0b2a4a" stroke="#101418" strokeWidth={0.05} />
        <path d="M -0.36 -0.12 H 0.2 M -0.36 0.08 H 0.32" stroke="#7ee2ff" strokeWidth={0.07} strokeLinecap="round" />
      </g>);
    case "keys":
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
          <rect key={`${r}-${c}`} x={-0.36 + c * 0.26} y={-0.36 + r * 0.26} width={0.2} height={0.2} rx={0.04}
            fill={c === 2 ? "#7a1e2b" : "#f2f0e9"} />
        )))}
      </g>);
    default:
      return (<g transform={`translate(${cx} ${cy}) scale(${s})`}>
        <rect x={-0.36} y={-0.28} width={0.72} height={0.56} rx={0.05} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        <circle cx={[-0.18, 0.18, -0.18, 0.18][seed]} cy={[-0.12, -0.12, 0.12, 0.12][seed]} r={0.09}
          fill={["#ffd60a", "#5dff9d", "#7ee2ff", "#ff9db1"][seed]} />
        <rect x={0.22} y={-0.4} width={0.2} height={0.13} rx={0.03} fill="#c8ccd4" />
      </g>);
  }
}

// ---------------------------------------------------------- signature art
/** Signature organ drawing in bench units, centred on origin, sensing edge
 *  up / pin edge down. The silhouette IS the part: twin eyes, dome, fork,
 *  teardrop, serpentine disc… readable in greyscale at 32px with no text.
 *  Same registry drives palette tile, 2D bench, 3D bench and 360°. */
export function SignatureArt({ type, variant }: { type: CompType; variant?: string }) {
  const gradId = useFaceId("sig");
  const sig = signatureOf(type);
  const meta = COMP_META[type];
  if (!sig) return null;
  const w = meta.w;
  const d = meta.d;
  const hw = w / 2;
  const hd = d / 2;
  const boardFill = sig.boardColor ?? bodyColor(type, variant);
  const ink = "#0b1e42";
  const silver = "#c8ccd4";
  const dark = "#1c2027";
  const gold = "#d4a017";
  const v = sig.variant;

  const headerDots = (n = 4) => (
    <g fill={gold} stroke="#8a6d1a" strokeWidth={0.018}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={-hw * 0.55 + (i / Math.max(1, n - 1)) * hw * 1.1} cy={hd - 0.11} r={0.055} />
      ))}
    </g>
  );
  const base = (() => {
    switch (sig.board) {
      case "none": return null;
      case "round":
        return (<g>
          <ellipse cx={0} cy={0.05} rx={hw} ry={hd} fill={shade(boardFill, -0.45)} pointerEvents="none" />
          <ellipse cx={0} cy={0} rx={hw} ry={hd} fill={`url(#${gradId})`} stroke={ink} strokeWidth={0.04} />
          {headerDots(3)}
        </g>);
      case "fork":
        return (<g>
          <rect x={-hw} y={hd * 0.3 + 0.05} width={w} height={hd * 0.7} rx={0.08} fill={shade(boardFill, -0.45)} pointerEvents="none" />
          <rect x={-hw} y={hd * 0.3} width={w} height={hd * 0.7} rx={0.08} fill={`url(#${gradId})`} stroke={ink} strokeWidth={0.04} />
          {headerDots(4)}
        </g>);
      case "bar":
        return (<g>
          <rect x={-hw} y={-hd * 0.55 + 0.05} width={w} height={hd * 1.1} rx={0.07} fill={shade(boardFill, -0.45)} pointerEvents="none" />
          <rect x={-hw} y={-hd * 0.55} width={w} height={hd * 1.1} rx={0.07} fill={`url(#${gradId})`} stroke={ink} strokeWidth={0.04} />
          {headerDots(3)}
        </g>);
      default:
        return (<g>
          <rect x={-hw} y={-hd + 0.06} width={w} height={d} rx={sig.board === "strip" ? 0.16 : 0.1}
            fill={shade(boardFill, -0.45)} pointerEvents="none" />
          <rect x={-hw} y={-hd} width={w} height={d} rx={sig.board === "strip" ? 0.16 : 0.1}
            fill={`url(#${gradId})`} stroke={ink} strokeWidth={0.04} />
          <path d={`M ${-hw + 0.1} ${-hd + 0.03} H ${hw - 0.1}`} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={0.03} pointerEvents="none" />
          <rect x={-hw} y={-hd} width={w} height={d * 0.36} rx={0.1} fill="#ffffff" opacity={0.13} pointerEvents="none" />
          <MountHole cx={-hw + 0.12} cy={-hd + 0.12} r={0.05} />
          <MountHole cx={hw - 0.12} cy={-hd + 0.12} r={0.05} />
          {headerDots(sig.board === "wide" ? 5 : 4)}
        </g>);
    }
  })();

  const eye = (cx: number, cy: number, r: number) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r} fill={silver} stroke="#6b7280" strokeWidth={0.035} />
      <circle cx={cx} cy={cy} r={r * 0.82} fill="none" stroke="#6b7280" strokeWidth={0.028} />
      <circle cx={cx} cy={cy} r={r * 0.68} fill="none" stroke="#8a8d91" strokeWidth={0.03} />
      <circle cx={cx} cy={cy} r={r * 0.54} fill="none" stroke="#6b7280" strokeWidth={0.025} />
      <circle cx={cx} cy={cy} r={r * 0.42} fill="#46536e" />
      <path d={`M ${cx - r * 0.6} ${cy - r * 0.55} L ${cx + r * 0.6} ${cy + r * 0.55} M ${cx + r * 0.6} ${cy - r * 0.55} L ${cx - r * 0.6} ${cy + r * 0.55}`}
        stroke="#5a6270" strokeWidth={0.02} opacity={0.6} pointerEvents="none" />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.32} r={r * 0.16} fill="#ffffff" opacity={0.75} />
    </g>
  );
  const pot = (cx: number, cy: number, r = 0.11) => (
    <g key={`pot-${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r} fill="#2456c8" stroke={ink} strokeWidth={0.025} />
      <line x1={cx} y1={cy} x2={cx + r * 0.7} y2={cy - r * 0.7} stroke="#f5f7ff" strokeWidth={0.035} strokeLinecap="round" />
    </g>
  );
  const chip = (cx: number, cy: number, cw: number, cd: number) => (
    <g>
      <rect x={cx - cw / 2} y={cy - cd / 2} width={cw} height={cd} rx={0.04} fill={dark} stroke="#46536e" strokeWidth={0.03} />
      <rect x={cx - cw / 2 + 0.04} y={cy - cd / 2 + 0.04} width={cw - 0.08} height={cd - 0.08} rx={0.03}
        fill="none" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={0.025} pointerEvents="none" />
      <circle cx={cx - cw / 2 + 0.1} cy={cy - cd / 2 + 0.1} r={0.04} fill="#8a8d91" />
    </g>
  );

  let organ: React.ReactNode = null;
  switch (sig.family) {
    case "twin-eyes": {
      const big = v === "big-eyes";
      const r = big ? Math.min(hw * 0.42, hd * 0.62) : Math.min(hw * 0.36, hd * 0.55);
      organ = (<g>
        {eye(-hw * 0.48, -hd * 0.22, r)}
        {eye(hw * 0.48, -hd * 0.22, r)}
        {big
          ? <rect x={-0.14} y={hd * 0.28} width={0.28} height={0.16} rx={0.03} fill={silver} stroke="#8a8d91" strokeWidth={0.025} />
          : <circle cx={0} cy={hd * 0.34} r={0.09} fill={dark} stroke={silver} strokeWidth={0.025} />}
      </g>);
      break;
    }
    case "single-eye-probe":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.3} r={Math.min(hw * 0.72, hd * 0.62)} fill="#232833" stroke="#101418" strokeWidth={0.045} />
        <circle cx={0} cy={-hd * 0.3} r={Math.min(hw * 0.5, hd * 0.44)} fill="#39415a" />
        <circle cx={-hw * 0.2} cy={-hd * 0.52} r={0.07} fill="#ffffff" opacity={0.5} />
        <path d={`M 0 ${hd * 0.28} q 0.3 ${hd * 0.4} 0.55 ${hd * 0.72}`} fill="none" stroke="#232833" strokeWidth={0.11} strokeLinecap="round" />
      </g>);
      break;
    case "tof-frame":
      organ = (<g>
        <rect x={-hw * 0.55} y={-hd * 0.78} width={hw * 1.1} height={hd * 1.15} rx={0.07} fill={dark} stroke={silver} strokeWidth={0.04} />
        <rect x={-hw * 0.32} y={-hd * 0.66} width={hw * 0.64} height={hd * 0.4} rx={0.05} fill="#101418" stroke="#46536e" strokeWidth={0.03} />
        <rect x={-hw * 0.32} y={-hd * 0.12} width={hw * 0.64} height={hd * 0.4} rx={0.05} fill="#1d4e89" stroke="#7ee2ff" strokeWidth={0.03} />
      </g>);
      break;
    case "lidar-turret":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.14} r={Math.min(hw * 0.78, hd * 0.72)} fill="#232833" stroke="#101418" strokeWidth={0.045} />
        <circle cx={0} cy={-hd * 0.14} r={Math.min(hw * 0.52, hd * 0.48)} fill="#39415a" />
        <rect x={-hw * 0.5} y={-hd * 0.3} width={hw} height={hd * 0.3} rx={0.06} fill="#7ee2ff" opacity={0.9} />
        <circle cx={0} cy={-hd * 0.14} r={0.09} fill={dark} />
      </g>);
      break;
    case "ir-corner-dots":
      organ = (<g>
        <circle cx={-hw * 0.72} cy={-hd * 0.62} r={0.14} fill="#3a6ad9" stroke="#dbeafe" strokeWidth={0.035} />
        <circle cx={hw * 0.72} cy={-hd * 0.62} r={0.14} fill="#101418" stroke="#46536e" strokeWidth={0.035} />
        <path d={`M ${-hw * 0.72} ${-hd * 0.62} L 0 ${hd * 0.1} L ${hw * 0.72} ${-hd * 0.62}`}
          fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.03} strokeDasharray="0.08 0.06" />
        {pot(-hw * 0.36, hd * 0.34)}{pot(hw * 0.36, hd * 0.34)}
      </g>);
      break;
    case "line-track":
      organ = (<g>
        <path d={`M ${-hw * 0.62} ${-hd} A ${hw * 0.34} ${hd * 0.55} 0 0 1 ${-hw * 0.62 + hw * 0.68} ${-hd} Z`} fill="#3a6ad9" stroke="#dbeafe" strokeWidth={0.03} />
        <path d={`M ${hw * 0.62 - hw * 0.68} ${-hd} A ${hw * 0.34} ${hd * 0.55} 0 0 1 ${hw * 0.62} ${-hd} Z`} fill="#101418" stroke="#46536e" strokeWidth={0.03} />
        <line x1={-hw * 0.8} y1={hd * 0.18} x2={hw * 0.8} y2={hd * 0.18} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.045} />
        {pot(0, hd * 0.48, 0.1)}
      </g>);
      break;
    case "break-beam-fork":
      organ = (<g>
        <rect x={-hw * 0.92} y={-hd} width={hw * 0.42} height={hd * 1.5} rx={0.07} fill={boardFill} stroke={ink} strokeWidth={0.04} />
        <rect x={hw * 0.5} y={-hd} width={hw * 0.42} height={hd * 1.5} rx={0.07} fill={boardFill} stroke={ink} strokeWidth={0.04} />
        <circle cx={-hw * 0.5} cy={-hd * 0.72} r={0.12} fill="#ff5a76" stroke="#7a1e2b" strokeWidth={0.03} />
        <circle cx={hw * 0.5} cy={-hd * 0.72} r={0.12} fill="#101418" stroke="#46536e" strokeWidth={0.03} />
        <line x1={-hw * 0.38} y1={-hd * 0.72} x2={hw * 0.38} y2={-hd * 0.72} stroke="#ff5a76" strokeWidth={0.04} strokeDasharray="0.09 0.06" />
      </g>);
      break;
    case "photodiode-dome":
      organ = (<g>
        <path d={`M ${-hw * 0.55} ${hd * 0.05} L ${-hw * 0.55} ${-hd * 0.35} A ${hw * 0.55} ${hd * 0.62} 0 0 1 ${hw * 0.55} ${-hd * 0.35} L ${hw * 0.55} ${hd * 0.05} Z`}
          fill="#bcd8f5" stroke="#5a7a9e" strokeWidth={0.04} />
        <circle cx={0} cy={-hd * 0.3} r={0.1} fill="#1d4e89" />
        <line x1={-hw * 0.28} y1={hd * 0.05} x2={-hw * 0.28} y2={hd * 0.95} stroke={silver} strokeWidth={0.055} />
        <line x1={hw * 0.28} y1={hd * 0.05} x2={hw * 0.28} y2={hd * 0.8} stroke={silver} strokeWidth={0.055} />
      </g>);
      break;
    case "ir-dome":
      organ = (<g>
        <path d={`M ${-hw * 0.72} ${hd * 0.3} L ${-hw * 0.72} ${-hd * 0.2} A ${hw * 0.72} ${hd * 0.85} 0 0 1 ${hw * 0.72} ${-hd * 0.2} L ${hw * 0.72} ${hd * 0.3} Z`}
          fill="#2b1a2e" stroke="#101418" strokeWidth={0.045} />
        <ellipse cx={-hw * 0.25} cy={-hd * 0.42} rx={hw * 0.2} ry={hd * 0.26} fill="#ffffff" opacity={0.28} />
        {[-0.45, 0, 0.45].map((f) => (
          <line key={f} x1={hw * f} y1={hd * 0.3} x2={hw * f} y2={hd * 0.95} stroke={silver} strokeWidth={0.055} />
        ))}
      </g>);
      break;
    case "pir-dome": {
      const big = v === "faceted-big";
      const r = Math.min(hw * (big ? 0.8 : 0.66), hd * 0.78);
      organ = (<g>
        <path d={`M ${-r} ${hd * 0.32} A ${r} ${r * 1.12} 0 0 1 ${r} ${hd * 0.32} Z`}
          fill="#f5f7ff" stroke="#c9cede" strokeWidth={0.04} />
        <path d={`M 0 ${hd * 0.32 - r * 1.12} V ${hd * 0.32} M ${-r * 0.62} ${hd * 0.32 - r * 0.86} L ${-r * 0.34} ${hd * 0.32} M ${r * 0.62} ${hd * 0.32 - r * 0.86} L ${r * 0.34} ${hd * 0.32} M ${-r * 0.9} ${hd * 0.32 - r * 0.42} H ${r * 0.9}`}
          fill="none" stroke="#c9cede" strokeWidth={0.035} />
        {big && <>{pot(-hw * 0.62, hd * 0.62, 0.1)}{pot(hw * 0.62, hd * 0.62, 0.1)}</>}
      </g>);
      break;
    }
    case "microwave-patch":
      organ = (<g>
        <rect x={-hw * 0.82} y={-hd * 0.82} width={hw * 1.34} height={hd * 1.3} rx={0.05} fill="#b87333" stroke="#7a4a1e" strokeWidth={0.04} />
        <path d={`M ${-hw * 0.82} ${-hd * 0.82} l ${hw * 0.4} 0 l 0 ${hd * 0.42} l ${-hw * 0.26} 0`}
          fill="none" stroke="#f2d5ae" strokeWidth={0.045} />
        {chip(hw * 0.58, hd * 0.52, hw * 0.5, hd * 0.42)}
      </g>);
      break;
    case "hall-tab":
      organ = (<g>
        <path d={`M ${-hw * 0.58} ${hd * 0.25} L ${-hw * 0.58} ${-hd * 0.55} A ${hw * 0.58} ${hd * 0.5} 0 0 1 ${hw * 0.58} ${-hd * 0.55} L ${hw * 0.58} ${hd * 0.25} Z`}
          fill={dark} stroke="#46536e" strokeWidth={0.04} />
        <circle cx={hw * 0.28} cy={-hd * 0.42} r={0.07} fill="#ffd60a" />
        {[-0.4, 0, 0.4].map((f) => (
          <line key={f} x1={hw * f} y1={hd * 0.25} x2={hw * f} y2={hd * 0.95} stroke={silver} strokeWidth={0.055} />
        ))}
      </g>);
      break;
    case "tilt-tube":
      organ = (<g>
        <rect x={-hw * 0.85} y={-hd * 0.42} width={hw * 1.7} height={hd * 0.84} rx={hd * 0.42}
          fill={silver} stroke="#6b7280" strokeWidth={0.04} />
        <circle cx={hw * 0.48} cy={hd * 0.08} r={hd * 0.26} fill="#46536e" />
        <line x1={-hw * 0.85} y1={0} x2={-hw * 1.05} y2={0} stroke={silver} strokeWidth={0.055} />
        <line x1={hw * 0.85} y1={0} x2={hw * 1.05} y2={0} stroke={silver} strokeWidth={0.055} />
      </g>);
      break;
    case "reed-glass":
      organ = (<g>
        <rect x={-hw * 0.78} y={-hd * 0.4} width={hw * 1.56} height={hd * 0.8} rx={hd * 0.4}
          fill="#dbeafe" fillOpacity={0.75} stroke="#8a8d91" strokeWidth={0.04} />
        <path d={`M ${-hw * 0.78} 0 H ${-hw * 0.05} M ${hw * 0.78} ${-hd * 0.12} L ${hw * 0.05} ${hd * 0.1}`}
          stroke="#46536e" strokeWidth={0.06} />
        <line x1={-hw * 0.78} y1={0} x2={-hw * 1.05} y2={0} stroke={silver} strokeWidth={0.055} />
        <line x1={hw * 0.78} y1={-hd * 0.12} x2={hw * 1.05} y2={-hd * 0.12} stroke={silver} strokeWidth={0.055} />
      </g>);
      break;
    case "vibration-spring":
      organ = (<g>
        <rect x={-hw * 0.62} y={-hd * 0.85} width={hw * 0.62} height={hd * 1.5} rx={0.09}
          fill={silver} stroke="#6b7280" strokeWidth={0.04} />
        <path d={Array.from({ length: 6 }, (_, i) =>
          `${i === 0 ? "M" : "L"} ${-hw * 0.31 + (i % 2 ? hw * 0.2 : -hw * 0.2)} ${-hd * 0.72 + i * hd * 0.24}`).join(" ")}
          fill="none" stroke="#b87333" strokeWidth={0.055} strokeLinejoin="round" />
        {pot(hw * 0.5, hd * 0.3)}
      </g>);
      break;
    case "knock-disc":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.22} r={Math.min(hw * 0.8, hd * 0.68)} fill="#c9a227" stroke="#8a6d1a" strokeWidth={0.04} />
        <circle cx={0} cy={-hd * 0.22} r={Math.min(hw * 0.48, hd * 0.42)} fill="#e8cf9e" stroke="#b89b5e" strokeWidth={0.03} />
        <path d={`M ${hw * 0.3} ${hd * 0.3} q ${hw * 0.4} ${hd * 0.3} ${hw * 0.62} ${hd * 0.66} M ${-hw * 0.3} ${hd * 0.3} q ${-hw * 0.35} ${hd * 0.34} ${-hw * 0.5} ${hd * 0.66}`}
          fill="none" stroke="#5db9ff" strokeWidth={0.055} strokeLinecap="round" />
      </g>);
      break;
    case "ldr-serpentine": {
      const r = Math.min(hw * 0.72, hd * 0.6);
      organ = (<g>
        <circle cx={0} cy={-hd * 0.34} r={r} fill="#d9b380" stroke="#8a5a12" strokeWidth={0.045} />
        <path d={`M ${-r * 0.66} ${-hd * 0.34 - r * 0.55} q ${r * 0.66} ${-r * 0.5} ${r * 1.32} 0 q ${-r * 0.66} ${r * 0.55} ${-r * 1.32} ${r * 0.55} q ${r * 0.66} ${r * 0.5} ${r * 1.32} ${r * 0.55}`}
          fill="none" stroke="#8a5a12" strokeWidth={0.07} strokeLinecap="round" />
        <line x1={-hw * 0.3} y1={-hd * 0.34 + r * 0.8} x2={-hw * 0.3} y2={hd * 0.95} stroke={silver} strokeWidth={0.055} />
        <line x1={hw * 0.3} y1={-hd * 0.34 + r * 0.8} x2={hw * 0.3} y2={hd * 0.95} stroke={silver} strokeWidth={0.055} />
      </g>);
      break;
    }
    case "uv-disc":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.26} r={Math.min(hw * 0.66, hd * 0.58)} fill="#e8e4f5" stroke="#b8aede" strokeWidth={0.045} />
        <circle cx={0} cy={-hd * 0.26} r={Math.min(hw * 0.4, hd * 0.36)} fill="#d5cdf0" />
      </g>);
      break;
    case "colour-window": {
      const four = v === "window-4-leds";
      organ = (<g>
        <rect x={-hw * 0.42} y={-hd * 0.68} width={hw * 0.84} height={hd * 1.05} rx={0.06}
          fill={dark} stroke={silver} strokeWidth={0.04} />
        <rect x={-hw * 0.26} y={-hd * 0.5} width={hw * 0.52} height={hd * 0.68} rx={0.04} fill="#39415a" />
        <path d={`M ${-hw * 0.26} ${-hd * 0.16} h ${hw * 0.52} M 0 ${-hd * 0.5} v ${hd * 0.68}`} stroke="#8a8d91" strokeWidth={0.03} />
        {four
          ? ([[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.42], [0.78, 0.42]] as const).map(([fx, fy]) => (
            <circle key={`${fx}-${fy}`} cx={hw * fx} cy={hd * fy} r={0.1} fill="#f5f7ff" stroke="#c9cede" strokeWidth={0.03} />))
          : (<g>
            <circle cx={-hw * 0.34} cy={hd * 0.52} r={0.09} fill="#f5f7ff" stroke="#c9cede" strokeWidth={0.03} />
            <circle cx={hw * 0.34} cy={hd * 0.52} r={0.09} fill="#ff5a76" stroke="#7a1e2b" strokeWidth={0.03} />
          </g>)}
      </g>);
      break;
    }
    case "spectral-slit":
      organ = (<g>
        <rect x={-hw * 0.55} y={-hd * 0.72} width={hw * 1.1} height={hd * 0.62} rx={0.06} fill={dark} stroke={silver} strokeWidth={0.04} />
        <rect x={-hw * 0.4} y={-hd * 0.5} width={hw * 0.8} height={hd * 0.16} fill="#f5f7ff" />
        {["#7b3fa0", "#2456c8", "#22e06c", "#f5c518", "#ef7d1a", "#d32f2f"].map((c, i) => (
          <rect key={c} x={-hw * 0.6 + i * hw * 0.2} y={hd * 0.08} width={hw * 0.16} height={hd * 0.34} fill={c} />
        ))}
      </g>);
      break;
    case "gesture-window":
      organ = (<g>
        <rect x={-hw * 0.62} y={-hd * 0.72} width={hw * 1.05} height={hd * 1.15} rx={0.06} fill={dark} stroke={silver} strokeWidth={0.04} />
        <circle cx={-hw * 0.1} cy={-hd * 0.14} r={0.13} fill="#39415a" stroke="#8a8d91" strokeWidth={0.03} />
        <circle cx={hw * 0.72} cy={-hd * 0.66} r={0.09} fill="#ff5a76" />
        <circle cx={hw * 0.72} cy={hd * 0.18} r={0.09} fill="#7ee2ff" />
        <circle cx={-hw * 0.72} cy={hd * 0.52} r={0.09} fill="#ffd60a" />
      </g>);
      break;
    case "lux-twin":
      organ = (<g>
        <rect x={-hw * 0.72} y={-hd * 0.72} width={hw * 0.62} height={hd * 1.1} rx={0.05} fill="#101418" stroke={silver} strokeWidth={0.035} />
        <rect x={hw * 0.1} y={-hd * 0.72} width={hw * 0.62} height={hd * 1.1} rx={0.05} fill="#1d4e89" stroke="#7ee2ff" strokeWidth={0.035} />
      </g>);
      break;
    case "lux-single":
      organ = (<g>
        <rect x={-hw * 0.62} y={-hd * 0.72} width={hw * 0.95} height={hd * 1.05} rx={0.06} fill="#e8ecf4" stroke="#9aa3b2" strokeWidth={0.04} />
        <circle cx={hw * 0.62} cy={hd * 0.42} r={0.09} fill="#ffd60a" stroke="#8a6d1a" strokeWidth={0.025} />
      </g>);
      break;
    case "flame-teardrop":
      organ = (<g>
        <path d={`M 0 ${-hd * 0.92} C ${hw * 0.52} ${-hd * 0.3} ${hw * 0.58} ${hd * 0.05} ${hw * 0.4} ${hd * 0.3}
          A ${hw * 0.42} ${hd * 0.4} 0 1 1 ${-hw * 0.4} ${hd * 0.3}
          C ${-hw * 0.58} ${hd * 0.05} ${-hw * 0.52} ${-hd * 0.3} 0 ${-hd * 0.92} Z`}
          fill="#2b1a2e" stroke="#ef7d1a" strokeWidth={0.045} />
        <circle cx={0} cy={hd * 0.12} r={0.11} fill="#ef7d1a" />
        {pot(-hw * 0.66, hd * 0.52, 0.1)}
        <circle cx={hw * 0.66} cy={hd * 0.52} r={0.08} fill="#ff2d20" />
      </g>);
      break;
    case "dht-vents": {
      const white = v.startsWith("white");
      const slots = white ? 6 : 4;
      organ = (<g>
        <rect x={-hw * 0.68} y={-hd * 0.95} width={hw * 1.36} height={hd * 1.55} rx={0.1}
          fill={white ? "#f2f0e9" : "#5db9ff"} stroke={white ? "#c9cede" : "#1d4e89"} strokeWidth={0.045} />
        {Array.from({ length: slots }, (_, i) => (
          <line key={i} x1={-hw * 0.46} y1={-hd * 0.72 + i * (hd * 1.05 / Math.max(1, slots - 1))}
            x2={hw * 0.46} y2={-hd * 0.72 + i * (hd * 1.05 / Math.max(1, slots - 1))}
            stroke={white ? "#39415a" : "#102a5c"} strokeWidth={0.075} strokeLinecap="round" />
        ))}
        {[-0.42, 0, 0.42].map((f) => (
          <line key={f} x1={hw * f} y1={hd * 0.6} x2={hw * f} y2={hd * 0.98} stroke={silver} strokeWidth={0.055} />
        ))}
      </g>);
      break;
    }
    case "humidity-window":
      organ = (<g>
        <rect x={-hw * 0.48} y={-hd * 0.72} width={hw * 0.96} height={hd * 1.1} rx={0.06} fill="#f2f0e9" stroke="#c9cede" strokeWidth={0.04} />
        {[-0.24, 0, 0.24].map((fx) => [-0.42, -0.14, 0.14].map((fy) => (
          <circle key={`${fx}-${fy}`} cx={hw * fx} cy={hd * fy} r={0.045} fill="#9aa3b2" />
        )))}
      </g>);
      break;
    case "baro-lid": {
      const two = v.includes("2-holes");
      organ = (<g>
        <rect x={two ? -hw * 0.85 : -hw * 0.5} y={-hd * 0.72} width={two ? hw * 1.1 : hw * 0.95}
          height={hd * 1.05} rx={0.07} fill={silver} stroke="#6b7280" strokeWidth={0.04} />
        <circle cx={two ? -hw * 0.58 : 0} cy={-hd * 0.2} r={0.065} fill={dark} />
        {two && <circle cx={-hw * 0.05} cy={-hd * 0.2} r={0.065} fill={dark} />}
        {two && chip(hw * 0.62, hd * 0.28, hw * 0.5, hd * 0.5)}
      </g>);
      break;
    }
    case "mlx-can":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.28} r={Math.min(hw * 0.62, hd * 0.58)} fill={silver} stroke="#6b7280" strokeWidth={0.045} />
        <circle cx={0} cy={-hd * 0.28} r={Math.min(hw * 0.36, hd * 0.34)} fill="#101418" stroke="#46536e" strokeWidth={0.03} />
        <circle cx={-hw * 0.16} cy={-hd * 0.44} r={0.06} fill="#ffffff" opacity={0.7} />
      </g>);
      break;
    case "probe-capsule":
      organ = (<g>
        <rect x={-hw * 0.95} y={-hd * 0.55} width={hw * 1.15} height={hd * 0.62} rx={hd * 0.31}
          fill={silver} stroke="#6b7280" strokeWidth={0.04} />
        <path d={`M ${hw * 0.2} ${-hd * 0.24} q ${hw * 0.55} ${hd * 0.1} ${hw * 0.62} ${hd * 0.72} q ${hw * 0.05} ${hd * 0.4} ${-hw * 0.2} ${hd * 0.5}`}
          fill="none" stroke="#232833" strokeWidth={0.1} strokeLinecap="round" />
      </g>);
      break;
    case "thermocouple-probe":
      organ = (<g>
        <line x1={-hw * 0.3} y1={hd * 0.35} x2={-hw * 0.3} y2={-hd * 0.72} stroke={silver} strokeWidth={0.09} strokeLinecap="round" />
        <circle cx={-hw * 0.3} cy={-hd * 0.82} r={0.13} fill="none" stroke={gold} strokeWidth={0.06} />
        {chip(hw * 0.45, hd * 0.3, hw * 0.66, hd * 0.55)}
      </g>);
      break;
    case "mq-can": {
      const tall = v === "tall-can";
      const wide = v === "wide-can";
      const offset = v === "short-offset-can";
      const cx = offset ? -hw * 0.42 : wide ? -hw * 0.24 : 0;
      const r = Math.min(hw * (wide ? 0.58 : 0.55), hd * (tall ? 0.72 : 0.62));
      organ = (<g>
        <circle cx={cx} cy={-hd * 0.26} r={r} fill={silver} stroke="#6b7280" strokeWidth={0.045} />
        <circle cx={cx} cy={-hd * 0.26} r={r * 0.74} fill="none" stroke="#8a8d91" strokeWidth={0.035} strokeDasharray="0.07 0.05" />
        <circle cx={cx} cy={-hd * 0.26} r={r * 0.46} fill="none" stroke="#8a8d91" strokeWidth={0.035} strokeDasharray="0.07 0.05" />
        <circle cx={cx} cy={-hd * 0.26} r={r * 0.18} fill="#5a6270" />
        {v === "ring-chimney-can" && <circle cx={cx} cy={-hd * 0.26} r={r * 0.6} fill="none" stroke="#39415a" strokeWidth={0.09} />}
        {(wide || offset) && pot(hw * 0.62, hd * 0.36, 0.11)}
      </g>);
      break;
    }
    case "co2-grille":
      organ = (<g>
        <rect x={-hw * 0.88} y={-hd * 0.78} width={hw * 1.76} height={hd * 1.3} rx={0.09} fill="#39415a" stroke="#232833" strokeWidth={0.045} />
        <circle cx={-hw * 0.34} cy={-hd * 0.14} r={Math.min(hw * 0.4, hd * 0.5)} fill="none" stroke={silver} strokeWidth={0.07} />
        <circle cx={-hw * 0.34} cy={-hd * 0.14} r={Math.min(hw * 0.24, hd * 0.3)} fill="none" stroke="#8a8d91" strokeWidth={0.055} />
        <circle cx={hw * 0.52} cy={-hd * 0.14} r={Math.min(hw * 0.24, hd * 0.32)} fill="none" stroke="#8a8d91" strokeWidth={0.06} />
      </g>);
      break;
    case "air-slot":
      organ = (<g>
        <rect x={-hw * 0.46} y={-hd * 0.72} width={hw * 0.92} height={hd * 1.05} rx={0.06} fill={silver} stroke="#6b7280" strokeWidth={0.04} />
        <rect x={-hw * 0.32} y={-hd * 0.34} width={hw * 0.64} height={hd * 0.2} rx={0.05} fill={dark} />
      </g>);
      break;
    case "dust-fan":
    case "pm-vent": {
      const pm = sig.family === "pm-vent";
      organ = (<g>
        <rect x={-hw * 0.88} y={-hd * 0.8} width={hw * 1.76} height={hd * 1.35} rx={0.09}
          fill={pm ? "#2b3448" : "#39415a"} stroke="#232833" strokeWidth={0.045} />
        <circle cx={pm ? hw * 0.42 : -hw * 0.36} cy={-hd * 0.14} r={Math.min(hw * 0.42, hd * 0.52)}
          fill="#101418" stroke="#8a8d91" strokeWidth={0.04} />
        {[0, 60, 120].map((a) => (
          <rect key={a} x={(pm ? hw * 0.42 : -hw * 0.36) - 0.045} y={-hd * 0.14 - Math.min(hw * 0.36, hd * 0.46)}
            width={0.09} height={Math.min(hw * 0.72, hd * 0.92)} rx={0.045} fill="#46536e"
            transform={`rotate(${a} ${pm ? hw * 0.42 : -hw * 0.36} ${-hd * 0.14})`} />
        ))}
        {pm
          ? [-0.62, -0.42, -0.22].map((fx) => (
            <line key={fx} x1={hw * fx} y1={-hd * 0.55} x2={hw * fx} y2={hd * 0.28} stroke="#8a8d91" strokeWidth={0.06} strokeLinecap="round" />))
          : <rect x={hw * 0.28} y={-hd * 0.5} width={hw * 0.44} height={hd * 0.72} rx={0.05} fill="#232833" stroke="#46536e" strokeWidth={0.03} />}
      </g>);
      break;
    }
    case "sound-well": {
      const potLed = v === "well-pot-leds";
      const cx = potLed ? -hw * 0.52 : -hw * 0.3;
      organ = (<g>
        <circle cx={cx} cy={-hd * 0.34} r={Math.min(hw * 0.44, hd * 0.52)} fill={silver} stroke="#6b7280" strokeWidth={0.04} />
        <circle cx={cx} cy={-hd * 0.34} r={Math.min(hw * 0.3, hd * 0.36)} fill="none" stroke="#5a6270" strokeWidth={0.05} />
        <circle cx={cx} cy={-hd * 0.34} r={0.07} fill={dark} />
        {potLed
          ? (<g>{pot(hw * 0.18, -hd * 0.2, 0.15)}
            <circle cx={hw * 0.72} cy={-hd * 0.42} r={0.08} fill="#22e06c" />
            <circle cx={hw * 0.72} cy={hd * 0.18} r={0.08} fill="#ff2d20" /></g>)
          : chip(hw * 0.5, hd * 0.34, hw * 0.62, hd * 0.44)}
      </g>);
      break;
    }
    case "soil-fork":
      organ = (<g>
        {[-0.42, 0.42].map((f) => (
          <g key={f}>
            <path d={`M ${hw * f - hw * 0.17} ${hd * 0.34} L ${hw * f - hw * 0.17} ${-hd * 0.72}
              L ${hw * f} ${-hd} L ${hw * f + hw * 0.17} ${-hd * 0.72} L ${hw * f + hw * 0.17} ${hd * 0.34} Z`}
              fill="#17233b" stroke={gold} strokeWidth={0.035} />
            {[-0.5, -0.18, 0.14].map((fy) => (
              <line key={fy} x1={hw * f - hw * 0.12} y1={hd * fy} x2={hw * f + hw * 0.12} y2={hd * fy}
                stroke={gold} strokeWidth={0.05} />
            ))}
          </g>
        ))}
      </g>);
      break;
    case "soil-paddle":
      organ = (<g>
        <path d={`M ${-hw * 0.55} ${hd * 0.55} L ${-hw * 0.55} ${-hd * 0.45}
          A ${hw * 0.55} ${hd * 0.55} 0 0 1 ${hw * 0.55} ${-hd * 0.45} L ${hw * 0.55} ${hd * 0.55} Z`}
          fill="#232833" stroke={gold} strokeWidth={0.04} />
        <path d={`M ${-hw * 0.3} ${hd * 0.4} V ${-hd * 0.55} M ${hw * 0.3} ${hd * 0.4} V ${-hd * 0.55}`}
          stroke={gold} strokeWidth={0.05} fill="none" />
      </g>);
      break;
    case "water-strip":
      organ = (<g>
        {[-0.62, -0.34, -0.06, 0.22].map((fy, i) => (
          <rect key={fy} x={-hw * (0.78 - i * 0.07)} y={hd * fy} width={hw * (1.56 - i * 0.14)}
            height={hd * 0.16} rx={0.04} fill={i % 2 ? "#5db9ff" : gold} opacity={0.95} />
        ))}
      </g>);
      break;
    case "rain-comb":
      organ = (<g>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={-hw * 0.85 + i * hw * 0.3} y={i % 2 ? -hd * 0.55 : -hd * 0.85}
            width={hw * 0.15} height={hd * (i % 2 ? 0.95 : 1.25)} rx={0.04}
            fill={i % 2 ? gold : "#e8cf9e"} stroke="#8a6d1a" strokeWidth={0.02} />
        ))}
        <line x1={-hw * 0.85} y1={hd * 0.42} x2={hw * 0.85} y2={hd * 0.42} stroke={gold} strokeWidth={0.06} />
      </g>);
      break;
    case "imu-chip":
    case "compass-chip":
    case "accel-chip": {
      const wide = v === "chip-crystal-wide";
      const cx = wide ? -hw * 0.36 : sig.family === "accel-chip" ? hw * 0.24 : 0;
      organ = (<g>
        {chip(cx, -hd * 0.18, hw * 0.85, hd * 0.95)}
        <path d={`M ${cx} ${hd * 0.12} V ${-hd * 0.5} M ${cx - 0.07} ${-hd * 0.4} L ${cx} ${-hd * 0.54} L ${cx + 0.07} ${-hd * 0.4}`}
          stroke="#ff5a76" strokeWidth={0.05} fill="none" />
        <path d={`M ${cx - hw * 0.3} ${hd * 0.02} H ${cx + hw * 0.3}`} stroke="#5dff9d" strokeWidth={0.05} />
        {wide && <ellipse cx={hw * 0.58} cy={-hd * 0.18} rx={hw * 0.2} ry={hd * 0.3} fill={silver} stroke="#6b7280" strokeWidth={0.03} />}
        {sig.family === "compass-chip" && (
          <path d={`M 0 ${-hd * 0.98} L ${hw * 0.18} ${-hd * 0.68} L ${-hw * 0.18} ${-hd * 0.68} Z`} fill="#ff5a76" />
        )}
        {sig.family === "accel-chip" && [-0.55, -0.3, -0.05].map((fy) => (
          <line key={fy} x1={-hw * 0.78} y1={hd * fy} x2={-hw * 0.42} y2={hd * fy} stroke="#e63946" strokeWidth={0.06} strokeLinecap="round" />
        ))}
      </g>);
      break;
    }
    case "gps-patch": {
      const offset = v === "patch-offset-battery";
      organ = (<g>
        <rect x={(offset ? -hw * 0.85 : -hw * 0.62)} y={-hd * 0.78} width={hw * 0.95} height={hd * 1.1}
          rx={0.06} fill="#d9c9a3" stroke="#8a7a55" strokeWidth={0.04} />
        <circle cx={(offset ? -hw * 0.38 : -hw * 0.15)} cy={-hd * 0.23} r={0.09} fill={gold} stroke="#8a6d1a" strokeWidth={0.025} />
        {offset
          ? <circle cx={hw * 0.58} cy={hd * 0.22} r={Math.min(hw * 0.3, hd * 0.36)} fill={silver} stroke="#6b7280" strokeWidth={0.035} />
          : <rect x={hw * 0.42} y={hd * 0.02} width={hw * 0.48} height={hd * 0.55} rx={0.05} fill={silver} stroke="#6b7280" strokeWidth={0.03} />}
      </g>);
      break;
    }
    case "rfid-loop":
      organ = (<g>
        {[0.82, 0.62, 0.42].map((f) => (
          <rect key={f} x={-hw * 0.28 - hw * f * 0.62} y={-hd * 0.12 - hd * f * 0.78}
            width={hw * f * 1.24} height={hd * f * 1.56} rx={0.12}
            fill="none" stroke="#b87333" strokeWidth={0.055} />
        ))}
        {chip(hw * 0.68, hd * 0.42, hw * 0.42, hd * 0.5)}
      </g>);
      break;
    case "fingerprint-ridges":
      organ = (<g>
        <rect x={-hw * 0.58} y={-hd * 0.8} width={hw * 1.16} height={hd * 1.25} rx={0.1}
          fill="#101418" stroke={silver} strokeWidth={0.045} />
        {[0.42, 0.3, 0.18].map((f) => (
          <path key={f} d={`M ${-hw * f} ${hd * 0.2} A ${hw * f} ${hd * f * 1.5} 0 0 1 ${hw * f} ${hd * 0.2}`}
            fill="none" stroke="#8a8d91" strokeWidth={0.045} />
        ))}
        <line x1={0} y1={hd * 0.2} x2={0} y2={-hd * 0.28} stroke="#8a8d91" strokeWidth={0.045} />
      </g>);
      break;
    case "pulse-pad":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.3} r={Math.min(hw * 0.62, hd * 0.55)} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        <path d={`M 0 ${hd * 0.02} C ${-hw * 0.42} ${-hd * 0.28} ${-hw * 0.3} ${-hd * 0.62} ${-hw * 0.12} ${-hd * 0.62}
          C ${-hw * 0.04} ${-hd * 0.62} 0 ${-hd * 0.52} 0 ${-hd * 0.44}
          C 0 ${-hd * 0.52} ${hw * 0.04} ${-hd * 0.62} ${hw * 0.12} ${-hd * 0.62}
          C ${hw * 0.3} ${-hd * 0.62} ${hw * 0.42} ${-hd * 0.28} 0 ${hd * 0.02} Z`} fill="#ff5a76" />
        <circle cx={-hw * 0.38} cy={hd * 0.58} r={0.09} fill="#22e06c" />
        <circle cx={hw * 0.38} cy={hd * 0.58} r={0.09} fill="#ff2d20" />
      </g>);
      break;
    case "spo2-pad":
      organ = (<g>
        <rect x={-hw * 0.78} y={-hd * 0.72} width={hw * 1.1} height={hd * 1.15} rx={0.08}
          fill="#101418" stroke="#46536e" strokeWidth={0.04} />
        <circle cx={-hw * 0.42} cy={-hd * 0.4} r={0.11} fill="#ff2d20" />
        <circle cx={-hw * 0.05} cy={-hd * 0.05} r={0.11} fill="#ff5a76" />
        <circle cx={hw * 0.68} cy={-hd * 0.5} r={0.09} fill="#ff2d20" />
        <circle cx={hw * 0.68} cy={hd * 0.05} r={0.09} fill="#7ee2ff" />
      </g>);
      break;
    case "ecg-snaps":
      organ = (<g>
        {[-0.62, 0, 0.62].map((f, i) => (
          <g key={f}>
            <circle cx={hw * f} cy={i === 1 ? -hd * 0.52 : -hd * 0.34} r={0.16}
              fill={silver} stroke="#6b7280" strokeWidth={0.04} />
            <circle cx={hw * f} cy={i === 1 ? -hd * 0.52 : -hd * 0.34} r={0.07} fill="#46536e" />
          </g>
        ))}
        <path d={`M ${-hw * 0.8} ${hd * 0.42} h ${hw * 0.4} l ${hw * 0.14} ${-hd * 0.34} l ${hw * 0.2} ${hd * 0.6} l ${hw * 0.14} ${-hd * 0.26} h ${hw * 0.72}`}
          fill="none" stroke="#ff5a76" strokeWidth={0.055} strokeLinejoin="round" />
      </g>);
      break;
    case "gsr-pads":
      organ = (<g>
        <ellipse cx={-hw * 0.44} cy={-hd * 0.3} rx={hw * 0.34} ry={hd * 0.44} fill={gold} stroke="#8a6d1a" strokeWidth={0.04} />
        <ellipse cx={hw * 0.44} cy={-hd * 0.3} rx={hw * 0.34} ry={hd * 0.44} fill={gold} stroke="#8a6d1a" strokeWidth={0.04} />
        <ellipse cx={-hw * 0.44} cy={-hd * 0.3} rx={hw * 0.18} ry={hd * 0.26} fill="#e8cf9e" />
        <ellipse cx={hw * 0.44} cy={-hd * 0.3} rx={hw * 0.18} ry={hd * 0.26} fill="#e8cf9e" />
      </g>);
      break;
    case "load-bar":
      organ = (<g>
        <circle cx={-hw * 0.72} cy={0} r={0.11} fill="#39415a" stroke="#6b7280" strokeWidth={0.03} />
        <circle cx={hw * 0.72} cy={0} r={0.11} fill="#39415a" stroke="#6b7280" strokeWidth={0.03} />
        <rect x={-hw * 0.3} y={-hd * 0.34} width={hw * 0.6} height={hd * 0.68} rx={0.05}
          fill="#e8ecf4" stroke="#9aa3b2" strokeWidth={0.035} />
        <path d={`M ${-hw * 0.18} ${-hd * 0.2} h ${hw * 0.36} M ${-hw * 0.18} ${hd * 0.2} h ${hw * 0.36}`}
          stroke="#b87333" strokeWidth={0.045} />
        <rect x={hw * 0.42} y={hd * 0.42} width={hw * 0.62} height={hd * 0.5} rx={0.05} fill="#14666b" stroke={ink} strokeWidth={0.03} />
      </g>);
      break;
    case "fsr-pad":
      organ = (<g>
        <circle cx={0} cy={-hd * 0.42} r={Math.min(hw * 0.68, hd * 0.52)} fill="#39415a" stroke="#232833" strokeWidth={0.045} />
        <circle cx={0} cy={-hd * 0.42} r={Math.min(hw * 0.46, hd * 0.36)} fill="none" stroke="#8a8d91" strokeWidth={0.05} />
        <circle cx={0} cy={-hd * 0.42} r={Math.min(hw * 0.22, hd * 0.18)} fill="#8a8d91" />
        <rect x={-hw * 0.26} y={hd * 0.05} width={hw * 0.52} height={hd * 0.9} rx={0.05} fill="#39415a" stroke="#232833" strokeWidth={0.035} />
      </g>);
      break;
    case "flex-strip":
      organ = (<g>
        <rect x={-hw * 0.42} y={-hd * 0.95} width={hw * 0.84} height={hd * 1.7} rx={0.09}
          fill="#e8cf9e" stroke="#b89b5e" strokeWidth={0.04} />
        {[-0.68, -0.36, -0.04, 0.28].map((fy) => (
          <line key={fy} x1={-hw * 0.32} y1={hd * fy} x2={hw * 0.32} y2={hd * fy} stroke="#8a5a12" strokeWidth={0.06} />
        ))}
      </g>);
      break;
    case "touch-ring": {
      const solid = v === "solid-disc-ring";
      const small = v === "small-ring-notch";
      const cx = small ? -hw * 0.14 : 0;
      organ = (<g>
        <circle cx={cx} cy={-hd * 0.28} r={Math.min(hw * (small ? 0.44 : 0.58), hd * 0.55)}
          fill={solid ? gold : "none"} stroke={solid ? "#102a5c" : gold} strokeWidth={0.09} />
        {solid && <circle cx={cx} cy={-hd * 0.28} r={Math.min(hw * 0.3, hd * 0.3)} fill="none" stroke="#102a5c" strokeWidth={0.05} />}
        {small && <path d={`M ${hw * 0.62} ${-hd} h ${hw * 0.38} v ${hd * 0.42} h ${-hw * 0.38} Z`} fill="#fffff0" />}
      </g>);
      break;
    }
    case "current-cring":
      organ = (<g>
        <path d={`M ${-hw * 0.28 + Math.min(hw * 0.52, hd * 0.62)} ${-hd * 0.28 - Math.min(hw * 0.52, hd * 0.62) * 0.45}
          A ${Math.min(hw * 0.52, hd * 0.62)} ${Math.min(hw * 0.52, hd * 0.62)} 0 1 0
          ${-hw * 0.28 + Math.min(hw * 0.52, hd * 0.62)} ${-hd * 0.28 + Math.min(hw * 0.52, hd * 0.62) * 0.45}`}
          fill="none" stroke="#232833" strokeWidth={0.17} strokeLinecap="round" />
        <circle cx={-hw * 0.28} cy={-hd * 0.28} r={Math.min(hw * 0.24, hd * 0.3)} fill="#fffff0" stroke="#c9cede" strokeWidth={0.03} />
        {chip(hw * 0.62, hd * 0.36, hw * 0.5, hd * 0.48)}
      </g>);
      break;
    case "terminal-pair":
      organ = (<g>
        {[-0.48, 0.48].map((f) => (
          <g key={f}>
            <rect x={hw * f - hw * 0.3} y={-hd * 0.88} width={hw * 0.6} height={hd * 0.72} rx={0.06}
              fill="#14666b" stroke="#0b3d40" strokeWidth={0.04} />
            <circle cx={hw * f} cy={-hd * 0.52} r={0.11} fill={silver} stroke="#6b7280" strokeWidth={0.03} />
            <line x1={hw * f - 0.08} y1={-hd * 0.52} x2={hw * f + 0.08} y2={-hd * 0.52} stroke="#39415a" strokeWidth={0.04} />
          </g>
        ))}
        {chip(0, hd * 0.42, hw * 0.72, hd * 0.5)}
      </g>);
      break;
    case "adc-pads":
      organ = (<g>
        {chip(0, -hd * 0.42, hw * 0.95, hd * 0.72)}
        {[-0.66, -0.22, 0.22, 0.66].map((f) => (
          <circle key={f} cx={hw * f} cy={hd * 0.42} r={0.1} fill={gold} stroke="#8a6d1a" strokeWidth={0.03} />
        ))}
      </g>);
      break;
    case "dac-pad":
      organ = (<g>
        {chip(-hw * 0.14, -hd * 0.36, hw * 0.85, hd * 0.85)}
        <circle cx={hw * 0.55} cy={hd * 0.5} r={0.14} fill={gold} stroke="#8a6d1a" strokeWidth={0.035} />
        <path d={`M ${hw * 0.55} ${hd * 0.5} l ${hw * 0.3} ${-hd * 0.3}`} stroke={gold} strokeWidth={0.05} strokeLinecap="round" />
      </g>);
      break;
    default:
      // Registry tops drawn top-down, so a new signature family is
      // distinct in 2D exactly as its 3D organ is.
      organ = (<g>
        {sig.tops.map((top, i) => {
          const fill = top.color;
          if (top.kind === "box") {
            return <rect key={i} x={top.x - (top.w ?? 0.4) / 2} y={top.z - (top.d ?? 0.4) / 2}
              width={top.w ?? 0.4} height={top.d ?? 0.4} rx={0.05}
              fill={fill} stroke={ink} strokeWidth={0.03} />;
          }
          if (top.kind === "ring") {
            return <circle key={i} cx={top.x} cy={top.z} r={top.r ?? 0.3}
              fill="none" stroke={fill} strokeWidth={0.09} />;
          }
          return (<g key={i}>
            <circle cx={top.x} cy={top.z} r={top.r ?? 0.2} fill={fill} stroke={ink} strokeWidth={0.03} />
            <circle cx={top.x - (top.r ?? 0.2) * 0.35} cy={top.z - (top.r ?? 0.2) * 0.35}
              r={(top.r ?? 0.2) * 0.32} fill="#ffffff" opacity={0.35} pointerEvents="none" />
          </g>);
        })}
      </g>);
      break;
  }
  return (
    <g data-signature={`${sig.family}/${sig.variant}`}>
      <defs><FaceGradient id={gradId} color={boardFill} cls="pcb" /></defs>
      {base}
      {organ}
    </g>
  );
}

/** Generic module face in bench units: natural PCB colour + sensing motif +
 *  printed code, so sibling breakouts never render as the same blue box. */
export function ModuleFace({ type, variant, valueText, hideText, label }: {
  type: CompType; variant?: string; valueText?: string; hideText?: boolean;
  /** Bench label: a part renamed for its job (L68 "Voltage Sensor"
   *  on a current-sensor body) must not wear the wrong face silk
   *  (ACS712). Label wins over the type short code. */
  label?: string;
}) {
  const silkCode = label && /voltage/i.test(label) ? "V SENSOR"
    : label && /current/i.test(label) && type === "current_sensor" ? "ACS712"
    : shortCode(type);
  const gradId = useFaceId("mod");
  const meta = COMP_META[type];
  const w = meta.w;
  const d = meta.d;
  const fill = bodyColor(type, variant);
  const seed = detailSeed(type);
  const light = fill === "#f2f0e9";
  const silk = light ? "#39415a" : "#ffffff";
  // Live value badge sits BESIDE the board (top-left, outside the
  // body) on its own cream pill — never printed over the sensing
  // organ / pots / LEDs on the face, and clear of the pin pills
  // that crowd the top/right edges (boss video 2026-12-20).
  const badgeW = valueText ? valueText.length * 0.112 + 0.2 : 0;
  const valueBadge = !hideText && valueText ? (
    <g pointerEvents="none">
      <rect x={-w / 2 - 0.07 - badgeW} y={-d / 2 - 0.04} width={badgeW} height={0.36}
        rx={0.18} fill="#fffdf6" stroke="#102a5c" strokeWidth={0.035} />
      <text x={-w / 2 - 0.07 - badgeW / 2} y={-d / 2 + 0.2} textAnchor="middle"
        fontSize={0.19} fontWeight={800} fill="#102a5c">
        {valueText}
      </text>
    </g>
  ) : null;
  // LED families: count-the-dots on the bench too. The larger ring
  // tile defaults to 24 pixels and can be switched to 16.
  if (type === "led_ring_12" || type === "led_ring_16" ||
      type === "neopixel_strip" || type === "led_strip_sk6812" ||
      type === "traffic_light_module" || type === "led_bar_graph" ||
      type === "led_matrix_8x8") {
    const cols = ["#ff2d20", "#f5c518", "#22e06c", "#5db9ff", "#7b3fa0", "#ef7d1a"];
    let art: ReactNode = null;
    if (type === "led_ring_12" || type === "led_ring_16") {
      const n = type === "led_ring_16" ? (parseInt(variant ?? "", 10) || 24) : 12;
      const R = w / 2 - 0.14;
      art = (<>
        <circle cx={0} cy={0} r={R} fill="none" stroke="#f2f0e9" strokeWidth={0.24} />
        <circle cx={0} cy={0} r={R} fill="none" stroke="#d8d2c0" strokeWidth={0.03} />
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          return <rect key={i} x={Math.cos(a) * R - 0.085} y={Math.sin(a) * R - 0.085}
            width={0.17} height={0.17} rx={0.04} fill={cols[i % 6]} stroke="#17233b" strokeWidth={0.02} />;
        })}
        <text x={0} y={0.09} textAnchor="middle" fontSize={0.26} fontWeight={800} fill="#46536e">×{n}</text>
      </>);
    } else if (type === "traffic_light_module") {
      art = (<>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.14} fill="#232833" stroke="#0b1e42" strokeWidth={0.04} />
        {[["#ff2d20", -d / 3], ["#f5c518", 0], ["#22e06c", d / 3]].map(([col, y], i) => (
          <g key={i}>
            <circle cx={0} cy={y as number} r={0.21} fill={col as string} stroke="#101418" strokeWidth={0.035} />
            <circle cx={-0.07} cy={(y as number) - 0.07} r={0.06} fill="#ffffff" opacity={0.75} />
          </g>
        ))}
      </>);
    } else if (type === "led_matrix_8x8") {
      art = (<>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.08} fill="#17233b" stroke="#0b1e42" strokeWidth={0.04} />
        {Array.from({ length: 64 }, (_, i) => (
          <circle key={i} cx={-w / 2 + (i % 8 + 0.5) * (w / 8)} cy={-d / 2 + (Math.floor(i / 8) + 0.5) * (d / 8)}
            r={Math.min(w, d) / 26} fill="#ff2d20" opacity={0.85} />
        ))}
      </>);
    } else {
      const n = type === "neopixel_strip" ? 8
        : type === "led_bar_graph" ? 10
        : (variant ?? "").includes("30") ? 30 : (variant ?? "").includes("20") ? 20 : 10;
      art = (<>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.1}
          fill={type === "led_strip_sk6812" ? "#f2f0e9" : "#17233b"} stroke="#0b1e42" strokeWidth={0.04} />
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={-w / 2 + 0.08 + i * ((w - 0.16) / n)} y={-d / 4}
            width={Math.max(0.05, (w - 0.16) / n - 0.05)} height={d / 2} rx={0.04}
            fill={type === "led_bar_graph" ? "#ff2d20" : cols[i % 6]} stroke="#17233b" strokeWidth={0.015} />
        ))}
      </>);
    }
    return (
      <g>
        {art}
        {valueBadge}
      </g>
    );
  }
  // Signature parts draw their sensing organ, not a generic module box.
  if (signatureOf(type)) {
    return (
      <g>
        <SignatureArt type={type} variant={variant} />
        {!hideText && (
          <text x={-w / 2 + 0.08} y={d / 2 - 0.08} fontSize={0.15} fontWeight={800} fill="#17233b"
            stroke="#fffdf6" strokeWidth={0.04} paintOrder="stroke" pointerEvents="none">
            {silkCode}
          </text>
        )}
        {valueBadge}
      </g>
    );
  }
  return (
    <g>
      <defs><FaceGradient id={gradId} color={fill} cls="pcb" /></defs>
      <rect x={-w / 2} y={-d / 2 + 0.07} width={w} height={d} rx={0.1} fill={shade(fill, -0.48)} pointerEvents="none" />
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.1} fill={`url(#${gradId})`} stroke="#0b1e42" strokeWidth={0.04} />
      <path d={`M ${-w / 2 + 0.1} ${-d / 2 + 0.03} H ${w / 2 - 0.1} M ${-w / 2 + 0.03} ${-d / 2 + 0.1} V ${d / 2 - 0.1}`}
        stroke="#ffffff" strokeOpacity={0.38} strokeWidth={0.03} fill="none" pointerEvents="none" />
      <rect x={-w / 2} y={-d / 2} width={w} height={d * 0.4} rx={0.1} fill="#ffffff" opacity={0.08} pointerEvents="none" />
      <g stroke="#ffffff" strokeOpacity={0.16} strokeWidth={0.025} fill="none">
        <path d={`M ${-w / 2 + 0.14} ${-d / 4 + seed * 0.05} L ${-w / 6} ${-d / 4 + seed * 0.05} L 0 0`} />
        <path d={`M ${w / 2 - 0.14} ${d / 5} L ${w / 6} ${d / 5}`} />
      </g>
      <MountHole cx={-w / 2 + 0.13} cy={-d / 2 + 0.13} r={0.055} />
      <MountHole cx={w / 2 - 0.13} cy={-d / 2 + 0.13} r={0.055} />
      <MotifArt type={type} cx={seed % 2 ? -w * 0.14 : w * 0.1} cy={-d * 0.1} s={Math.min(0.95, d * 0.72)} />
      {/* small support chip + cap, position varies by part */}
      <rect x={(seed % 2 ? w * 0.22 : -w * 0.38)} y={d * 0.08} width={0.34} height={0.2} rx={0.03} fill="#14181f" stroke="#3a4256" strokeWidth={0.02} />
      <circle cx={(seed % 2 ? -w * 0.36 : w * 0.36)} cy={-d * 0.28} r={0.09} fill="#2456c8" stroke="#102a5c" strokeWidth={0.02} />
      <circle cx={w / 2 - 0.2} cy={d / 2 - 0.2} r={0.055} fill={seed % 2 ? "#ff2d20" : "#22e06c"} />
      <text x={-w / 2 + 0.1} y={d / 2 - 0.11} fontSize={0.17} fontWeight={800} fill={silk}
        stroke={fill} strokeWidth={0.04} paintOrder="stroke">
        {silkCode}
      </text>
      {valueBadge}
    </g>
  );
}

// ------------------------------------------------------------- palette tiles
function Pcb({ type, variant }: { type: CompType; variant?: string }) {
  const c = bodyColor(type, variant);
  const seed = detailSeed(type);
  return (
    <>
      <rect x="10" y="16.5" width="60" height="34" rx="4" fill={shade(c, -0.48)} />
      <rect x="10" y="14" width="60" height="34" rx="4" fill={c} />
      <rect x="10" y="14" width="60" height="13" rx="4" fill="#ffffff" opacity="0.17" />
      <rect x="10" y="40" width="60" height="8" rx="4" fill="#000000" opacity="0.16" />
      <path d="M14 22 H34 L40 28 H66 M14 42 H30 L36 36" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1.6" fill="none" />
      <MountHole cx={16} cy={20} r={2.6} />
      <MountHole cx={64} cy={20} r={2.6} />
      <rect x={seed % 2 ? 40 : 18} y="24" width="20" height="12" rx="2" fill="#1c2027" />
      <rect x={(seed % 2 ? 40 : 18) + 1.5} y="25.5" width="17" height="9" rx="1.5" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1.2" />
      <circle cx={(seed % 2 ? 40 : 18) + 4} cy="28" r="1.6" fill="#5a6270" />
      {[18, 28, 38, 48, 58].map((x) => (
        <g key={x}>
          <rect x={x} y="46" width="3" height="7" fill="#d4a017" />
          <rect x={x} y="46" width="1.2" height="7" fill="#ffe9a8" />
        </g>
      ))}
      <text x="13" y="45" fontSize="6.5" fontWeight="800" fill={c === "#f2f0e9" ? "#39415a" : "#ffffff"}>
        {shortCode(type)}
      </text>
    </>
  );
}

const BAND_COLORS: Record<string, string[]> = {
  "100Ω": ["#7a4a21", "#111111", "#7a4a21", "#c9a227"],
  "220Ω": ["#d32f2f", "#d32f2f", "#7a4a21", "#c9a227"],
  "330Ω": ["#ef7d1a", "#ef7d1a", "#7a4a21", "#c9a227"],
  "470Ω": ["#f5c518", "#7b3fa0", "#7a4a21", "#c9a227"],
  "1kΩ": ["#7a4a21", "#111111", "#d32f2f", "#c9a227"],
  "4.7kΩ": ["#f5c518", "#7b3fa0", "#d32f2f", "#c9a227"],
  "10kΩ": ["#7a4a21", "#111111", "#ef7d1a", "#c9a227"],
  "2kΩ": ["#d32f2f", "#111111", "#d32f2f", "#c9a227"],
  "47kΩ": ["#f5c518", "#7b3fa0", "#ef7d1a", "#c9a227"],
  "10Ω": ["#7a4a21", "#111111", "#111111", "#c9a227"],
};

function shapeArt(type: CompType, variant?: string): React.ReactNode {
  const shape: PartShape = SHAPE_OF[type];
  const c = bodyColor(type, variant);
  const v = (variant ?? "").toLowerCase();
  // Signature organ art fills the tile — distinct at 32px, no text needed.
  if (signatureOf(type)) {
    const meta = COMP_META[type];
    const s = Math.min(74 / meta.w, 52 / meta.d);
    return (
      <g transform={`translate(40 29) scale(${s})`}>
        <SignatureArt type={type} variant={variant} />
      </g>
    );
  }
  switch (shape) {
    case "board": {
      const meta = COMP_META[type];
      const s = Math.min(74 / meta.w, 50 / meta.d);
      return (
        <g transform={`translate(40 29) scale(${s})`}>
          <BoardFace type={type} variant={variant} />
        </g>
      );
    }
    case "breadboard": {
      if (v.includes("perfboard")) {
        return (<>
          <rect x="7" y="10" width="66" height="38" rx="4" fill="#1f6b4a" stroke="#14532d" />
          {Array.from({ length: 12 }, (_, col) => Array.from({ length: 5 }, (_, row) => (
            <g key={`${col}-${row}`}>
              <circle cx={13 + col * 5.4} cy={17 + row * 6.2} r="2.15" fill="#d9a441" />
              <circle cx={13 + col * 5.4} cy={17 + row * 6.2} r="0.95" fill="#173d2b" />
            </g>
          )))}
          <text x="40" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#14532d">PERF 5×7</text>
        </>);
      }
      const mini = v.includes("mini");
      const full = v.includes("full");
      const bw = mini ? 46 : full ? 72 : 62;
      const x = 40 - bw / 2;
      const cols = mini ? 6 : full ? 12 : 10;
      return (<>
        <rect x={x} y="14" width={bw} height="34" rx="4" fill="#f2f0e9" stroke="#d8d2c0" />
        <rect x={x + 3} y="18" width={bw - 6} height="3" fill="#d32f2f" />
        <rect x={x + 3} y="41" width={bw - 6} height="3" fill="#2456c8" />
        {Array.from({ length: cols }, (_, i) => (
          <g key={i} fill="#3a3f47">
            <circle cx={x + 7 + i * ((bw - 14) / Math.max(1, cols - 1))} cy="27" r="1.7" />
            <circle cx={x + 7 + i * ((bw - 14) / Math.max(1, cols - 1))} cy="35" r="1.7" />
          </g>
        ))}
        <text x={x + 3} y="26" fontSize="7" fontWeight="800" fill="#d32f2f">+</text>
        <text x={x + 3} y="40" fontSize="7" fontWeight="800" fill="#2456c8">−</text>
        <text x={x + bw - 8} y="26" fontSize="7" fontWeight="800" fill="#d32f2f">+</text>
        <text x={x + bw - 8} y="40" fontSize="7" fontWeight="800" fill="#2456c8">−</text>
        <text x={x + bw / 2} y="25" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#8a7a55">a b c d e</text>
        <text x={x + bw / 2} y="38" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#8a7a55">f g h i j</text>
      </>);
    }
    case "led": case "rgb_led": {
      const ledColor = v.includes("amber") ? "#ffb300" : v.includes("cyan") ? "#19d3e6"
        : v.includes("purple") ? "#9b5de5" : v.includes("pink") ? "#ff6fb5"
        : v.includes("green") ? "#22e06c" : v.includes("blue") ? "#2d7bff"
        : v.includes("yellow") ? "#ffd60a" : v.includes("white") ? "#f5f7ff"
        : v.includes("orange") ? "#ef7d1a" : "#ff2d20";
      return (<>
        {/* 5 mm LED: narrow cylinder + dome + base flange, not a bulb */}
        <path d="M33 34 V20 a7 7 0 0 1 14 0 V34 Z" fill={shape === "led" ? ledColor : "#e8ecf4"} opacity="0.92" stroke="#17233b" strokeWidth="1.2" />
        <rect x="31" y="34" width="18" height="4" rx="1.5" fill={shape === "led" ? ledColor : "#c8ccd4"} stroke="#17233b" strokeWidth="1" />
        <ellipse cx="36.5" cy="21" rx="2" ry="4.5" fill="#ffffff" opacity="0.55" />
        {shape === "rgb_led" && (<><circle cx="36" cy="28" r="2.6" fill="#ff2d20" /><circle cx="41" cy="25" r="2.6" fill="#22e06c" /><circle cx="45" cy="29" r="2.6" fill="#2456c8" /></>)}
        <path d="M36 38 V52 M44 38 V47" stroke="#8a8d91" strokeWidth="2.4" />
        <text x="28" y="46" fontSize="8" fontWeight="800" fill="#7a1e2b">+</text>
      </>);
    }
    case "axial": {
      if (type === "resistor") {
        const bands = BAND_COLORS[variant ?? "220Ω"] ?? BAND_COLORS["220Ω"] ?? [];
        return (<>
          <path d="M6 30 H24 M56 30 H74" stroke="#8a8d91" strokeWidth="2.4" />
          <rect x="24" y="22" width="32" height="16" rx="8" fill="#d9b380" />
          {bands.map((col, i) => <rect key={i} x={29 + i * 6.5} y="22" width="4.4" height="16" fill={col} />)}
          <text x="40" y="17" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">{variant ?? "220Ω"}</text>
        </>);
      }
      const glass = type !== "diode_1n4007";
      return (<>
        <path d="M6 30 H26 M54 30 H74" stroke="#8a8d91" strokeWidth="2.4" />
        <rect x="26" y={glass ? 25 : 21} width="28" height={glass ? 10 : 18} rx={glass ? 5 : 8}
          fill={glass ? "#c97b1e" : "#17233b"} opacity={glass ? 0.9 : 1} />
        <rect x="46" y={glass ? 25 : 21} width="5" height={glass ? 10 : 18} fill={type === "diode_zener_5v1" ? "#f5c518" : "#e8ecf4"} />
        <text x="40" y="16" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
        <text x="62" y="44" fontSize="9" fontWeight="800" fill="#46536e">▷|</text>
      </>);
    }
    case "cap_can": {
      const big = v.includes("1000") || v.includes("470");
      const h = big ? 42 : 34;
      return (<>
        <rect x={40 - (big ? 13 : 10)} y={48 - h} width={big ? 26 : 20} height={h} rx="4" fill={type === "capacitor" ? "#2456c8" : "#17233b"} />
        <rect x={40 - (big ? 13 : 10)} y={48 - h} width={big ? 26 : 20} height="7" rx="3" fill="#c8ccd4" />
        <rect x="37" y={56 - h} width="6" height={h - 12} fill="#e8ecf4" />
        <text x="40" y={62 - h} textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#39415a">−</text>
        <path d="M35 48 V55 M45 48 V52" stroke="#8a8d91" strokeWidth="2.4" />
        <text x="58" y="30" fontSize="7.5" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
      </>);
    }
    case "cap_ceramic": {
      const brass = type === "knock_sensor";
      const bead = type === "ntc_thermistor";
      return (<>
        {brass ? <circle cx="40" cy="28" r="16" fill="#c9a227" stroke="#8a6d1a" strokeWidth="2" />
          : bead ? <circle cx="40" cy="26" r="13" fill="#17233b" />
          : <path d="M26 36 a14 14 0 0 1 28 0 Z" fill="#c97b1e" />}
        {brass && <circle cx="40" cy="28" r="9" fill="#e8cf9e" />}
        <path d="M34 38 V52 M46 38 V52" stroke="#8a8d91" strokeWidth="2.4" />
        <text x="40" y="14" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
      </>);
    }
    case "to92": case "to220":
      return (<>
        {shape === "to220" && <><rect x="31" y="5" width="18" height="15" rx="2" fill="#c8ccd4" /><circle cx="40" cy="12" r="3.4" fill="#fff8e7" /></>}
        <path d={shape === "to92" ? "M29 42 V24 a11 11 0 0 1 22 0 V42 Z" : "M29 42 V19 h22 V42 Z"} fill="#1c2027" />
        <text x="40" y="35" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#ffe9a8">{shortCode(type)}</text>
        <path d="M34 42 V54 M40 42 V54 M46 42 V54" stroke="#8a8d91" strokeWidth="2.6" />
      </>);
    case "dip_ic": {
      const pins = type === "timer_ne555" || type === "opamp_lm358" || type === "optocoupler_pc817" || type === "eeprom_at24c32" ? 4
        : type === "ic_74hc08_and" || type === "ic_74hc04_not" ? 7 : 8;
      const bw = 14 + pins * 5.2;
      const x = 40 - bw / 2;
      return (<>
        <rect x={x} y="20" width={bw} height="20" rx="3" fill="#1c2027" />
        <path d={`M ${x} 25 A 5 5 0 0 1 ${x} 35 Z`} fill="#39415a" />
        <text x="42" y="34" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#f5f7ff">{shortCode(type)}</text>
        {Array.from({ length: pins }, (_, i) => {
          const px = x + 5 + i * ((bw - 10) / Math.max(1, pins - 1));
          return (<g key={i} stroke="#8a8d91" strokeWidth="2.4"><path d={`M${px} 20 V12`} /><path d={`M${px} 40 V48`} /></g>);
        })}
      </>);
    }
    case "pushbutton": case "arcade": {
      const cap = v.includes("blue") ? "#2456c8" : v.includes("yellow") ? "#f5c518"
        : v.includes("green") ? "#22e06c" : v.includes("black") ? "#232833" : "#d32f2f";
      if (type === "capacitive_button") {
        return (<><Pcb type={type} variant={variant} />
          <circle cx="40" cy="30" r="12" fill="#c9a227" stroke="#102a5c" strokeWidth="2" />
          <circle cx="40" cy="30" r="7" fill="none" stroke="#102a5c" strokeWidth="2" /></>);
      }
      return (<>
        <rect x="24" y="34" width="32" height="13" rx="3" fill="#232833" />
        {shape === "arcade" && <circle cx="40" cy="30" r="17" fill="#39415a" />}
        <circle cx="40" cy="28" r={shape === "arcade" ? 14 : 11} fill={cap} />
        <circle cx="36" cy="24" r="4" fill="#ffffff" opacity="0.35" />
        {shape !== "arcade" && [28, 52].map((x) => <path key={x} d={`M${x} 47 V53`} stroke="#8a8d91" strokeWidth="2.4" />)}
      </>);
    }
    case "slide_switch": {
      if (type === "tilt_switch") return (<>
        <path d="M8 38 H24 M56 38 H72" stroke="#8a8d91" strokeWidth="2.4" />
        <rect x="24" y="24" width="32" height="22" rx="11" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <circle cx="48" cy="38" r="6" fill="#46536e" />
        <text x="40" y="18" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">TILT ●</text></>);
      if (type === "reed_switch") return (<>
        <path d="M6 31 H24 M56 31 H74" stroke="#8a8d91" strokeWidth="2.4" />
        <rect x="24" y="22" width="32" height="18" rx="9" fill="#dbeafe" opacity="0.75" stroke="#8a8d91" strokeWidth="2" />
        <path d="M24 31 H38 M56 31 L42 26" stroke="#46536e" strokeWidth="2.6" />
        <text x="40" y="16" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">REED 🧲</text></>);
      return (<>
        <rect x="18" y="24" width="44" height="20" rx="4" fill="#39415a" />
        <rect x="24" y="28" width="16" height="12" rx="3" fill="#d32f2f" />
        <text x="52" y="37" fontSize="8" fontWeight="800" fill="#ffffff">ON</text>
        {[26, 40, 54].map((x) => <path key={x} d={`M${x} 44 V52`} stroke="#8a8d91" strokeWidth="2.4" />)}
      </>);
    }
    case "toggle": {
      if (type === "rotary_switch") return (<>
        <circle cx="40" cy="30" r="18" fill="#39415a" />
        {[0, 90, 180, 270].map((a) => (
          <circle key={a} cx={40 + 13 * Math.sin((a * Math.PI) / 180)} cy={30 - 13 * Math.cos((a * Math.PI) / 180)} r="2.6" fill="#ffd60a" />
        ))}
        <path d="M40 30 L50 18" stroke="#f2f0e9" strokeWidth="5" strokeLinecap="round" />
        <circle cx="40" cy="30" r="5" fill="#c8ccd4" /></>);
      return (<>
        <rect x="28" y="34" width="24" height="14" rx="3" fill="#8a8d91" />
        <path d="M40 36 L54 12" stroke="#c8ccd4" strokeWidth="5" strokeLinecap="round" />
        <circle cx="55" cy="11" r="5" fill="#d32f2f" />
        {[32, 40, 48].map((x) => <path key={x} d={`M${x} 48 V54`} stroke="#8a8d91" strokeWidth="2.4" />)}
        {v.includes("dpdt") && <text x="40" y="10" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">DPDT</text>}
      </>);
    }
    case "dip_switch": {
      const ways = v.includes("8") ? 8 : v.includes("2") ? 2 : 4;
      const bw = 12 + ways * 8;
      const x = 40 - bw / 2;
      return (<>
        <rect x={x} y="22" width={bw} height="22" rx="4" fill="#b5532a" />
        {Array.from({ length: ways }, (_, i) => (
          <rect key={i} x={x + 4 + i * 8} y={i % 2 ? 31 : 26} width="5.4" height="9" rx="1.4" fill="#f5f5f5" />
        ))}
        <text x="40" y="17" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">DIP ×{ways}</text>
      </>);
    }
    case "pot": case "encoder": case "trimmer": {
      if (shape === "trimmer") return (<>
        <rect x="26" y="16" width="28" height="28" rx="4" fill="#2456c8" />
        <circle cx="40" cy="30" r="10" fill="#c8ccd4" />
        <path d="M33 30 H47" stroke="#39415a" strokeWidth="3.4" />
        {[30, 40, 50].map((x) => <path key={x} d={`M${x} 44 V52`} stroke="#8a8d91" strokeWidth="2.4" />)}
        <text x="40" y="12" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "10kΩ"}</text></>);
      if (shape === "encoder") return (<><Pcb type={type} variant={variant} />
        <circle cx="40" cy="28" r="13" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <rect x="36" y="8" width="8" height="14" rx="2" fill="#8a8d91" />
        <path d="M40 28 L48 19" stroke="#7a1e2b" strokeWidth="3.4" strokeLinecap="round" /></>);
      return (<>
        <rect x="24" y="34" width="32" height="13" rx="3" fill="#2456c8" />
        <circle cx="40" cy="28" r="16" fill="#1c2027" />
        <circle cx="40" cy="28" r="16" fill="none" stroke="#39415a" strokeWidth="3" strokeDasharray="3 3" />
        <path d="M40 28 L49 19" stroke="#ffd60a" strokeWidth="3.6" strokeLinecap="round" />
        {[28, 40, 52].map((x) => <path key={x} d={`M${x} 47 V53`} stroke="#8a8d91" strokeWidth="2.4" />)}
        <text x="40" y="10" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "10kΩ"}</text>
      </>);
    }
    case "slide_pot":
      return (<>
        <rect x="12" y="26" width="56" height="12" rx="6" fill="#232833" />
        <rect x="18" y="30" width="44" height="4" rx="2" fill="#8a8d91" />
        <rect x="34" y="19" width="12" height="26" rx="3" fill="#d32f2f" />
        <text x="40" y="14" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "10kΩ"}</text>
      </>);
    case "joystick":
      return (<>
        <rect x="22" y="36" width="36" height="14" rx="3" fill="#232833" />
        <circle cx="40" cy="40" r="10" fill="#39415a" />
        <path d="M40 40 L47 20" stroke="#8a8d91" strokeWidth="4" strokeLinecap="round" />
        <circle cx="48" cy="17" r="9" fill="#d32f2f" />
        <circle cx="45" cy="14" r="3" fill="#ffffff" opacity="0.4" />
      </>);
    case "keypad": case "membrane": {
      const cols = type === "keypad_4x4" || v.includes("4×4") ? 4 : 3;
      const bw = cols * 11 + 8;
      const x = 40 - bw / 2;
      const keys = "123A456B789C*0#D";
      return (<>
        <rect x={x} y="7" width={bw} height="44" rx="4" fill={shape === "membrane" ? "#39415a" : "#232833"} />
        {[0, 1, 2, 3].map((r) => Array.from({ length: cols }, (_, col) => (
          <g key={`${r}-${col}`}>
            <rect x={x + 4 + col * 11} y={11 + r * 10} width="8.4" height="7.4" rx="1.6"
              fill={col === cols - 1 ? "#7a1e2b" : "#f2f0e9"} />
            <text x={x + 8.2 + col * 11} y={17 + r * 10} textAnchor="middle" fontSize="6" fontWeight="800"
              fill={col === cols - 1 ? "#ffffff" : "#232833"}>{keys[r * 4 + col]}</text>
          </g>
        )))}
        {shape === "membrane" && <path d="M52 51 q8 4 16 2" stroke="#c9a227" strokeWidth="3" fill="none" />}
      </>);
    }
    case "buzzer": case "speaker":
      return shape === "buzzer" ? (<>
        <circle cx="38" cy="30" r="17" fill="#232833" />
        <circle cx="38" cy="30" r="11" fill="#39415a" />
        <circle cx="38" cy="30" r="4" fill="#000000" />
        <text x="28" y="20" fontSize="10" fontWeight="800" fill="#d32f2f">+</text>
        <path d="M62 20 a14 14 0 0 1 0 20 M68 15 a21 21 0 0 1 0 30" stroke="#c9a227" strokeWidth="3" fill="none" strokeLinecap="round" />
        <text x="38" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{v.includes("passive") ? "PASSIVE tone()" : "ACTIVE 5V"}</text>
      </>) : (<>
        <circle cx="40" cy="30" r="19" fill="#39415a" />
        <circle cx="40" cy="30" r="14" fill="#8a8d91" />
        <circle cx="40" cy="30" r="8" fill="#5a6270" />
        <circle cx="40" cy="30" r="3.6" fill="#232833" />
        <path d="M64 20 a14 14 0 0 1 0 20" stroke="#2456c8" strokeWidth="3" fill="none" strokeLinecap="round" />
        <text x="40" y="56" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{variant ?? "0.5W 8Ω"}</text>
      </>);
    case "servo": {
      const body = type === "servo_mg996r" ? "#232833" : type === "servo_fs90r" ? "#46536e" : "#2456c8";
      const big = type === "servo_mg996r";
      return (<>
        <rect x={big ? 18 : 22} y="24" width={big ? 40 : 34} height="24" rx="4" fill={body} />
        <rect x={big ? 12 : 16} y="21" width={big ? 52 : 46} height="7" rx="3" fill={body} />
        <circle cx="48" cy="21" r="6" fill="#f2f0e9" />
        <rect x="30" y="14" width="36" height="6" rx="3" fill="#f2f0e9" transform="rotate(-24 48 17)" />
        <text x="36" y="40" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#ffffff">{shortCode(type)}</text>
        <path d="M22 48 q-6 6 -14 5 M26 48 q-4 7 -12 7" stroke="#d32f2f" strokeWidth="2.6" fill="none" />
        {type === "servo_fs90r" && <text x="62" y="44" fontSize="11" fontWeight="800" fill="#46536e">↻</text>}
      </>);
    }
    case "motor_wheel": case "gear_motor": case "stepper": case "nema": case "brushless": {
      if (shape === "nema") return (<>
        <rect x="16" y="14" width="34" height="34" rx="4" fill="#232833" />
        <circle cx="33" cy="31" r="11" fill="#39415a" />
        <circle cx="33" cy="31" r="4" fill="#c8ccd4" />
        {[20, 46].map((x) => [18, 44].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="#8a8d91" />))}
        <path d="M50 24 h18 M50 38 h18" stroke="#d32f2f" strokeWidth="3" />
        <text x="33" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">NEMA17</text></>);
      if (shape === "brushless") return (<>
        <path d="M14 16 H66 M40 8 V24" stroke="#39415a" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="22" cy="16" rx="10" ry="4" fill="#232833" />
        <ellipse cx="58" cy="16" rx="10" ry="4" fill="#232833" />
        <rect x="28" y="24" width="24" height="18" rx="6" fill="#39415a" />
        <path d="M30 30 h20 M30 36 h20" stroke="#c97b1e" strokeWidth="3" />
        <text x="40" y="54" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "1000KV"}</text></>);
      if (shape === "stepper") return (<>
        <circle cx="30" cy="28" r="16" fill="#2456c8" />
        <circle cx="30" cy="28" r="6" fill="#f5c518" />
        <rect x="48" y="18" width="22" height="26" rx="3" fill="#1450a0" />
        {[53, 59, 65].map((x) => <circle key={x} cx={x} cy="26" r="2.4" fill="#ff2d20" />)}
        <text x="40" y="55" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">28BYJ-48 + driver</text></>);
      return (<>
        <rect x="10" y="20" width="28" height="22" rx="9" fill="#c8ccd4" />
        <rect x="10" y="20" width="28" height="8" rx="4" fill="#ffffff" opacity="0.35" />
        {shape === "gear_motor" && <rect x="36" y="17" width="16" height="28" rx="3" fill="#f5c518" />}
        <circle cx={shape === "gear_motor" ? 62 : 56} cy="31" r="15" fill="#232833" />
        <circle cx={shape === "gear_motor" ? 62 : 56} cy="31" r="6.5" fill="#f5c518" />
        <text x="24" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">
          {shape === "gear_motor" ? (variant ?? "1:48") : (variant ?? "3V")}
        </text>
      </>);
    }
    case "fan":
      return (<>
        <rect x="18" y="9" width="44" height="44" rx="6" fill="#232833" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="40" cy="20" rx="6" ry="10" fill="#8a8d91" transform={`rotate(${a} 40 31)`} />
        ))}
        <circle cx="40" cy="31" r="6" fill="#d32f2f" />
        {[22, 58].map((x) => [13, 49].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#8a8d91" />))}
      </>);
    case "pump": case "peristaltic": case "flow": {
      if (shape === "flow") return (<>
        <rect x="8" y="24" width="16" height="14" rx="3" fill="#f2f0e9" stroke="#8a8d91" strokeWidth="2" />
        <rect x="56" y="24" width="16" height="14" rx="3" fill="#f2f0e9" stroke="#8a8d91" strokeWidth="2" />
        <circle cx="40" cy="31" r="16" fill="#17233b" />
        {[0, 60, 120].map((a) => <rect key={a} x="37" y="19" width="6" height="24" rx="3" fill="#2d7bff" transform={`rotate(${a} 40 31)`} />)}
        <circle cx="40" cy="31" r="4" fill="#f2f0e9" /></>);
      if (shape === "peristaltic") return (<>
        <rect x="18" y="34" width="44" height="16" rx="4" fill="#39415a" />
        <circle cx="40" cy="28" r="17" fill="#e8ecf4" stroke="#8a8d91" strokeWidth="2" />
        {[0, 120, 240].map((a) => (
          <circle key={a} cx={40 + 10 * Math.sin((a * Math.PI) / 180)} cy={28 - 10 * Math.cos((a * Math.PI) / 180)} r="4.6" fill="#8a8d91" />
        ))}
        <path d="M24 18 q16 -10 32 0" stroke="#9fd8e8" strokeWidth="6" fill="none" strokeLinecap="round" /></>);
      const body = type === "water_pump_12v" ? "#232833" : type === "air_pump" ? "#46536e" : "#2456c8";
      return (<>
        <circle cx="34" cy="32" r="17" fill={body} />
        <circle cx="34" cy="32" r="9" fill="#f2f0e9" />
        {[0, 90, 180, 270].map((a) => (
          <path key={a} d="M34 32 L34 20" stroke="#8a8d91" strokeWidth="3.4" transform={`rotate(${a} 34 32)`} />
        ))}
        <path d="M50 24 h18 M50 40 h18" stroke="#9fd8e8" strokeWidth="7" strokeLinecap="round" />
        <text x="34" y="56" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">
          {type === "air_pump" ? "AIR" : variant ?? "3–5V"}
        </text>
      </>);
    }
    case "solenoid": case "coil": case "inductor": {
      if (shape === "inductor") return (<>
        <rect x="28" y="14" width="24" height="30" rx="6" fill="#2e7d5b" />
        {[20, 27, 34, 41].map((y) => <path key={y} d={`M28 ${y} h24`} stroke="#c97b1e" strokeWidth="3.4" />)}
        <path d="M34 44 V53 M46 44 V53" stroke="#8a8d91" strokeWidth="2.4" />
        <text x="40" y="11" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "10µH"}</text></>);
      if (shape === "coil") return (<>
        <path d="M26 46 V16 h28 V46" fill="none" stroke="#46536e" strokeWidth="9" />
        {[24, 32, 40].map((y) => <g key={y} stroke="#c97b1e" strokeWidth="3.4"><path d={`M19 ${y} h14`} /><path d={`M47 ${y} h14`} /></g>)}
        <rect x="30" y="48" width="20" height="5" rx="2" fill="none" stroke="#8a8d91" strokeWidth="2.4" /></>);
      return (<>
        {[20, 30, 40].map((x) => <ellipse key={x} cx={x} cy="31" rx="7" ry="15" fill="none" stroke="#c97b1e" strokeWidth="4.5" />)}
        <rect x="12" y="18" width="36" height="26" rx="4" fill="none" stroke="#7c2d12" strokeWidth="2.4" />
        <path d="M50 31 H72" stroke="#8a8d91" strokeWidth="6" strokeLinecap="round" />
        <text x="30" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{variant ?? "5V"}</text>
      </>);
    }
    case "relay": {
      const n = type === "relay_4channel" ? 4 : type === "relay_2channel" ? 2 : 1;
      return (<>
        <Pcb type={type} variant={variant} />
        {Array.from({ length: n }, (_, i) => {
          const bw = n === 1 ? 28 : n === 2 ? 20 : 13;
          const x = 40 - (n * (bw + 3)) / 2 + i * (bw + 3);
          return (<g key={i}>
            <rect x={x} y="16" width={bw} height="24" rx="3" fill="#1450a0" stroke="#0d3570" strokeWidth="1.6" />
            <rect x={x + 3} y="20" width={bw - 6} height="7" fill="#ffffff" opacity="0.88" />
          </g>);
        })}
        <rect x="52" y="38" width="18" height="10" rx="2" fill="#14666b" />
      </>);
    }
    case "battery_pack": case "aa_pack": case "nine_volt": case "lipo": {
      if (shape === "aa_pack") {
        const cells = v.includes("2×") ? 2 : v.includes("6×") ? 6 : 4;
        return (<>
          <rect x="12" y="20" width="56" height="26" rx="5" fill="#232833" />
          {Array.from({ length: cells }, (_, i) => {
            const cw = 52 / cells;
            const x = 14 + i * cw;
            return (<g key={i}>
              <rect x={x} y="23" width={cw - 2} height="20" rx="4" fill={i % 2 ? "#c9a227" : "#7a1e2b"} />
              <rect x={x} y="23" width={cw - 2} height="7" rx="3" fill="#232833" />
            </g>);
          })}
          <path d="M68 27 h8 M68 39 h8" stroke="#d32f2f" strokeWidth="3.4" />
          <text x="40" y="55" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "4×AA · 6V"}</text>
        </>);
      }
      if (shape === "nine_volt") return (<>
        <rect x="26" y="16" width="28" height="34" rx="4" fill="#232833" />
        <rect x="26" y="16" width="28" height="12" rx="4" fill="#c9a227" />
        <circle cx="34" cy="13" r="4.4" fill="#c8ccd4" stroke="#6b7280" strokeWidth="1.6" />
        <circle cx="47" cy="13" r="3.2" fill="#c8ccd4" stroke="#6b7280" strokeWidth="1.6" />
        <text x="40" y="43" textAnchor="middle" fontSize="13" fontWeight="800" fill="#ffd60a">9V</text>
        <text x="31" y="24" fontSize="8" fontWeight="800" fill="#232833">+</text>
      </>);
      if (shape === "lipo") return (<>
        <rect x="14" y="18" width="48" height="30" rx="7" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <rect x="20" y="24" width="36" height="18" rx="3" fill="#7a1e2b" />
        <text x="38" y="37" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ffe9a8">LiPo 3.7V</text>
        <path d="M62 28 q10 -2 12 -10 M62 38 q10 2 12 8" stroke="#d32f2f" strokeWidth="3" fill="none" />
        <text x="38" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "500mAh"}</text>
      </>);
      return (<>
        <rect x="14" y="17" width="50" height="30" rx="5" fill="#232833" />
        <rect x="14" y="17" width="50" height="10" rx="5" fill="#c9a227" />
        <path d="M40 26 l-6 11 h6 l-4 8 12 -13 h-7 l4 -6 Z" fill="#ffd60a" />
        <path d="M64 26 h9 M64 38 h9" stroke="#d32f2f" strokeWidth="3.4" />
        <text x="39" y="56" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">{variant ?? "5V"}</text>
      </>);
    }
    case "solar": {
      const big = v.includes("12v");
      return (<>
        <rect x={big ? 6 : 12} y="15" width={big ? 68 : 56} height="34" rx="3" fill="#102a5c" />
        {[0.25, 0.5, 0.75].map((f) => {
          const x = (big ? 6 : 12) + f * (big ? 68 : 56);
          return <path key={f} d={`M${x} 15 V49`} stroke="#b4d2ff" strokeWidth="2.2" />;
        })}
        <path d={`M${big ? 6 : 12} 32 H${big ? 74 : 68}`} stroke="#b4d2ff" strokeWidth="2.2" />
        <circle cx="68" cy="10" r="6" fill="#ffd60a" />
        <text x="40" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{variant ?? "5V 1W"}</text>
      </>);
    }
    case "ultrasonic": {
      if (type === "ultrasonic_jsnsr04t") return (<>
        <rect x="8" y="22" width="30" height="18" rx="3" fill="#1450a0" />
        <path d="M38 31 q12 0 14 -8" stroke="#232833" strokeWidth="3.4" fill="none" />
        <circle cx="60" cy="20" r="12" fill="#232833" />
        <circle cx="60" cy="20" r="7" fill="#39415a" />
        <text x="40" y="54" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">JSN-SR04T waterproof</text></>);
      return (<>
        <rect x="10" y="19" width="60" height="27" rx="4" fill={c} />
        <circle cx="27" cy="32" r="10.5" fill="#c8ccd4" stroke="#6b7280" strokeWidth="2" />
        <circle cx="27" cy="32" r="5.5" fill="#5a6270" />
        <circle cx="53" cy="32" r="10.5" fill="#c8ccd4" stroke="#6b7280" strokeWidth="2" />
        <circle cx="53" cy="32" r="5.5" fill="#5a6270" />
        <text x="40" y="55" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
      </>);
    }
    case "pir_dome": {
      const mini = type === "pir_hcsr505";
      return (<>
        <Pcb type={type} variant={variant} />
        <path d={`M ${40 - (mini ? 12 : 17)} 42 a ${mini ? 12 : 17} ${mini ? 13 : 18} 0 0 1 ${mini ? 24 : 34} 0 Z`}
          fill="#f2f0e9" stroke="#d8d2c0" strokeWidth="2" />
        <path d="M40 25 V42 M31 30 L36 42 M49 30 L44 42" stroke="#d8d2c0" strokeWidth="2" fill="none" />
      </>);
    }
    case "gas_can": {
      if (type === "co2_sensor") return (<>
        <rect x="26" y="12" width="28" height="36" rx="10" fill="#c9a227" stroke="#8a6d1a" strokeWidth="2" />
        <rect x="32" y="7" width="16" height="8" rx="3" fill="#8a6d1a" />
        <text x="40" y="34" textAnchor="middle" fontSize="10" fontWeight="800" fill="#17233b">CO₂</text>
        <text x="40" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">MH-Z19 sim</text></>);
      if (type === "pm25_pms5003" || type === "dust_sensor") return (<>
        <rect x="16" y="14" width="48" height="34" rx="5" fill="#39415a" />
        <circle cx="34" cy="31" r="11" fill="#101418" />
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="34" cy="24" rx="3.4" ry="6" fill="#8a8d91" transform={`rotate(${a} 34 31)`} />
        ))}
        <circle cx="56" cy="24" r="4" fill="#7ee2ff" />
        <text x="40" y="56" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{shortCode(type)}</text></>);
      const band = type === "mq2_gas" ? "#d32f2f" : type === "mq135_air" ? "#2456c8" : type === "alcohol_mq3" ? "#7b3fa0" : "#1e7a46";
      return (<>
        <Pcb type={type} variant={variant} />
        <rect x="28" y="9" width="24" height="31" rx="7" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        {[17, 24, 31].map((y) => <path key={y} d={`M28 ${y} H52`} stroke="#5a6270" strokeWidth="2.4" />)}
        <rect x="28" y="34" width="24" height="6" fill={band} />
        <text x="40" y="55" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
      </>);
    }
    case "probe": {
      if (type === "soil_moisture" || type === "capacitive_soil_v2") return (<>
        <rect x="18" y="10" width="44" height="16" rx="3" fill={c} />
        <text x="40" y="21" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#ffffff">{shortCode(type)}</text>
        {type === "soil_moisture" ? (<>
          <path d="M30 26 V50 M38 26 V54 M46 26 V50" stroke="#d4a017" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 34 h24 M26 42 h24" stroke="#17233b" strokeWidth="2.4" />
        </>) : (<>
          <path d="M32 26 h16 l-3 26 h-10 Z" fill="#232833" stroke="#d4a017" strokeWidth="2" />
          <path d="M36 32 v14 M44 32 v14" stroke="#d4a017" strokeWidth="2.6" />
        </>)}
      </>);
      if (type === "water_level") return (<>
        <rect x="24" y="8" width="32" height="42" rx="4" fill="#1450a0" />
        {[16, 24, 32, 40].map((y) => <path key={y} d={`M29 ${y} h22`} stroke="#d4a017" strokeWidth="3.4" />)}
        <path d="M24 44 q8 -5 16 0 q8 5 16 0" stroke="#5db9ff" strokeWidth="3.4" fill="none" />
      </>);
      if (type === "thermocouple_max6675") return (<><Pcb type={type} variant={variant} />
        <path d="M54 30 q14 2 16 14" stroke="#7a1e2b" strokeWidth="3.4" fill="none" />
        <path d="M54 38 q12 4 12 12" stroke="#39415a" strokeWidth="3.4" fill="none" />
        <circle cx="71" cy="47" r="4" fill="#c8ccd4" /></>);
      return (<>
        <path d="M14 44 q22 8 34 -4" stroke="#232833" strokeWidth="3.6" fill="none" />
        <rect x="44" y="26" width="30" height="13" rx="6.5" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" transform="rotate(-18 59 32)" />
        <rect x="42" y="30" width="10" height="9" rx="2" fill="#232833" transform="rotate(-18 47 34)" />
        <text x="34" y="20" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">DS18B20 probe</text>
      </>);
    }
    case "rain_plate":
      return (<>
        <rect x="16" y="14" width="48" height="34" rx="4" fill="#17233b" />
        {[22, 30, 38].map((y) => <path key={y} d={`M22 ${y} h36`} stroke="#c9a227" strokeWidth="3.4" />)}
        <path d="M28 5 l-3 6 M44 5 l-3 6 M60 5 l-3 6" stroke="#5db9ff" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "flex_strip": {
      if (type === "force_sensor_fsr") return (<>
        <circle cx="32" cy="28" r="16" fill="#46536e" />
        <circle cx="32" cy="28" r="10" fill="#c8ccd4" />
        <path d="M44 38 L68 48" stroke="#c8ccd4" strokeWidth="7" strokeLinecap="round" />
        <text x="32" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">FSR force</text></>);
      if (type === "gsr_sensor") return (<>
        <circle cx="26" cy="26" r="11" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <circle cx="54" cy="26" r="11" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <path d="M26 37 q0 12 14 12 q14 0 14 -12" stroke="#14666b" strokeWidth="3.4" fill="none" />
        <text x="40" y="58" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">GSR finger pads</text></>);
      return (<>
        <path d="M12 42 Q40 6 68 38" fill="none" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
        <path d="M12 42 Q40 6 68 38" fill="none" stroke="#b45309" strokeWidth="3" strokeDasharray="5 4" />
        <text x="40" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">FLEX bend</text>
      </>);
    }
    case "load_bar":
      return (<>
        <rect x="7" y="23" width="52" height="16" rx="4" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <circle cx="33" cy="31" r="6" fill="#5a6270" />
        <circle cx="14" cy="31" r="3" fill="#39415a" /><circle cx="52" cy="31" r="3" fill="#39415a" />
        <rect x="60" y="18" width="15" height="26" rx="3" fill="#14666b" />
        <text x="40" y="55" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">LOAD CELL + HX711</text>
      </>);
    case "wind_cups":
      return (<>
        <path d="M40 55 V27" stroke="#8a8d91" strokeWidth="4" />
        <rect x="32" y="48" width="16" height="8" rx="2" fill="#39415a" />
        {[0, 120, 240].map((a) => (
          <g key={a} transform={`rotate(${a} 40 25)`}>
            <path d="M40 25 H57" stroke="#8a8d91" strokeWidth="3" />
            <path d="M57 16 a9 9 0 0 1 0 18 Z" fill="#f2f0e9" stroke="#d8d2c0" strokeWidth="2" />
          </g>
        ))}
      </>);
    case "lidar":
      return (<>
        <rect x="26" y="15" width="28" height="32" rx="7" fill="#39415a" />
        <rect x="26" y="15" width="28" height="10" rx="5" fill="#d32f2f" />
        <rect x="35" y="31" width="10" height="9" rx="2" fill="#5db9ff" />
        <path d="M58 32 h14 M60 23 l12 -6 M60 41 l12 6" stroke="#5db9ff" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "camera":
      return (<><Pcb type={type} variant={variant} />
        <circle cx="40" cy="29" r="13" fill="#17233b" stroke="#c8ccd4" strokeWidth="2.4" />
        <circle cx="40" cy="29" r="7" fill="#3a6ad9" />
        <circle cx="37" cy="26" r="2.4" fill="#ffffff" /></>);
    case "fingerprint":
      return (<>
        <rect x="26" y="7" width="28" height="44" rx="6" fill="#232833" />
        {[10, 7, 4].map((r) => <circle key={r} cx="40" cy="27" r={r} fill="none" stroke="#5db9ff" strokeWidth="2.2" />)}
        <circle cx="40" cy="45" r="2.6" fill="#22e06c" />
      </>);
    case "rfid_plate":
      return (<><Pcb type={type} variant={variant} />
        {[13, 9, 5].map((r) => <rect key={r} x={32 - r} y={30 - r * 0.72} width={r * 2} height={r * 1.44} rx="4" fill="none" stroke="#d4a017" strokeWidth="2.4" />)}
        <rect x="50" y="19" width="21" height="14" rx="2" fill="#f2f0e9" stroke="#d8d2c0" transform="rotate(14 60 26)" /></>);
    case "antenna": case "gps_patch": {
      if (shape === "gps_patch") return (<><Pcb type={type} variant={variant} />
        <rect x="26" y="17" width="25" height="21" rx="3" fill="#e8e2d0" stroke="#c9a227" strokeWidth="3" />
        <circle cx="60" cy="40" r="6" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="1.6" />
        <text x="38" y="31" textAnchor="middle" fontSize="7" fontWeight="800" fill="#8a6d1a">GPS</text></>);
      if (type === "wifi_esp01") return (<>
        <rect x="22" y="12" width="36" height="34" rx="4" fill="#17191d" />
        <path d="M26 38 l8 -8 l-6 0 l8 -8 l-6 0 l8 -8" fill="none" stroke="#d4a017" strokeWidth="2.6" />
        <rect x="44" y="26" width="11" height="16" rx="2" fill="#39415a" />
        {[30, 38, 46, 54].map((x) => <path key={x} d={`M${x} 46 V54`} stroke="#d4a017" strokeWidth="2.6" />)}
        <text x="40" y="10" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#46536e">ESP-01</text></>);
      if (type === "gsm_module") return (<><Pcb type={type} variant={variant} />
        <rect x="24" y="18" width="30" height="22" rx="3" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <rect x="58" y="20" width="13" height="18" rx="2" fill="#f5c518" stroke="#8a6d1a" strokeWidth="1.6" />
        <text x="64" y="32" textAnchor="middle" fontSize="6" fontWeight="800" fill="#39415a">SIM</text></>);
      if (type === "nrf24l01_radio") return (<>
        <rect x="14" y="18" width="52" height="26" rx="4" fill="#1e7a46" />
        <rect x="22" y="24" width="20" height="14" rx="2" fill="#101418" />
        <path d="M48 38 l10 -12 l-7 0 l10 -10" fill="none" stroke="#d4a017" strokeWidth="2.6" />
        <text x="40" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">nRF24L01</text></>);
      return (<><Pcb type={type} variant={variant} />
        <rect x="24" y="19" width="28" height="20" rx="3" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <path d="M56 34 L69 9" stroke="#232833" strokeWidth="4.4" strokeLinecap="round" />
        <circle cx="69" cy="9" r="4" fill="#d32f2f" />
        <path d="M14 15 a10 10 0 0 1 12 0" stroke="#5db9ff" strokeWidth="3" fill="none" strokeLinecap="round" /></>);
    }
    case "smartphone":
      return (<>
        <rect x="28" y="4" width="24" height="50" rx="5" fill="#232833" />
        <rect x="31" y="9" width="18" height="36" rx="2" fill="#102a5c" />
        <rect x="34" y="14" width="12" height="7" rx="2" fill="#22e06c" />
        <rect x="34" y="25" width="12" height="7" rx="2" fill="#5db9ff" />
        <rect x="34" y="36" width="12" height="7" rx="2" fill="#ff9db1" />
      </>);
    case "lcd": case "oled": case "tft": case "epaper": {
      const rows = type === "lcd_20x4" ? 4 : type.startsWith("lcd") ? 2 : 3;
      const screen = shape === "oled" ? "#05070a" : shape === "epaper" ? "#f2f0e9"
        : shape === "tft" ? (type === "tft_st7735" ? "#14666b" : "#7a1e2b")
        : v.includes("green") ? "#2e7d5b" : "#1d4e89";
      const ink = shape === "oled" ? "#f4f8ff" : shape === "epaper" ? "#171717" : "#ffffff";
      // OLED module truth: blue PCB, header holes on top, black glass.
      if (shape === "oled") return (<>
        <rect x="7" y="11" width="66" height="40" rx="4" fill="#14418f" stroke="#0b2a5e" strokeWidth="1.6" />
        {[24, 35, 46, 57].map((x) => (
          <g key={x}><circle cx={x} cy="16.5" r="2.6" fill="#d4a017" /><circle cx={x} cy="16.5" r="1.3" fill="#101418" /></g>
        ))}
        <rect x="13" y="21" width="54" height="25" rx="2" fill={screen} stroke="#2a3444" strokeWidth="1.4" />
        <path d="M18 28 h30 M18 35 h42 M18 42 h24" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeDasharray="2.4 1.6" />
        <text x="40" y="57" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
      </>);
      return (<>
        <rect x="7" y="13" width="66" height="36" rx="4" fill={c} />
        <rect x="12" y="18" width="56" height="26" rx="2" fill={screen} stroke="#101418" strokeWidth="1.6" />
        {Array.from({ length: rows }, (_, i) => (
          <path key={i} d={`M17 ${25 + i * (18 / Math.max(1, rows - 1 || 1))} h${i % 2 ? 26 : 38}`}
            stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
        ))}
        {shape === "epaper" && v.includes("red") && <rect x="52" y="18" width="16" height="8" fill="#d32f2f" />}
        <text x="40" y="56" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{shortCode(type)}</text>
      </>);
    }
    case "seven_seg": {
      const digits = type === "seven_seg_4digit" ? "8.8.8.8" : "8.";
      const col = v.includes("green") ? "#22e06c" : v.includes("blue") ? "#5db9ff" : "#ff2d20";
      return (<>
        <rect x={type === "seven_seg_4digit" ? 8 : 22} y="14" width={type === "seven_seg_4digit" ? 64 : 36} height="34" rx="4" fill="#14060a" />
        <text x="40" y="41" textAnchor="middle" fontSize={type === "seven_seg_4digit" ? 21 : 27} fontWeight="700"
          fill={col} fontFamily="ui-monospace, monospace">{digits}</text>
      </>);
    }
    case "dot_matrix": case "led_matrix": {
      if (shape === "dot_matrix") {
        const mods = v.includes("8") ? 8 : 4;
        return (<>
          {Array.from({ length: Math.min(4, mods) }, (_, m) => (
            <g key={m}>
              <rect x={8 + m * 16.5} y="16" width="15" height="28" rx="2" fill="#1c2027" />
              {[0, 1, 2, 3].map((r) => [0, 1, 2].map((col) => (
                <circle key={`${r}-${col}`} cx={12 + m * 16.5 + col * 4.4} cy={21 + r * 6} r="1.7"
                  fill={(r + col + m) % 3 === 0 ? "#ff2d20" : "#3a2028"} />
              )))}
            </g>
          ))}
          <text x="40" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">MAX7219 ×{mods}</text>
        </>);
      }
      const col = v.includes("green") ? "#22e06c" : v.includes("blue") ? "#5db9ff" : "#ff2d20";
      return (<>
        <rect x="20" y="9" width="40" height="40" rx="4" fill="#1c2027" />
        {[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((cc) => (
          <circle key={`${r}-${cc}`} cx={27 + cc * 6.6} cy={16 + r * 6.6} r="2.3"
            fill={(r + cc) % 3 === 0 ? col : "#3a2028"} />
        )))}
      </>);
    }
    case "led_bar": case "led_strip": {
      if (shape === "led_bar") {
        const cols = v.includes("green") ? Array(10).fill("#22e06c")
          : v.includes("yellow") ? Array(10).fill("#f5c518")
          : v.includes("mixed") ? ["#22e06c", "#22e06c", "#22e06c", "#22e06c", "#f5c518", "#f5c518", "#ef7d1a", "#ef7d1a", "#ff2d20", "#ff2d20"]
          : Array(10).fill("#ff2d20");
        return (<>
          <rect x="8" y="22" width="64" height="17" rx="3" fill="#17233b" />
          {cols.map((col, i) => <rect key={i} x={11 + i * 6.1} y="25" width="4.6" height="11" rx="1.4" fill={col} />)}
          <text x="40" y="52" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">BAR ×10</text>
        </>);
      }
      // Count-the-dots: Stick is exactly 8 squares; SK6812 strip
      // draws its selected pixel count (10/20/30).
      const n = type === "neopixel_strip" ? 8
        : v.includes("30") ? 30 : v.includes("20") ? 20 : 10;
      return (<>
        <rect x="6" y="24" width="68" height="14" rx="4" fill={type === "led_strip_sk6812" ? "#f2f0e9" : "#17233b"} stroke="#d8d2c0" />
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={10 + i * (60 / n)} y="27.5" width={44 / n} height="7" rx="1.6"
            fill={["#ff2d20", "#ef7d1a", "#f5c518", "#22e06c", "#5db9ff", "#7b3fa0"][i % 6]} />
        ))}
        <text x="40" y="52" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{type === "neopixel_strip" ? "STICK ×8" : `STRIP ×${n}`}</text>
      </>);
    }
    case "led_ring": {
      // Count-the-dots: Ring 12 is fixed; the larger ring defaults
      // to 24 pixels with a 16-pixel variant.
      const shown = type === "led_ring_16" ? (parseInt(v, 10) || 24) : 12;
      const R = shown === 24 ? 23 : shown === 16 ? 21 : 17.4;
      return (<>
        <circle cx="40" cy="30" r={R} fill="none" stroke="#f2f0e9" strokeWidth="8" />
        {Array.from({ length: shown }, (_, i) => {
          const a = (i / shown) * Math.PI * 2 - Math.PI / 2;
          return <rect key={i} x={40 + Math.cos(a) * R - 2.6} y={30 + Math.sin(a) * R - 2.6} width="5.2" height="5.2" rx="1.2"
            fill={["#ff2d20", "#f5c518", "#22e06c", "#5db9ff", "#7b3fa0", "#ef7d1a"][i % 6]} />;
        })}
        <text x="40" y="34" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">×{shown}</text>
      </>);
    }
    case "traffic":
      return (<>
        <rect x="29" y="5" width="22" height="48" rx="5" fill="#232833" />
        <circle cx="40" cy="15" r="6.4" fill="#ff2d20" />
        <circle cx="40" cy="29" r="6.4" fill="#f5c518" />
        <circle cx="40" cy="43" r="6.4" fill="#22e06c" />
      </>);
    case "laser":
      return (<><Pcb type={type} variant={variant} />
        <rect x="28" y="24" width="26" height="11" rx="5" fill="#c9a227" stroke="#8a6d1a" strokeWidth="1.6" />
        <path d="M54 29 H78" stroke={v.includes("green") ? "#22e06c" : "#ff2d20"} strokeWidth="3" strokeLinecap="round" />
        <circle cx="54" cy="29" r="3.4" fill={v.includes("green") ? "#22e06c" : "#ff2d20"} /></>);
    case "sd_module": case "dfplayer":
      return (<><Pcb type={type} variant={variant} />
        <rect x="25" y="17" width="29" height="23" rx="3" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="1.8" />
        <rect x="30" y="22" width="19" height="13" rx="2" fill="#232833" />
        <text x="39" y="32" textAnchor="middle" fontSize="5.5" fontWeight="800" fill="#ffe9a8">microSD</text>
        {shape === "dfplayer" && <text x="62" y="30" fontSize="11" fill="#39415a">♪</text>}</>);
    case "rtc_coin":
      return (<><Pcb type={type} variant={variant} />
        <circle cx="32" cy="30" r="12" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <circle cx="32" cy="30" r="8" fill="#e8ecf4" />
        <path d="M32 30 V24 M32 30 L37 33" stroke="#39415a" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="50" y="22" width="16" height="12" rx="2" fill="#101418" /></>);
    case "peltier":
      return (<>
        <rect x="20" y="13" width="20" height="34" rx="3" fill="#5db9ff" stroke="#8a8d91" strokeWidth="2" />
        <rect x="40" y="13" width="20" height="34" rx="3" fill="#ff8a80" stroke="#8a8d91" strokeWidth="2" />
        <text x="30" y="35" textAnchor="middle" fontSize="13" fill="#ffffff">❄</text>
        <text x="50" y="35" textAnchor="middle" fontSize="13" fill="#ffffff">♨</text>
        <path d="M60 24 h12 M60 38 h12" stroke="#d32f2f" strokeWidth="3.4" />
      </>);
    case "vibration_coin":
      return v.includes("cylinder") ? (<>
        <rect x="16" y="22" width="42" height="17" rx="8" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <path d="M58 26 q10 -4 13 -12 M58 36 q10 4 13 12" stroke="#5db9ff" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>) : (<>
        <circle cx="34" cy="31" r="17" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        <circle cx="34" cy="31" r="10" fill="#8a8d91" />
        <path d="M50 24 q14 -2 18 -12 M50 38 q14 2 18 12" stroke="#5db9ff" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>);
    case "heatsink_module": case "esc": {
      if (shape === "esc") return (<>
        <rect x="12" y="20" width="52" height="22" rx="5" fill="#232833" />
        <rect x="16" y="24" width="44" height="9" rx="3" fill="#7a1e2b" />
        <text x="38" y="31" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ffffff">{variant ?? "30A"} ESC</text>
        <path d="M64 25 h12 M64 31 h12 M64 37 h12" stroke="#d32f2f" strokeWidth="3" />
        <path d="M12 27 H2 M12 36 H2" stroke="#39415a" strokeWidth="3" /></>);
      const fins = type === "motor_driver_a4988" ? 3 : type === "motor_driver_tb6612" ? 4 : 6;
      return (<><Pcb type={type} variant={variant} />
        {Array.from({ length: fins }, (_, i) => (
          <rect key={i} x={22 + i * 6} y="8" width="4" height="25" rx="1.6" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="1.2" />
        ))}
        <rect x="18" y="32" width="42" height="7" fill="#8a8d91" />
        <rect x="52" y="36" width="18" height="11" rx="2" fill="#14666b" />
        {type === "motor_driver_a4988" && <circle cx="62" cy="22" r="6" fill="#c8ccd4" stroke="#39415a" strokeWidth="2" />}</>);
    }
    case "terminal_module": case "converter": case "charger": case "usb_module": {
      if (shape === "converter") return (<><Pcb type={type} variant={variant} />
        {type === "buck_lm2596" ? (<>
          <circle cx="32" cy="29" r="12" fill="none" stroke="#2e7d5b" strokeWidth="7" />
          <rect x="50" y="20" width="15" height="15" rx="3" fill="#2456c8" />
          <circle cx="57" cy="27" r="4.4" fill="#c8ccd4" />
        </>) : (<>
          <rect x="22" y="19" width="20" height="20" rx="4" fill="#39415a" />
          <path d="M26 29 h12 M32 23 v12" stroke="#c97b1e" strokeWidth="3.4" />
          <circle cx="56" cy="29" r="10" fill="#17233b" />
          <rect x="53" y="21" width="6" height="16" fill="#e8ecf4" />
        </>)}
        <text x="40" y="55" textAnchor="middle" fontSize="7" fontWeight="800" fill="#46536e">{shortCode(type)}</text></>);
      if (shape === "charger") return (<><Pcb type={type} variant={variant} />
        <rect x="16" y="22" width="20" height="13" rx="4" fill="#c8ccd4" stroke="#6b7280" strokeWidth="1.8" />
        <circle cx="52" cy="26" r="3.6" fill="#ff2d20" />
        <circle cx="62" cy="26" r="3.6" fill="#22e06c" />
        <rect x="46" y="34" width="20" height="10" rx="2" fill="#14666b" /></>);
      if (shape === "usb_module") return (<><Pcb type={type} variant={variant} />
        <rect x="22" y="21" width="26" height="15" rx="7" fill="#c8ccd4" stroke="#6b7280" strokeWidth="1.8" />
        <rect x="28" y="26" width="14" height="5" rx="2.5" fill="#39415a" />
        <rect x="54" y="34" width="16" height="10" rx="2" fill="#14666b" /></>);
      return (<><Pcb type={type} variant={variant} />
        {type === "pca9685_servo_driver" ? (<>
          {[0, 1].map((row) => [20, 30, 40, 50, 60].map((x) => (
            <rect key={`${row}-${x}`} x={x} y={18 + row * 12} width="5" height="8" fill="#14181f" />
          )))}
        </>) : (<>
          <rect x="44" y="33" width="24" height="13" rx="2" fill="#14666b" />
          {[50, 58, 66].map((x) => <circle key={x} cx={x} cy="39" r="2.6" fill="#c8ccd4" />)}
        </>)}
      </>);
    }
    case "dht_box": {
      const white = type === "temp_humidity" || v.includes("dht22");
      return (<>
        <rect x="27" y="8" width="26" height="37" rx="4" fill={white ? "#f2f0e9" : "#5db9ff"} stroke="#8a8d91" strokeWidth="1.8" />
        {[16, 24, 32].map((y) => <path key={y} d={`M33 ${y} h14`} stroke="#102a5c" strokeWidth="3" strokeLinecap="round" />)}
        <path d="M34 45 V54 M40 45 V54 M46 45 V54" stroke="#8a8d91" strokeWidth="2.6" />
        <text x="40" y="42" textAnchor="middle" fontSize="6" fontWeight="800" fill="#102a5c">{white ? "DHT22" : "DHT11"}</text>
      </>);
    }
    case "mic_capsule":
      return (<><Pcb type={type} variant={variant} />
        <rect x="24" y="16" width="17" height="24" rx="8" fill="#c8ccd4" stroke="#8a8d91" strokeWidth="2" />
        {[22, 28, 34].map((y) => <path key={y} d={`M26 ${y} h13`} stroke="#5a6270" strokeWidth="2" />)}
        {type === "sound_ky038" && (<><circle cx="56" cy="24" r="6" fill="#2456c8" /><circle cx="56" cy="38" r="3" fill="#ff2d20" /></>)}
      </>);
    case "touch_pad": {
      if (type === "pulse_sensor" || type === "max30102_spo2") return (<>
        <circle cx="40" cy="30" r="18" fill="#17233b" />
        <text x="40" y="38" textAnchor="middle" fontSize="19" fill="#ff5a76">♥</text>
        <circle cx="28" cy="44" r="3.4" fill="#22e06c" />
        <circle cx="52" cy="44" r="3.4" fill="#ff2d20" /></>);
      if (type === "ecg_ad8232") return (<><Pcb type={type} variant={variant} />
        <path d="M16 32 h10 l4 -10 l6 18 l4 -8 h24" fill="none" stroke="#ff5a76" strokeWidth="3" strokeLinejoin="round" /></>);
      return (<><Pcb type={type} variant={variant} />
        <circle cx="40" cy="30" r="13" fill="#c9a227" stroke="#102a5c" strokeWidth="2" />
        <circle cx="40" cy="30" r="8" fill="none" stroke="#102a5c" strokeWidth="2.2" />
        <text x="40" y="35" textAnchor="middle" fontSize="11">☝</text></>);
    }
    case "limit_arm":
      return (<>
        <rect x="12" y="30" width="36" height="17" rx="4" fill="#232833" />
        <path d="M44 32 L68 15" stroke="#c8ccd4" strokeWidth="5" strokeLinecap="round" />
        {type === "limit_switch" && !v.includes("straight")
          ? <circle cx="69" cy="14" r="6" fill="#d32f2f" />
          : <circle cx="69" cy="14" r="3" fill="#8a8d91" />}
        {[20, 32, 44].map((x) => <path key={x} d={`M${x} 47 V54`} stroke="#8a8d91" strokeWidth="2.4" />)}
      </>);
    case "float_ball":
      return (<>
        <path d="M40 54 V14" stroke="#8a8d91" strokeWidth="4" />
        <ellipse cx={v.includes("horizontal") ? 48 : 40} cy="38" rx={v.includes("horizontal") ? 20 : 17} ry="13" fill="#f2f0e9" stroke="#d8d2c0" strokeWidth="2" />
        <rect x="33" y="8" width="14" height="10" rx="3" fill="#2456c8" />
        <path d="M12 50 q8 -5 16 0 q8 5 16 0 q8 -5 16 0" stroke="#5db9ff" strokeWidth="3" fill="none" />
      </>);
    case "door_contact":
      return (<>
        <rect x="7" y="24" width="30" height="15" rx="4" fill="#f2f0e9" stroke="#d8d2c0" strokeWidth="2" />
        <rect x="44" y="24" width="30" height="15" rx="4" fill="#e3ded0" stroke="#d8d2c0" strokeWidth="2" />
        <rect x="38" y="21" width="5" height="21" fill="#d32f2f" />
        <path d="M12 39 q-4 8 -8 10" stroke="#39415a" strokeWidth="2.6" fill="none" />
      </>);
    case "glass_fuse":
      return (<>
        <rect x="18" y="24" width="44" height="14" rx="7" fill="#d8ecf5" opacity="0.8" stroke="#9fd8e8" strokeWidth="1.6" />
        <path d="M20 31 H60" stroke="#8a5a12" strokeWidth="2.6" />
        <rect x="11" y="23" width="11" height="16" rx="3" fill="#c8ccd4" />
        <rect x="58" y="23" width="11" height="16" rx="3" fill="#c8ccd4" />
        <text x="40" y="17" textAnchor="middle" fontSize="8" fontWeight="800" fill="#46536e">{variant ?? "1A"} fuse</text>
      </>);
    default: {
      const meta = COMP_META[type];
      const s = Math.min(72 / meta.w, 50 / meta.d);
      return (
        <g transform={`translate(40 29) scale(${s})`}>
          <ModuleFace type={type} variant={variant} />
        </g>
      );
    }
  }
}

export function PartArt({ type, variant, className, hideText, silhouette, greyscale }: {
  type: CompType; variant?: string; className?: string;
  /** Contact-sheet audit modes: strip printed text / shape-only / grey. */
  hideText?: boolean; silhouette?: boolean; greyscale?: boolean;
}) {
  const filter = silhouette
    ? "grayscale(1) contrast(2.4) brightness(0.32)"
    : greyscale ? "grayscale(1)" : undefined;
  const uid = useFaceId("tile");
  const art = shapeArt(type, variant);
  // Audit modes stay shape-only: no sheen/shadow decoration there.
  const lit = !silhouette && !greyscale;
  return (
    <svg viewBox="0 0 80 58" className={`${className ?? ""}${hideText ? " part-art-text-off" : ""}`}
      style={filter ? { filter } : undefined}
      aria-hidden="true" focusable="false"
      data-part-art={type}>
      <defs>
        <radialGradient id={`${uid}-bg`} cx="0.38" cy="0.3" r="0.95">
          <stop offset="0%" stopColor="#fffef8" />
          <stop offset="62%" stopColor="#fff8e7" />
          <stop offset="100%" stopColor="#f3e7c8" />
        </radialGradient>
        <radialGradient id={`${uid}-shadow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#241c0c" stopOpacity="0.34" />
          <stop offset="62%" stopColor="#241c0c" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#241c0c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="34%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="58%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#1a1408" stopOpacity="0.14" />
        </linearGradient>
        <filter id={`${uid}-alpha`} x="-5%" y="-5%" width="110%" height="110%">
          <feColorMatrix type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" />
        </filter>
        <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="80" height="58">
          <g filter={`url(#${uid}-alpha)`}>{art}</g>
        </mask>
      </defs>
      <rect x="1" y="1" width="78" height="56" rx="9" fill={`url(#${uid}-bg)`} />
      {lit && <ellipse cx="41.5" cy="50.5" rx="30" ry="5.2" fill={`url(#${uid}-shadow)`} pointerEvents="none" />}
      {art}
      {lit && (
        <rect x="0" y="0" width="80" height="58" fill={`url(#${uid}-sheen)`}
          mask={`url(#${uid}-mask)`} pointerEvents="none" />
      )}
    </svg>
  );
}
