import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decorateGameHouses, supportedGameLooks, synchronizedGameLooks } from './gameHouseLook';
import { DraftEditor } from './model';
import type {Snapshot} from './types';
describe('game art synchronization without map or draft mutation',()=>{
  const s=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
  it('links the runtime kit only to original known lots, preserving real coordinates',()=>{
    const ed=new DraftEditor(s), original=ed.features;
    const supported=supportedGameLooks(original);
    expect(supported.size).toBeGreaterThan(0);expect(supported.size).toBe(synchronizedGameLooks.size);
    const decorated=decorateGameHouses(original,supported);
    const selected=decorated.filter(f=>f.gameHouse);
    expect(selected.length).toBe(supported.size);
    expect(selected.length).toBeGreaterThan(0);
    for(const f of selected){
      const prior=original.find(a=>a.id===f.id)!;
      expect(f.points).toEqual(prior.points);
      expect(f.houseType).toBe(synchronizedGameLooks.get(f.id)?.asset);
      expect(f.houseAngle).toBe(synchronizedGameLooks.get(f.id)?.editorAngle);
    }
    expect(decorated.find(f=>f.id==='base:building:2445')?.houseType).toBeUndefined();
    expect(JSON.parse(ed.exportDraft()).ops).toEqual([]);
  });
});
