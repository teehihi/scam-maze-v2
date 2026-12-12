import { withNativePropHandles } from './nativeProps';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { crossingGeometry } from './crosswalk';
import { crossingPreview, previewHeight } from './crossingPreview';
import { DraftEditor, type Feature, type Snapshot } from './model';
import { planCrossingLandings } from '../citymap/cityRoadFurnitureClearance';
import { compileDraftCity } from '../citymap/draftCityPlan';

const road:Feature={id:'base:road:337',kind:'road',geometry:'polygon',label:'Lý Thái Tổ',
  points:[[-12.8,-180],[0,-180],[0,99],[-12.8,99]]};
const sidewalks:Feature[]=[-15,0].map((x,i)=>({id:'walk'+i,kind:'sidewalk',geometry:'polygon',label:'Vỉa',
  points:[[x,-180],[x+2.2,-180],[x+2.2,99],[x,99]]}));
const snap:Snapshot={schema:1,base:'synthetic',bounds:[-200,-200,200,200],features:[road,...sidewalks]};
const paint:Feature={id:'draft:crosswalk:x',kind:'crosswalk',geometry:'line',label:'Vạch',width:3,
  points:[[-12.1,-100],[.3,-100.1]]};
const crosses=(f:Feature,z:number)=>f.points[0][1]<z&&f.points[1][1]>z;

describe('automatic pedestrian crossings',()=>{
  it('cuts the hard divider only at the authored line, lowers both kerbs and restores them on move/delete/undo',()=>{
    const e=new DraftEditor(snap);
    e.add(paint);
    const preview=()=>crossingPreview(e.effectiveFeatures());
    const first=preview();
    const ramps=first.filter(f=>f.ramp);
    expect(new Set(ramps.map(f=>f.owner))).toEqual(new Set(['walk0','walk1']));
    for(const f of ramps){
      const {edge,endpoint,halfWidth}=f.ramp!;
      expect(halfWidth).toBeCloseTo(1.66);
      expect(previewHeight(f,edge.x,edge.z,.13,.017)).toBeCloseTo(.017);
      expect(previewHeight(f,(edge.x+endpoint.x)/2,(edge.z+endpoint.z)/2,.13,.017)).toBeCloseTo(.0735);
      expect(previewHeight(f,endpoint.x,endpoint.z,.13,.017)).toBeCloseTo(.13);
    }
    const blocked=(z:number)=>preview().some(f=>f.median&&crosses(f,z));
    expect(blocked(-100)).toBe(false);
    expect(blocked(-106)).toBe(true);
    e.update(paint.id,{width:6});
    expect(blocked(-103)).toBe(false);
    e.move(paint.id,0,-12);
    expect(blocked(-100)).toBe(true);
    expect(blocked(-112)).toBe(false);
    const imported=new DraftEditor(snap);
    imported.importDraft(e.exportDraft());
    expect(crossingPreview(imported.effectiveFeatures())).toEqual(preview());
    expect(JSON.parse(e.exportDraft()).ops).toHaveLength(1);
    e.remove(paint.id);
    expect(preview().some(f=>f.ramp)).toBe(false);
    expect(blocked(-112)).toBe(true);
    e.undo();
    expect(blocked(-112)).toBe(false);
  });
  it('does not fill an erased sidewalk or leave a hard island in its crossing',()=>{
    const plan=planCrossingLandings(crossingGeometry([paint]),{
      onSurface:(x,_z,kind)=>kind==='asphalt'?x<=0&&x>=-12.8:x>0&&x<1.2,
    });
    expect(plan.landings).toHaveLength(1);
    expect(plan.landings[0].endpoint.x).toBeLessThanOrEqual(1.2);
    expect(plan.rampAt(-13,-100)).toBeUndefined();
    expect(plan.crossingCuts({x:-6.4,z:-150},0,1,90)).toHaveLength(1);
  });
  it('keeps external prop edits in the same undoable operation set',()=>{
    const snapshot={...snap,base:'saigon-v2:b82b556e5ea25391'};
    const e=new DraftEditor(withNativePropHandles(snapshot));
    const tree=e.features.find(f=>f.propKind==='tree')!;
    e.move(tree.id,.5,1);
    e.add({...tree,id:'draft:prop:added',propFacing:'auto'});
    e.add(paint);
    const encoded=e.exportDraft();
    const plan=compileDraftCity(snapshot,encoded);
    expect(plan.edits[0].before).toEqual(tree);
    expect(plan.edits[1].after?.propFacing).toBe('auto');
    const reload=new DraftEditor(withNativePropHandles(snapshot));
    reload.importDraft(encoded);
    expect(reload.exportDraft()).toBe(encoded);
    expect(reload.changeCount).toBe(3);
    reload.undo();
    expect(reload.changeCount).toBe(0);
  });
  it.runIf(process.env.SC_DRAFT)('loads the full supplied map, preserves every op and creates actual curb slopes',()=>{
    const snapshot=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
    const e=new DraftEditor(withNativePropHandles(snapshot));
    const original=readFileSync(process.env.SC_DRAFT!,'utf8');
    e.importDraft(original);
    const sorted=(text:string)=>JSON.parse(text).ops.sort((a:{id?:string;feature:Feature},b:{id?:string;feature:Feature})=>
      (a.id??a.feature.id).localeCompare(b.id??b.feature.id));
    expect(sorted(e.exportDraft())).toEqual(sorted(original));
    const features=e.effectiveFeatures();
    const operations=sorted(original);
    const paint=features.filter(f=>f.kind==='crosswalk'&&operations.some((o:{id?:string,feature?:Feature})=>(o.id??o.feature?.id)===f.id));
    const preview=crossingPreview(features);
    for(const f of paint){
      for(const [x,z] of f.points)expect(preview.some(p=>p.ramp&&Math.hypot(p.ramp.edge.x-x,p.ramp.edge.z-z)<2.5),f.id).toBe(true);
    }
    console.log('Verified',e.changeCount,'edits;',paint.length,'affected crosswalks with both ramps.');
  },20_000);
});
