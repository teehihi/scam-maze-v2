import { describe, expect, it } from 'vitest';
import { DraftEditor, polygonOverlap, snapRoadPoint, type Feature, type Point } from './model';
import { extendedRoadRuns, extendRoadPoints, extendRoadWithCurve, trimRoadPoints } from './roadExtension';
 
const road=(id:string,points:Point[]):Feature=>({id,kind:'road',geometry:'line',width:5,label:id,points});
const rect=(x:number,z:number,w:number,d:number):Point[]=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
 
describe('road end handles',()=>{
  it('preserves each old vertex, extends either end, and rejects inward and tiny drags',()=>{
    const original:Point[]=[[0,0],[10,0],[10,10]];
    expect(extendRoadPoints(original,'end',[13,19])).toEqual([...original,[13,19]]);
    expect(extendRoadPoints(original,'start',[-7,2])).toEqual([[-7,2],...original]);
    expect(extendRoadPoints(original,'end',[10,8])).toBeUndefined();
    expect(extendRoadPoints(original,'start',[-.1,0])).toBeUndefined();
    expect(extendRoadPoints(original,'start',[NaN,0])).toBeUndefined();
    expect(extendedRoadRuns(original,[[-7,2],...original,[13,19]])).toEqual([[[-7,2],original[0]],[original[2],[13,19]]]);
  });
 
  it('keeps exact old pavement, snaps to another route, and exports only one road change',()=>{
    const old=road('route',[[0,0],[10,0]]);
    const exact:Feature={...old,id:'exact',owner:old.id,geometry:'polygon',points:rect(0,-1.5,10,3),locked:true};
    const meeting=road('meeting',[[20,-8],[20,8]]);
    const building:Feature={id:'new-conflict',label:'house',kind:'building',geometry:'polygon',points:rect(15,-1,2,3)};
    const base={schema:1 as const,base:'extensions',bounds:[-100,-100,100,100] as [number,number,number,number],features:[old,exact,meeting,building]};
    const editor=new DraftEditor(base);
    const tip=snapRoadPoint([19.6,.25],[old,meeting],1,old.id);
    expect(tip).toEqual([20,.25]);
    expect(editor.update(old.id,{points:extendRoadPoints(old.points,'end',tip)!})).toBe(true);
    expect(editor.effectiveFeatures()).toContainEqual(exact);
    const extension=editor.effectiveFeatures().find(f=>f.owner===old.id && f.id!==exact.id);
    expect(extension?.geometry).toBe('polygon');
    expect(editor.conflicts()).toContainEqual({buildingId:'new-conflict',featureId:old.id,kind:'road'});
    expect(JSON.parse(editor.exportDraft()).ops).toEqual([{type:'update',id:old.id,patch:{points:[...old.points,tip]}}]);
    const reloaded=new DraftEditor(base);reloaded.importDraft(editor.exportDraft());
    expect(reloaded.effectiveFeatures()).toEqual(editor.effectiveFeatures());
    expect(editor.undo()).toBe(true);
    expect(editor.effectiveFeatures()).toEqual(base.features);
  });
  it('gives a diagonal extension a tangent, exact tip, shared curb strips and the same exported shape',()=>{
    const original=road('bend',[[0,0],[12,0]]);
    const asphalt:Feature={...original,id:'old-asphalt',owner:original.id,geometry:'polygon',width:undefined,points:rect(0,-2.5,12,5)};
    const oldWalk:Feature={id:'walk',kind:'sidewalk',geometry:'polygon',label:'Sidewalk',points:rect(0,2.5,12,1.5)};
    const base={schema:1 as const,base:'curve',bounds:[-100,-100,100,100] as [number,number,number,number],features:[original,asphalt,oldWalk]};
    const next=extendRoadWithCurve(original.points,'end',[28,12],5)!;
    expect(next.slice(0,2)).toEqual(original.points);
    expect(next.at(-1)).toEqual([28,12]);
    expect(next.length).toBeGreaterThan(8);
    expect(next[2][1]/(next[2][0]-12)).toBeLessThan(.25);
    const draft=new DraftEditor(base);
    draft.update(original.id,{points:next});
    const effective=draft.effectiveFeatures();
    expect(effective).toContainEqual(asphalt);
    const curb=effective.filter(f=>f.kind==='sidewalk'&&f.owner===original.id);
    expect(curb.length).toBeGreaterThanOrEqual(2);
    expect(curb.some(f=>polygonOverlap(f.points,oldWalk.points))).toBe(true);
    const restored=new DraftEditor(base);
    restored.importDraft(draft.exportDraft());
    expect(restored.effectiveFeatures()).toEqual(effective);
    expect(draft.undo()).toBe(true);
    expect(draft.effectiveFeatures()).toEqual(base.features);
  });

  it('gives new roads two sidewalks and opens a connected mouth without covering the existing driving lane',()=>{
    const main=road('main',[[20,-25],[20,25]]);
    const oldWalk:Feature={id:'walk',kind:'sidewalk',geometry:'polygon',label:'Sidewalk',points:rect(16,-25,1.5,50)};
    const base={schema:1 as const,base:'mouth',bounds:[-100,-100,100,100] as [number,number,number,number],features:[main,oldWalk]};
    const draft=new DraftEditor(base);
    draft.add(road('connection',[[0,0],[20,0]]));
    const effective=draft.effectiveFeatures();
    const curb=effective.filter(f=>f.kind==='sidewalk'&&f.owner==='connection');
    const oldAsphalt=rect(17.5,-25,5,50), newLane=rect(0,-2.5,20,5);
    const mouth=effective.filter(f=>f.kind==='sidewalk'&&f.owner===oldWalk.id);
    expect(curb.length).toBeGreaterThanOrEqual(2);
    expect(mouth.length).toBeGreaterThanOrEqual(2);
    expect(curb.every(f=>!polygonOverlap(f.points,oldAsphalt))).toBe(true);
    expect(mouth.every(f=>!polygonOverlap(f.points,newLane))).toBe(true);
    expect(curb.some(f=>mouth.some(w=>polygonOverlap(f.points,w.points)))).toBe(true);
  });
});

describe('inward end drags',()=>{
 it('trims either end in place and continues along an existing bend',()=>{
  const pts:Point[]=[[0,0],[10,0],[10,10]];
  expect(trimRoadPoints(pts,'start',4)).toEqual([[4,0],[10,0],[10,10]]);
  expect(trimRoadPoints(pts,'end',4)).toEqual([[0,0],[10,0],[10,6]]);
  expect(trimRoadPoints(pts,'end',12)).toEqual([[0,0],[8,0]]);
  const capped=trimRoadPoints(pts,'end',200)!;
  expect(capped[1][0]).toBeCloseTo(.8);
  expect(trimRoadPoints(pts,'end',.1)).toBeUndefined();
 });
 it('removes superseded road pavement and generated curbs; undo and export remain exact',()=>{
  const original=road('road:trim',[[0,0],[20,0]]);
  const exact:Feature={...original,id:'exact',owner:original.id,geometry:'polygon',points:rect(0,-2.5,20,5)};
  const base={schema:1 as const,base:'trim',bounds:[-100,-100,100,100] as [number,number,number,number],features:[original,exact]};
  const editor=new DraftEditor(base);
  const points=trimRoadPoints(original.points,'end',6)!;
  editor.update(original.id,{points});
  const geometry=editor.effectiveFeatures().filter(x=>x.owner===original.id);
  expect(geometry.map(x=>x.kind).sort()).toEqual(['road','sidewalk','sidewalk']);
  expect(geometry.flatMap(x=>x.points).every(([x])=>x<=14.23)).toBe(true);
  const restored=new DraftEditor(base);
  restored.importDraft(editor.exportDraft());
  expect(restored.effectiveFeatures()).toEqual(editor.effectiveFeatures());
  expect(editor.undo()).toBe(true);
  expect(editor.effectiveFeatures()).toEqual(base.features);
 });
 it('trims an editable sidewalk independently, without modifying the road',()=>{
  const street=road('main',[[0,0],[20,0]]);
  const sidewalk:Feature={...street,id:'walk',kind:'sidewalk',points:[[0,4],[20,4]],width:1.5};
  const base={schema:1 as const,base:'walk-trim',bounds:[-100,-100,100,100] as [number,number,number,number],features:[street,sidewalk]};
  const editor=new DraftEditor(base);
  editor.update(sidewalk.id,{points:trimRoadPoints(sidewalk.points,'start',6)!});
  expect(editor.features).toEqual([street,{...sidewalk,points:[[6,4],[20,4]]}]);
  expect(editor.undo()).toBe(true);
  expect(editor.features).toEqual([street,sidewalk]);
 });
});
