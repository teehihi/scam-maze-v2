import type { DraftCityPlan, DraftEdit } from "./draftCityPlan";
import type { Feature } from "../map-editor/types";

// Runtime consumes the compiled draft (not the private editor bundle). Only the
// scene owners for these IDs may suppress/update their original visuals/solids.
export type DraftGameProp = Omit<Feature, "kind"> & {
  kind: "prop";
  propKind: string;
  propAngle?: number;
  propFacing?: "auto" | "manual";
};
export type DraftPropEdit = Omit<DraftEdit, "before" | "after"> & { before?: DraftGameProp; after?: DraftGameProp };
const isProp = (value: unknown): value is DraftGameProp =>
  !!value && (value as DraftGameProp).kind === "prop" && typeof (value as DraftGameProp).propKind === "string";

export const draftPropId = (source: string, kind: string, x: number, z: number) =>
  `base:prop:${source}:${kind}:${x.toFixed(5)}:${z.toFixed(5)}`;

const cache = new WeakMap<DraftCityPlan, Map<string, DraftPropEdit>>();
export function draftPropEdits(plan: DraftCityPlan | undefined): ReadonlyMap<string, DraftPropEdit> {
  if (!plan) return new Map();
  let edits = cache.get(plan);
  if (!edits) {
    edits = new Map();
    for (const { id, before, after } of plan.edits) {
      if (isProp(before) || isProp(after)) {
        edits.set(id, { id, before: isProp(before) ? before : undefined, after: isProp(after) ? after : undefined });
      }
    }
    cache.set(plan, edits);
  }
  return edits;
}

export function resolveDraftProp(plan: DraftCityPlan | undefined, source: string, kind: string, x: number, z: number) {
  return draftPropEdits(plan).get(draftPropId(source, kind, x, z));
}

export function approvedDraftPropUsage(edit: DraftPropEdit) {
  const kind = (edit.after ?? edit.before)?.propKind;
  if (!edit.before) return kind === "tree" || kind === "bench" || kind === "street-light";
  return (kind === "tree" && edit.id.startsWith("base:prop:street-mesh:tree:"))
    || (kind === "bin" && edit.id.startsWith("base:prop:boulevard:bin:"))
    || (kind === "sign" && edit.id.startsWith("base:prop:ltt-native:sign:4.85000:"))
    || (kind === "alley-wall" && edit.id.startsWith("base:prop:alex-alley:alley-wall:")
      && edit.after && !((edit.after.propAngle ?? 0) % 180));
}
