import { describe,it,expect } from 'vitest';
import { crosswalkStripes } from './crosswalk';
import { DraftEditor, type Feature, type Snapshot } from './model';

const zebra:Feature={id:'crosswalk:existing',kind:'crosswalk',geometry:'line',label:'Vạch gốc',points:[[0,0],[0,8]],width:2.8,locked:true};
const baseline:Snapshot={schema:1,base:'crosswalk',bounds:[-100,-100,100,100],features:[zebra]};

describe('crosswalk drafts',()=>{
 it('uses separate stripes along the cross-road axis with space between them',()=>{
  const stripes=crosswalkStripes(zebra.points);
  expect(stripes).toHaveLength(7);
  expect(stripes.every(([a,b],i)=>a[0]===0&&b[0]===0&&b[1]>a[1]&&(i===0||a[1]>stripes[i-1][1][1]))).toBe(true);
  expect(stripes[0][0][1]).toBeGreaterThan(0);
  expect(stripes.at(-1)![1][1]).toBeLessThan(8);
 });
 it('edits a base crossing and adds a new one without editing the base or breaking export/import',()=>{
  const e=new DraftEditor(baseline);
  const added:Feature={...zebra,id:'draft:crosswalk:1',locked:undefined,points:[[2,0],[4,8]]};
  e.add(added);
  e.move(zebra.id,2,3);
  e.update(zebra.id,{width:4,points:[[2,3],[2,12]]});
  const saved=new DraftEditor(baseline);
  saved.importDraft(e.exportDraft());
  expect(saved.features).toEqual(e.features);
  expect(e.remove(zebra.id)).toBe(true);
  expect(e.undo()).toBe(true);
  expect(e.features).toEqual(saved.features);
  expect(baseline.features).toEqual([zebra]);
 });
});
