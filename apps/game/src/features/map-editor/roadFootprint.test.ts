import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DraftEditor, type Snapshot } from './model';
import { isEditableFeature } from './editPermissions';
import { rectRoadPath } from './roadFootprint';
import { extendRoadWithCurve } from './roadExtension';
 
const snapshot=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
const ownerless=snapshot.features.filter(f=>f.kind==='road'&&f.locked&&!f.owner);
 
describe('editing baseline asphalt',()=>{
  it('unlocks all standalone road pieces while keeping the owner-linked polygons attached to their paths',()=>{
    const linked=snapshot.features.filter(f=>f.kind==='road'&&f.owner);
    expect(ownerless.length).toBe(48);
    expect(ownerless.every(isEditableFeature)).toBe(true);
    const targets=new Map(snapshot.features.map(f=>[f.id,f]));
    expect(linked.every(f=>!isEditableFeature(f)&&isEditableFeature(targets.get(f.owner!)!))).toBe(true);
    for(const f of ownerless){
      const d=new DraftEditor(snapshot);
      expect(d.remove(f.id),f.id).toBe(true);
      expect(d.undo(),f.id).toBe(true);
    }
    expect(isEditableFeature(snapshot.features.find(f=>f.id==='base:building:2445')!)).toBe(false);
  });
  it('extends a previously locked rectangular road while preserving its original pavement',()=>{
    const f=ownerless.find(f=>f.id==='base:road:392')!;
    const guide=rectRoadPath(f)!;
    expect(guide.width).toBeCloseTo(12);
    expect(guide.points).toEqual([[0,-76],[128,-76]]);
    const d=new DraftEditor(snapshot);
    const pts=extendRoadWithCurve(guide.points,'end',[140,-72],guide.width!)!;
    expect(d.update(f.id,{geometry:'line',points:pts,width:guide.width})).toBe(true);
    const visible=d.effectiveFeatures();
    const exact=visible.find(p=>p.id==='__road-base-preserved:'+f.id);
    expect(exact?.points).toEqual(f.points);
    expect(visible.some(p=>p.owner===f.id&&p.id.startsWith('__extended-road:'))).toBe(true);
    expect(d.undo()).toBe(true);
  });
  it('moves clipped corners without treating them as straight paths, and supports explicitly redrawing them',()=>{
    const f=ownerless.find(f=>f.id==='base:road:31')!;
    expect(rectRoadPath(f)).toBeUndefined();
    const d=new DraftEditor(snapshot);
    expect(d.move(f.id,1,-1)).toBe(true);
    expect(d.update(f.id,{geometry:'line',points:[[-421,318],[-415,318]],width:4})).toBe(true);
    const restored=new DraftEditor(snapshot);restored.importDraft(d.exportDraft());
    expect(restored.features.find(p=>p.id===f.id)?.geometry).toBe('line');
  });
});
