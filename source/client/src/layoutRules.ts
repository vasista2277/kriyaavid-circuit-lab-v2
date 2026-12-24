// KRIYAAVID Circuit Lab — layout contract (2026-12-20 crop fix).
// One source of truth for panel docking, grid columns, label clamps
// and tile geometry, shared by App.tsx and the Layout-1000 lab so the
// tests measure the same numbers the UI ships. Original clean-room
// code. Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

/** Right Sketch/Serial/Checks panel: docked in the app grid at
 *  >=1024px (bench shrinks, panel reserves real space), a full sheet
 *  below that. Never half-cropped, never a partial translate. */
export const PANEL_DOCK_MIN_W = 1024;
export type PanelMode = "docked" | "sheet";
export function panelMode(viewportW: number): PanelMode {
  return viewportW >= PANEL_DOCK_MIN_W ? "docked" : "sheet";
}

/** Bench-dominant (2026-12-20): ONE right slot — Mentor XOR tabs XOR
 *  Inspector (benchDominant.ts). Slot clamp(300px,22vw,360px) docked,
 *  palette 224px (clamp 200–300). Palette+slot coexist only >=1280px;
 *  at 1440 bench = 1440-24-16-224-317 = 859px = 59.6% (>=58% floor);
 *  at 1024 one panel: bench >=64%; projector 1280 slot-only >=72%. */
export function panelWidthPx(viewportW: number): number {
  if (viewportW < PANEL_DOCK_MIN_W) return Math.min(420, viewportW);
  return Math.max(300, Math.min(360, Math.round(viewportW * 0.22)));
}

export function paletteWidthPx(viewportW: number): number {
  return viewportW < PANEL_DOCK_MIN_W ? viewportW : 224;
}
/** Mentor occupies the same single right slot as the tabs panel. */
export function mentorWidthPx(viewportW: number): number {
  return panelWidthPx(viewportW);
}

export interface GridState { palette: boolean; mentor: boolean; panel: boolean }

/** Bench width left after docked columns + gaps (8px) + page padding
 *  (24px). Below the dock breakpoint the panel is a sheet, so it
 *  reserves nothing and the bench keeps the full width. */
export function benchWidthPx(viewportW: number, s: GridState): number {
  if (viewportW < PANEL_DOCK_MIN_W) return viewportW - 16;
  let used = 24;
  let cols = 1;
  if (s.palette) { used += paletteWidthPx(viewportW); cols += 1; }
  else if (viewportW >= 1440) { used += 52; cols += 1; } // Parts rail
  // Mentor and panel are the SAME right slot: counted once even if a
  // legacy caller passes both (the state machine makes that combo
  // unrepresentable in the UI).
  if (s.mentor || s.panel) { used += panelWidthPx(viewportW); cols += 1; }
  used += (cols - 1) * 8;
  return viewportW - used;
}

/** Tailwind grid-template-columns for the app grid. Bench is always
 *  minmax(0,1fr) so it shrinks instead of pushing the panel off the
 *  right edge (the 2026-12-20 screenshot crop). */
const GRID_CLASSES: Record<string, string> = {
  // Palette closed: 52px labelled Parts rail only >=1440px (below
  // that the rail would break the 1024/projector bench floors).
  "000": "lg:grid-cols-[minmax(0,1fr)] min-[1440px]:grid-cols-[52px_minmax(0,1fr)]",
  "001": "lg:grid-cols-[minmax(0,1fr)_clamp(300px,22vw,360px)] min-[1440px]:grid-cols-[52px_minmax(0,1fr)_clamp(300px,22vw,360px)]",
  "010": "lg:grid-cols-[minmax(0,1fr)_clamp(300px,22vw,360px)] min-[1440px]:grid-cols-[52px_minmax(0,1fr)_clamp(300px,22vw,360px)]",
  // Mentor+panel both true is unreachable (one slot); grid still safe.
  "011": "lg:grid-cols-[minmax(0,1fr)_clamp(300px,22vw,360px)] min-[1440px]:grid-cols-[52px_minmax(0,1fr)_clamp(300px,22vw,360px)]",
  "100": "lg:grid-cols-[224px_minmax(0,1fr)] xl:grid-cols-[224px_minmax(0,1fr)]",
  "101": "lg:grid-cols-[224px_minmax(0,1fr)_clamp(300px,22vw,360px)] xl:grid-cols-[224px_minmax(0,1fr)_clamp(300px,22vw,360px)]",
  "110": "lg:grid-cols-[224px_minmax(0,1fr)_clamp(300px,22vw,360px)] xl:grid-cols-[224px_minmax(0,1fr)_clamp(300px,22vw,360px)]",
  "111": "lg:grid-cols-[224px_minmax(0,1fr)_clamp(300px,22vw,360px)] xl:grid-cols-[224px_minmax(0,1fr)_clamp(300px,22vw,360px)]",
};

export function appGridClass(s: GridState): string {
  const key = `${s.palette ? 1 : 0}${s.mentor ? 1 : 0}${s.panel ? 1 : 0}`;
  return GRID_CLASSES[key] ?? "lg:grid-cols-[minmax(0,1fr)]";
}

/** Bench title: horizontal, never one letter per line. It keeps a
 *  120px floor, ellipsises past that, and toolbar buttons wrap below
 *  instead of squeezing it to min-content. */
export const TITLE_MIN_W_PX = 120;
export const TITLE_BASIS_PX = 160;

/** Part-name label clamp: <=14 screen px and <= part width + 24px,
 *  whatever the zoom. Returns the font size in bench units. The
 *  label plan's collision boxes assume the old 0.28-unit font, so a
 *  clamped (smaller) label always sits inside its planned box. */
export const NAME_LABEL_MAX_PX = 14;
export const PIN_LABEL_MAX_PX = 12.5;
export function nameLabelFontUnits(
  pxPerUnit: number, partWidthUnits: number, longestLineChars: number,
): number {
  const ppu = Math.max(1, pxPerUnit);
  const byPx = NAME_LABEL_MAX_PX / ppu;
  const widthBudgetPx = partWidthUnits * ppu + 24;
  const byWidth = widthBudgetPx / (Math.max(1, longestLineChars) * 0.62 * ppu);
  return Math.max(0.02, Math.min(0.28, byPx, byWidth));
}
export function pinLabelFontUnits(pxPerUnit: number): number {
  const ppu = Math.max(1, pxPerUnit);
  return Math.max(0.02, Math.min(0.2, PIN_LABEL_MAX_PX / ppu));
}

/** Palette tiles: fixed geometry so rows never ragged-edge. */
export const TILE = {
  // Compact rows (2026-12-20 final polish): >=7 full palette rows at
  // 1440x900. Art 30px, variant select 26px under the name, and the
  // 360/drag side column split into two 33px halves of a 66px tile.
  artH: 30,
  nameLines: 2,
  specLines: 2,
  variantMinH: 26,
  dragMinH: 33,
} as const;

/** Overlay stacking tokens: bench < toolbar < sheet backdrop <
 *  sheet/modal < toast. Closed overlays unmount (pointer-events
 *  none by absence), proven with elementFromPoint in the lab. */
export const Z = {
  bench: 0, toolbar: 40, backdrop: 40, sheet: 50, modal: 50, toast: 60,
} as const;

/** Text-size floors at every size XS/S/Normal/L/XL. */
export const MIN_TARGET_PX = 44;
export const MIN_TEXT_PX = 12;
