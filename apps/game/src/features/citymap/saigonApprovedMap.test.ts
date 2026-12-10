import { describe, expect, it } from 'vitest';
import { activeSaigonMap, previewStreetHouseVariants, showBinhTayAnnexTest } from './draftCityView';
import { draftHouseVisual } from './draftHouseSet';
import { isAlexBoarding } from '../map-editor/editPermissions';

describe('approved city map', () => {
  it('ships all 740 operations and uses the houses selected in the JSON by default', () => {
    const map=activeSaigonMap();
    expect(map?.editCount).toBe(740);
    expect(map?.edits).toHaveLength(740);
    expect(map?.pavement).toHaveLength(2553);
    expect(map?.edits.some(e=>isAlexBoarding(e.id))).toBe(false);
    // The user's next export removes the loggia clipping the courtyard wall,
    // retaining the neighboring modern house at its exact saved position.
    expect(map?.edits.some(e=>e.id==='draft:building:fddcbb13-7c94-40ca-822f-1bfa43d3fd90')).toBe(false);
    expect(map?.edits.find(e=>e.id==='draft:building:cc206577-bb24-466d-99ca-701634a3543a')?.after?.points?.[0])
      .toEqual([6.494942516540435,-2.0092136818887845]);
    const variants=(search:string)=>map?.edits.flatMap(e=>e.after ? draftHouseVisual(e.after,previewStreetHouseVariants(search))?.model ?? [] : []);
    expect(variants('')).toHaveLength(0);
    expect(variants('?hy3dStreets=0')).toHaveLength(0);
    expect(variants('?hy3dStreets=1')).toHaveLength(4);
    expect(map?.edits.find(e=>e.id==='draft:building:cc206577-bb24-466d-99ca-701634a3543a')?.after?.houseType).toBe('modern');
  });

  it('faces the white Pasteur garden house toward the street without moving its footprint', () => {
    const house=activeSaigonMap('')?.edits.find(e=>e.id==='draft:building:fb1f9de6-4cfb-4209-8b32-07e67e495b74')?.after;
    expect(house).toMatchObject({houseType:'garden',houseAngle:180});
    expect(house?.points).toEqual([
      [59.594098690871625,92.5545434916074],[65.89409869087162,92.5545434916074],
      [65.89409869087162,101.22454349160739],[59.594098690871625,101.22454349160739],
    ]);
  });

  it('only bypasses the approved layout when explicitly requesting the base map', () => {
    expect(activeSaigonMap('?quality=high')).toBe(activeSaigonMap(''));
    expect(activeSaigonMap('?map=base')).toBeUndefined();
    expect(showBinhTayAnnexTest('')).toBe(false);
    expect(showBinhTayAnnexTest('?marketAnnex=1')).toBe(false);
  });
});
