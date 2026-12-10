import {describe,it,expect} from 'vitest';
import {DraftEditor} from './model';
import {subtractCut,eraserRectangle} from './sidewalkCuts';
import type {Point,Feature,Snapshot} from './types';
const rect=(x:number,z:number,a:number,b:number):Point[]=>[[x,z],[a,z],[a,b],[x,b]];
const area=(p:Point[])=>Math.abs(p.reduce((n,[x,z],i)=>n+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0)/2);
describe('sidewalk eraser and authored houses',()=>{
 it('preserves both ends, all unrelated pavement, and original IDs across history and import',()=>{
  const features:Feature[]=[
   {id:'walk',kind:'sidewalk',geometry:'line',points:[[0,0],[20,0]],width:2,label:'Vỉa hè'},
   {id:'walk-exact',kind:'sidewalk',geometry:'polygon',points:rect(0,-1,20,1),owner:'walk',locked:true,label:'Vỉa hè gốc'},
   {id:'road',kind:'road',geometry:'polygon',points:rect(0,-4,20,-1),locked:true,label:'Đường'},
   {id:'hand',kind:'building',geometry:'polygon',points:rect(2,3,5,5),locked:true,label:'Nhà dựng tay'},
   {id:'river',kind:'water',geometry:'polygon',points:rect(25,3,27,5),locked:true,label:'Nước'},
  ];
  const snap:Snapshot={schema:1,base:'test',bounds:[-40,-40,60,60],features};
  const e=new DraftEditor(snap);
  const cut:Feature={id:'draft:sidewalk-erase:1',kind:'sidewalk',geometry:'polygon',points:eraserRectangle([8,0],[12,0],3),label:'Tẩy',sidewalkErase:true};
  expect(e.add(cut)).toBe(true);
  const remaining=e.effectiveFeatures().filter(f=>f.kind==='sidewalk');
  expect(remaining.map(f=>area(f.points))).toEqual([16,16]);expect(remaining.every(f=>f.owner==='walk')).toBe(true);
  expect(e.effectiveFeatures().find(f=>f.id==='road')).toEqual(features[2]);
  expect(e.move('hand',2,0)).toBe(true);expect(e.remove('hand')).toBe(true);
  expect(()=>e.remove('river')).toThrow();
  expect(e.undo()).toBe(true);expect(e.features.find(f=>f.id==='hand')?.points).toEqual(rect(4,3,7,5));
  const loaded=new DraftEditor(snap);loaded.importDraft(e.exportDraft());
  expect(loaded.effectiveFeatures()).toEqual(e.effectiveFeatures());
  e.undo();e.undo();expect(e.effectiveFeatures()).toEqual(features);
 });
 it('cuts a concave sidewalk without touching disjoint rings',()=>{
  const L:Point[]=[[0,0],[10,0],[10,2],[2,2],[2,8],[0,8]];
  const parts=subtractCut(L,rect(1,1,5,4));
  expect(parts.reduce((n,p)=>n+area(p),0)).toBeCloseTo(area(L)-6);
  expect(subtractCut(L,rect(8,5,9,6))[0]).toBe(L);
 });
});
