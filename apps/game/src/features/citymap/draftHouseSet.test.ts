import { describe, expect, it } from 'vitest';
import type { Feature } from '../map-editor/types';
import { draftHouseVisual } from './draftHouseSet';

const plot: Feature = {
  id: 'draft:building:150d521e-4457-4675-a131-3a8d5a28a289',
  kind: 'building',
  geometry: 'polygon',
  label: 'Review plot',
  points: [[1,2],[3,2],[3,5],[1,5]],
  houseType: 'breeze',
  houseAngle: 270,
  height: 9.13,
};

describe('draft street house substitutions', () => {
  it('selects a new visual without modifying the edited lot', () => {
    const original = structuredClone(plot);
    expect(draftHouseVisual(plot, true)?.model).toBe('hy3d-breeze-row');
    expect(plot).toEqual(original);
  });
  it('respects comparison mode, protected lots, and later owner model edits', () => {
    expect(draftHouseVisual(plot, false)).toBeUndefined();
    expect(draftHouseVisual({ ...plot, locked: true }, true)).toBeUndefined();
    expect(draftHouseVisual({ ...plot, houseType: 'glass' }, true)).toBeUndefined();
    expect(draftHouseVisual({ ...plot, id: 'protected' }, true)).toBeUndefined();
  });
});
