import approvedLayoutJson from './saigonMap858.json?raw';
import type { DraftCityPlan } from './draftCityPlan';
import type { Operation } from '../map-editor/types';

// Both clients consume the same compiled, audited payload. Do not embed a
// private editor export or make the editor import the Three.js city renderer.
export const approvedCityPlan = JSON.parse(approvedLayoutJson) as DraftCityPlan;

export function approvedEditorDraft() {
  const { base, edits } = approvedCityPlan;
  const ops = edits.map(({ id, before, after }): Operation => {
    if (!after) return { type: 'delete', id };
    if (!before) return { type: 'add', feature: after };
    // Original and effective features carry the same runtime-only road
    // profile. A delta never serializes those fields into the editor schema.
    const patch = Object.fromEntries(Object.entries(after).filter(([key, value]) =>
      JSON.stringify(value) !== JSON.stringify(before[key as keyof typeof before])));
    return { type: 'update', id, patch };
  });
  return JSON.stringify({ schema: 1, base, ops });
}
