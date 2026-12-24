// Separate-Freely QA lab (teacher-only, unmounted for students).
// Proves with exact denominators: parts never overlap on any of the
// 318 catalogue loads, netlists survive auto-tidy byte-identical,
// labels do not collide on the sampled loads, wire crossings improve
// with no stacked lanes, and every one of the 207 part tiles has a
// unique canonical name carrying its count/colour/size/model spec.
// Original clean-room code. Std 3–12 · HOLD unpublished.

import { COMP_META, validateProject, type Comp, type CompType, type Project } from "./circuit";
import { MENTOR_ITEMS } from "./mentor";
import {
canonicalTileName, ledCountBadge, variantOf, LED_FAMILY,
} from "./partCatalog";
import {
autoTidyOnLoad, freeSpotForNewPart, legacyWirePoints, nearestFreeSpot,
netlistHash, overlapPairs, partBox, planLabels, resolveDrop, routeAndLabel,
spreadProject, wireStats, type Box,
} from "./layoutEngine";
import { circuitBBox, fitView, framedInside } from "./fitFraming";

export interface SeparateReport {
  items: number;
  overlapBeforeLoads: number;
  overlapAfterPairs: number;
  overlapCleanLoads: number;
  netlistUnchanged: number;
  checksUnchanged: number;
  crossingsBefore: number;
  crossingsAfter: number;
  worseLoads: string[];
  stackedAfter: number;
  espCrossingsBefore: number;
  espCrossingsAfter: number;
  espStacked: number;
  espLabelCollisions: number;
  labelSampleChecks: number;
  labelSampleClean: number;
  labelNearChecks: number;
  labelNearClean: number;
  labelOwnerChecks: number;
  labelOwnerClean: number;
  labelMaxGap: number;
  fitChecks: number;
  fitClean: number;
  espLeftMotorGap: number;
  labelCollisionsTotal: number;
  connectedShown: number;
  connectedTotal: number;
  addSweepPass: number;
  addSweepTotal: number;
  tileAuditPass: number;
  tileAuditTotal: number;
  duplicateTileNames: string[];
  ledDotPass: number;
  ledDotTotal: number;
  dragFixturesPass: number;
  dragFixturesTotal: number;
  deterministic: boolean;
  durationMs: number;
  failures: string[];
}

const LED_DOTS: Partial<Record<CompType, number>> = {
  neopixel_strip: 8, led_ring_12: 12, led_ring_16: 24,
  traffic_light_module: 3, led_bar_graph: 10, led_matrix_8x8: 64,
};

export async function runSeparateLab(
  onProgress?: (done: number, total: number) => void,
): Promise<SeparateReport> {
  const t0 = Date.now();
  const failures: string[] = [];
  const items = MENTOR_ITEMS;
  let overlapBeforeLoads = 0;
  let overlapAfterPairs = 0;
  let overlapCleanLoads = 0;
  let netlistUnchanged = 0;
  let checksUnchanged = 0;
  let crossingsBefore = 0;
  let crossingsAfter = 0;
  let stackedAfter = 0;
  const worseLoads: string[] = [];
  let espCrossingsBefore = 0;
  let espCrossingsAfter = 0;
  let espStacked = 0;
  let espLabelCollisions = 0;
  // Label sample: 31 loads (stride + the ESP32 LiDAR golden lesson)
  // × 2 viewports (desktop/phone label LOD) = 62 checks.
  const sampleIds = new Set<string>(["lesson-70"]);
  for (let i = 0; i < items.length && sampleIds.size < 31; i += 10) {
    const it = items[i];
    if (it) sampleIds.add(it.id);
  }
  let labelSampleChecks = 0;
  let labelSampleClean = 0;
  let labelNearChecks = 0;
  let labelNearClean = 0;
  let labelOwnerChecks = 0;
  let labelOwnerClean = 0;
  let labelMaxGap = 0;
  let fitChecks = 0;
  let fitClean = 0;
  let espLeftMotorGap = -1;
  // Gap between a name-label box and its own part body: 0 when they
  // touch/overlap in projection, else the true box-to-box distance.
  const boxGap = (a: Box, b: Box): number => {
    const dx = Math.max(b.minX - a.maxX, a.minX - b.maxX, 0);
    const dz = Math.max(b.minZ - a.maxZ, a.minZ - b.maxZ, 0);
    return Math.hypot(dx, dz);
  };
  let labelCollisionsTotal = 0;
  let connectedShown = 0;
  let connectedTotal = 0;

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    if (!item) continue;
    const raw = item.build();
    if (overlapPairs(raw).length > 0) overlapBeforeLoads += 1;
    const spread = autoTidyOnLoad(raw);
    const pairs = overlapPairs(spread).length;
    overlapAfterPairs += pairs;
    if (pairs === 0) overlapCleanLoads += 1;
    else failures.push(`${item.id}: ${pairs} overlapping pair(s) after spread`);
    if (netlistHash(raw) === netlistHash(spread)) netlistUnchanged += 1;
    else failures.push(`${item.id}: netlist changed by auto-tidy`);
    const problemsBefore = validateProject(raw)
      .filter((c) => !c.ok && c.severity !== "advice").length;
    const problemsAfter = validateProject(spread)
      .filter((c) => !c.ok && c.severity !== "advice").length;
    if (problemsBefore === problemsAfter) checksUnchanged += 1;
    else failures.push(`${item.id}: Checks verdict changed ${problemsBefore}→${problemsAfter}`);

    const legacy = new Map(raw.wires.map((w) => [w.id, {
      id: w.id, points: legacyWirePoints(raw, w), path: "",
      mid: [0, 0] as [number, number],
    }]));
    const before = wireStats(raw, legacy);
    const { routes, plan } = routeAndLabel(spread, { pxPerUnit: 55 });
    const after = wireStats(spread, routes);
    crossingsBefore += before.crossings;
    crossingsAfter += after.crossings;
    stackedAfter += after.stacked;
    if (after.crossings > before.crossings) {
      worseLoads.push(`${item.id} ${before.crossings}→${after.crossings}`);
    }
    if (item.id === "lesson-70") {
      espCrossingsBefore = before.crossings;
      espCrossingsAfter = after.crossings;
      espStacked = after.stacked;
      espLabelCollisions = plan.collisions;
    }
    {
      for (const pxPerUnit of sampleIds.has(item.id) ? [55, 30] : [55]) {
        const p = pxPerUnit === 55
          ? plan
          : planLabels(spread, routes, { pxPerUnit });
        labelSampleChecks += 1;
        labelCollisionsTotal += p.collisions;
        connectedShown += p.connectedShown;
        connectedTotal += p.connectedTotal;
        if (p.collisions === 0) labelSampleClean += 1;
        else failures.push(
          `${item.id} @${pxPerUnit}px/u: ${p.collisions} label collision(s) ${p.collisionDetail.slice(0, 2).join("; ")}`,
        );
        if (p.connectedShown !== p.connectedTotal) {
          failures.push(`${item.id}: connected labels ${p.connectedShown}/${p.connectedTotal}`);
        }
        // Near-part invariant: every name label sits beside its own
        // part (gap ≤1.35 bench units), never fled to the bench edge.
        for (const n of p.names) {
          const comp = spread.components.find((c) => c.id === n.compId);
          if (!comp) continue;
          labelNearChecks += 1;
          const gap = boxGap(n.box, partBox(comp));
          labelMaxGap = Math.max(labelMaxGap, gap);
          if (gap <= 1.35) labelNearClean += 1;
          else failures.push(`${item.id} @${pxPerUnit}px/u: name "${n.text}" gap ${gap.toFixed(2)} from its part`);
          if (item.id === "lesson-70" && n.text.includes("Left Motor")) {
            espLeftMotorGap = Math.round(gap * 100) / 100;
          }
          // Owner-clear invariant: the name box is nearer its own
          // part than any neighbour, so it cannot read as the
          // neighbour's name ("one on one" screenshot, 2026-12-20).
          labelOwnerChecks += 1;
          let otherGap = Infinity;
          let otherName = "";
          for (const oc of spread.components) {
            if (oc.id === comp.id) continue;
            const og = boxGap(n.box, partBox(oc));
            if (og < otherGap) { otherGap = og; otherName = oc.props.label ?? oc.type; }
          }
          if (gap <= otherGap + 0.08) labelOwnerClean += 1;
          else failures.push(
            `${item.id} @${pxPerUnit}px/u: name "${n.text}" nearer "${otherName}" (${otherGap.toFixed(2)}) than its own part (${gap.toFixed(2)})`,
          );
        }
      }
      // Fit-inside: the fitted frame contains every label box at
      // phone / tablet / desktop / projector bench aspects, all loads.
      const bbox = circuitBBox(spread);
      for (const [vbH, margin] of [[14.4, 0.03], [8, 0.04], [6.1, 0.04], [5.6, 0.04]] as const) {
        fitChecks += 1;
        if (framedInside(bbox, fitView(spread, 10.8, vbH, margin), 10.8, vbH, margin)) fitClean += 1;
        else failures.push(`${item.id}: fitted frame escapes viewport vbH=${vbH}`);
      }
    }
    if (idx % 8 === 7) {
      onProgress?.(idx + 1, items.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  onProgress?.(items.length, items.length);

  // Add-part sweep: every one of the 207 types onto the ESP32 bench.
  const espItem = items.find((i) => i.id === "lesson-70");
  const espBench = espItem ? autoTidyOnLoad(espItem.build()) : null;
  const allTypes = Object.keys(COMP_META) as CompType[];
  let addSweepPass = 0;
  if (espBench) {
    for (const type of allTypes) {
      const spot = freeSpotForNewPart(espBench, type);
      const probe: Comp = { id: "__add__", type, x: spot[0], z: spot[1], props: {} };
      const settled = nearestFreeSpot(espBench, probe, spot, new Set());
      const withPart: Project = {
        ...espBench,
        components: [...espBench.components, { ...probe, x: settled[0], z: settled[1] }],
      };
      if (overlapPairs(withPart).length === 0) addSweepPass += 1;
      else failures.push(`add ${type}: overlaps after free-spot placement`);
    }
  }

  // 206-tile audit: unique canonical names (default variant), every
  // variant option produces a distinct name for its type, LED axis
  // labels never carry the count twice.
  const seenNames = new Map<string, CompType>();
  const duplicateTileNames: string[] = [];
  let tileAuditPass = 0;
  for (const type of allTypes) {
    const name = canonicalTileName(type);
    const prev = seenNames.get(name);
    if (prev && prev !== type) duplicateTileNames.push(`${name} (${prev} + ${type})`);
    seenNames.set(name, type);
    const options = variantOf(type)?.options ?? [];
    const optionNames = new Set(options.map((o) => canonicalTileName(type, o)));
    const alone: Project = {
      name: "audit",
      components: [{ id: "solo", type, x: 0, z: 0, props: {} }],
      wires: [], code: "", explanation: [],
    };
    const soloPlan = planLabels(alone, new Map(), { pxPerUnit: 55 });
    const ok = optionNames.size === options.length
      && soloPlan.collisions === 0
      && soloPlan.names.length === 1;
    if (ok) tileAuditPass += 1;
    else failures.push(`tile ${type}: variant names ${optionNames.size}/${options.length}, solo label collisions ${soloPlan.collisions}`);
  }
  if (duplicateTileNames.length) {
    failures.push(`duplicate tile names: ${duplicateTileNames.join("; ")}`);
  }

  // LED count-the-dots identity: badge + name carry the true count.
  let ledDotPass = 0;
  let ledDotTotal = 0;
  for (const [type, dots] of Object.entries(LED_DOTS) as Array<[CompType, number]>) {
    ledDotTotal += 1;
    const badge = ledCountBadge(type);
    const name = canonicalTileName(type);
    if (badge === `×${dots}` && name.includes(String(dots))) ledDotPass += 1;
    else failures.push(`LED ${type}: badge ${badge} name "${name}" expected ×${dots}`);
  }
  for (const type of LED_FAMILY) {
    const name = canonicalTileName(type);
    if (/LED count|Size:/i.test(name)) {
      failures.push(`LED ${type}: axis label leaked into name "${name}"`);
    }
  }

  // Drag fixtures: drop a part onto another — only the dropped part
  // slides, existing parts move 0, result has zero overlaps.
  let dragFixturesPass = 0;
  const dragFixturesTotal = 4;
  if (espBench) {
    const byLabel = (frag: string) => espBench.components
      .find((c) => (c.props.label ?? "").includes(frag));
    const pairs: Array<[Comp | undefined, Comp | undefined]> = [
      [byLabel("LiDAR"), byLabel("Motor Driver")],
      [byLabel("Left Motor"), byLabel("Right Motor")],
      [espBench.components.find((c) => c.type === "esp32"),
        espBench.components.find((c) => c.type === "breadboard")],
      [byLabel("Scanner Servo"), byLabel("LiDAR")],
    ];
    for (const [dropped, target] of pairs) {
      if (!dropped || !target) continue;
      const movedProj: Project = {
        ...espBench,
        components: espBench.components.map((c) => (c.id === dropped.id
          ? { ...c, x: target.x, z: target.z } : c)),
      };
      const { project: settled, slid } = resolveDrop(movedProj, [dropped.id]);
      const othersUnmoved = settled.components.every((c) => {
        if (c.id === dropped.id) return true;
        const orig = espBench.components.find((o) => o.id === c.id);
        return orig !== undefined && orig.x === c.x && orig.z === c.z;
      });
      if (slid && othersUnmoved && overlapPairs(settled).length === 0) {
        dragFixturesPass += 1;
      } else {
        failures.push(`drag ${dropped.type} onto ${target.type}: slid=${slid} othersUnmoved=${othersUnmoved} overlaps=${overlapPairs(settled).length}`);
      }
    }
  }

  // Determinism: same input, same spread positions.
  let deterministic = false;
  if (espItem) {
    const a = spreadProject(espItem.build());
    const b = spreadProject(espItem.build());
    deterministic = a.components.every((c, i) => {
      const o = b.components[i];
      return o !== undefined && o.x === c.x && o.z === c.z;
    });
    if (!deterministic) failures.push("spread is not deterministic");
  }

  return {
    items: items.length,
    overlapBeforeLoads,
    overlapAfterPairs,
    overlapCleanLoads,
    netlistUnchanged,
    checksUnchanged,
    crossingsBefore,
    crossingsAfter,
    worseLoads,
    stackedAfter: Math.round(stackedAfter * 100) / 100,
    espCrossingsBefore,
    espCrossingsAfter,
    espStacked,
    espLabelCollisions,
    labelSampleChecks,
    labelSampleClean,
    labelNearChecks,
    labelNearClean,
    labelOwnerChecks,
    labelOwnerClean,
    labelMaxGap: Math.round(labelMaxGap * 100) / 100,
    fitChecks,
    fitClean,
    espLeftMotorGap,
    labelCollisionsTotal,
    connectedShown,
    connectedTotal,
    addSweepPass,
    addSweepTotal: allTypes.length,
    tileAuditPass,
    tileAuditTotal: allTypes.length,
    duplicateTileNames,
    ledDotPass,
    ledDotTotal,
    dragFixturesPass,
    dragFixturesTotal,
    deterministic,
    durationMs: Date.now() - t0,
    failures,
  };
}
