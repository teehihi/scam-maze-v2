import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { houseFootprint, HOUSES, type HouseType } from './houses';
import { DraftEditor, type Feature, type Snapshot } from './model';
 
describe('placeable house catalogue', () => {
  it.each(Object.keys(HOUSES) as HouseType[])('serves the %s preview and GLB and preserves a placed instance', (key) => {
    const model = readFileSync(`map-editor-assets/houses/${key}.glb`);
    const preview = readFileSync(`map-editor-assets/houses/${key}.jpg`);
    expect(model.toString('utf8',0,4)).toBe('glTF');
    expect(model.readUInt32LE(8)).toBe(model.length);
    expect(preview.readUInt16BE(0)).toBe(0xffd8);
    const base: Snapshot = { schema:1, base:'catalogue-test', bounds:[-100,-100,100,100], features:[] };
    const house: Feature = { id:`draft:building:${key}`, kind:'building', geometry:'polygon',
      label:HOUSES[key].name, points:houseFootprint(key,[20,30],90), height:HOUSES[key].h, houseType:key, houseAngle:90 };
    const editor=new DraftEditor(base);
    expect(editor.add(house)).toBe(true);
    const reloaded=new DraftEditor(base);
    reloaded.importDraft(editor.exportDraft());
    expect(reloaded.features).toEqual([house]);
    expect(base.features).toEqual([]);
  });
});
