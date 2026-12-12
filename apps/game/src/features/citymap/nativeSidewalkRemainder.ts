import { difference, type Pair, type Polygon } from "polygon-clipping";
import type { DraftCityPlan } from "./draftCityPlan";
import { footprintBounds } from "./draftCityPlan";
import type { Point } from "../map-editor/types";

const ring = (points: readonly Point[]): Polygon => [
  points.map(([x,z]): Pair => [x,z]),
];

/**
 * A native pavement top must never sit under another authored wearing surface.
 * Also consume the old footprints of moved/deleted walks, to avoid resurrecting
 * them as residual survey pavement. Preserve native geometry outside that union.
 */
export function nativeSidewalkRemainder(plan: DraftCityPlan, corridor: readonly Point[]) {
  const full = footprintBounds(corridor);
  const overlaps = (a: typeof full, b: typeof full) =>
    Math.min(a.x1,b.x1) - Math.max(a.x0,b.x0) > 1e-7 &&
    Math.min(a.z1,b.z1) - Math.max(a.z0,b.z0) > 1e-7;
  const footprints = [
    ...plan.pavement.map(p => p.points),
    ...plan.edits.flatMap(edit => {
      const out: (readonly Point[])[] = [];
      if (edit.before?.kind === "sidewalk" && edit.before.geometry === "polygon") out.push(edit.before.points);
      if (edit.after?.sidewalkErase && edit.after.geometry === "polygon") out.push(edit.after.points);
      return out;
    }),
  ].map(points => ({points, bounds:footprintBounds(points)})).filter(p => overlaps(full,p.bounds));
  return (walk: readonly Point[]) => {
    const b = footprintBounds(walk);
    const cuts = footprints.filter(p => overlaps(b,p.bounds)).map(p => ring(p.points));
    return cuts.length ? difference(ring(walk),...cuts) : [ring(walk)];
  };
}
