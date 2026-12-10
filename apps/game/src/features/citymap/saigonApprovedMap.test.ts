import { describe, expect, it } from 'vitest';
import { activeSaigonMap, showBinhTayAnnexTest } from './draftCityView';
import { draftHouseVisual } from './draftHouseSet';
import { isAlexBoarding } from '../map-editor/editPermissions';

describe('approved city map', () => {
  it('ships all 741 operations and the 4 HY3D replacements without a setup flag', () => {
    const map=activeSaigonMap();
    expect(map?.editCount).toBe(741);
    expect(map?.edits).toHaveLength(741);
    expect(map?.pavement).toHaveLength(2553);
    expect(map?.edits.some(e=>isAlexBoarding(e.id))).toBe(false);
    expect(map?.edits.flatMap(e=>e.after ? draftHouseVisual(e.after,true)?.model ?? [] : [])).toHaveLength(4);
  });

  it('only bypasses the approved layout when explicitly requesting the base map', () => {
    expect(activeSaigonMap('?quality=high')).toBe(activeSaigonMap(''));
    expect(activeSaigonMap('?map=base')).toBeUndefined();
    expect(showBinhTayAnnexTest('')).toBe(false);
    expect(showBinhTayAnnexTest('?marketAnnex=1')).toBe(false);
  });
});
