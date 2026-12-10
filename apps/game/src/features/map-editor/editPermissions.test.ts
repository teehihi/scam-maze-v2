import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {DraftEditor} from './model';
import {isEditableFeature,isAlexBoarding} from './editPermissions';
import type {Snapshot} from './types';
it('keeps only the three Alex room-block solids locked; old drafts preserve unrelated edits',()=>{
 const snap=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
 const tr=snap.features.filter(f=>isAlexBoarding(f.id));
 expect(tr).toHaveLength(3);expect(tr.every(f=>!isEditableFeature(f))).toBe(true);
 const neighbor=snap.features.find(f=>f.id==='base:building:2456')!;
 expect(isEditableFeature(neighbor)).toBe(true);
 const d=new DraftEditor(snap);expect(()=>d.remove(tr[0].id)).toThrow(/Alex/);
 expect(()=>d.move(tr[0].id,1,0)).toThrow(/Alex/);
 const patch={schema:1,base:snap.base,ops:[{type:'delete',id:tr[0].id},{type:'delete',id:neighbor.id}]};
 d.importDraft(JSON.stringify(patch));expect(d.protectedImportCount).toBe(1);
 expect(JSON.parse(d.exportDraft()).ops).toEqual([patch.ops[1]]);
 expect(d.features.some(f=>f.id===tr[0].id)).toBe(true);
});

it('deletes standalone sidewalk slabs, including 808, without changing roads or generated ownership',()=>{
 const snap=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
 const slabs=snap.features.filter(f=>f.kind==='sidewalk'&&f.locked&&!f.owner);
 expect(slabs).toHaveLength(28);
 expect(slabs.some(f=>f.id==='base:sidewalk:808')).toBe(true);
 const generated=snap.features.filter(f=>f.kind==='sidewalk'&&f.locked&&f.owner);
 expect(generated.length).toBeGreaterThan(1000);
 expect(generated.every(f=>!isEditableFeature(f))).toBe(true);
 const d=new DraftEditor(snap);
 expect(d.apply(slabs.map(({id})=>({type:'delete' as const,id})))).toBe(true);
 expect(d.changeCount).toBe(28);
 expect(d.effectiveFeatures().filter(f=>f.kind==='road')).toEqual(snap.features.filter(f=>f.kind==='road'));
 expect(d.effectiveFeatures().filter(f=>f.kind==='sidewalk'&&f.owner)).toEqual(generated);
 const imported=new DraftEditor(snap);
 expect(imported.importDraft(d.exportDraft())).toBe(true);
 expect(imported.exportDraft()).toBe(d.exportDraft());
 expect(d.undo()).toBe(true);
 expect(d.effectiveFeatures()).toEqual(snap.features);
});

it('allows moving and deleting generated traffic signals in the draft only',()=>{
 const snap=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
 const signals=snap.features.filter(f=>f.kind==='signal');
 expect(signals).toHaveLength(123);
 expect(signals.every(isEditableFeature)).toBe(true);
 const d=new DraftEditor(snap);
 const id='signal:CTY_J_37:CTY_10_S2_F';
 const sample=signals.find(f=>f.id===id)!;
 expect(d.move(id,1,0)).toBe(true);
 expect(d.features.find(f=>f.id===id)?.points[0][0]).toBe(sample.points[0][0]+1);
 expect(d.remove(id)).toBe(true);
 const imported=new DraftEditor(snap);
 expect(imported.importDraft(d.exportDraft())).toBe(true);
 expect(imported.features).toEqual(snap.features.filter(f=>f.id!==id));
 expect(d.undo()).toBe(true);
 expect(d.undo()).toBe(true);
 expect(d.features).toEqual(snap.features);
});
