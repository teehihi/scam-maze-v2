import { describe, expect, it } from 'vitest';
import { DraftEditor, snapSidewalkPoint, type Feature, type Snapshot } from './model';
import { extendRoadWithCurve } from './roadExtension';
 
const strip:Feature={id:'walk',kind:'sidewalk',geometry:'line',points:[[0,0],[12,0]],label:'Vỉa hè',width:1.6};
const surveyed:Feature={id:'surveyed',kind:'sidewalk',geometry:'polygon',owner:'walk',locked:true,label:'Vỉa hè',
  points:[[0,-.9],[12,-.8],[12,.8],[0,.65]]};
const road:Feature={id:'road',kind:'road',geometry:'line',points:[[0,5],[25,5]],width:5,label:'Đường'};
const join:Feature={...strip,id:'join',points:[[24,3],[34,3]]};
const base:Snapshot={schema:1,base:'sidewalk-ends',bounds:[-100,-100,100,100],features:[strip,surveyed,road,join]};
 
describe('sidewalk endpoint dragging',()=>{
  it('snaps to another sidewalk but not to the nearest roadway',()=>{
    expect(snapSidewalkPoint([23.2,3.1],base.features,2,strip.id)).toEqual([24,3]);
    expect(snapSidewalkPoint([9,4.9],base.features,2,strip.id)).toEqual([9,4.9]);
  });
  it('keeps surveyed pavement and roadway unchanged while extending only the chosen sidewalk',()=>{
    const draft=new DraftEditor(base);
    const points=extendRoadWithCurve(strip.points,'end',[24,3],strip.width!)!;
    expect(points.slice(0,strip.points.length)).toEqual(strip.points);
    expect(draft.update(strip.id,{points})).toBe(true);
    const visible=draft.effectiveFeatures();
    expect(visible).toContainEqual(surveyed);
    expect(visible).toContainEqual(road);
    const extension=visible.find(f=>f.id.startsWith('__extended-sidewalk:'));
    expect(extension).toMatchObject({kind:'sidewalk',geometry:'polygon',owner:strip.id});
    expect(Math.max(...extension!.points.map(p=>p[0]))).toBeGreaterThan(23.9);
    expect(JSON.parse(draft.exportDraft()).ops).toEqual([{type:'update',id:strip.id,patch:{points}}]);
    const restored=new DraftEditor(base);restored.importDraft(draft.exportDraft());
    expect(restored.effectiveFeatures()).toEqual(visible);
    expect(draft.undo()).toBe(true);
    expect(draft.effectiveFeatures()).toEqual(base.features);
  });
});
