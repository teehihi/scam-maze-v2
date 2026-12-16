import { expect,it,vi } from 'vitest';
import { Group, MeshBasicMaterial, type BufferGeometry } from 'three';
import { Atelier,type Studio } from './atelier';
import { casework,type Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';
import { storeFront } from './storeFront';
import { arcSpecialistProp,type ArcadeSpecialist } from './arcadeSpecialists';
it.each([
  ['B1','B1-18','DA','SABLUME'],['B1','B1-19','DẠO','CLARROW'],
  ['L3','L3-42','RỪNG','CLOUD TREK'],['L3','L3-47','NÓN','FRESH BRIM'],
])('%s %s retains fixtures and renders only matching brand lockups', (floor,id,previous,name)=>{
  const d=LEVELS.find(x=>x.label===floor)!;
  const r=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name:previous,displayName:name});
  expect(r.items).toEqual(furnish({...r.s,displayName:previous}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const c:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  for(const i of r.items)if(floor==='L3')familyCase(c,r,i);else casework(c,r,i);
  expect(print.suppliedSign.mock.calls.filter(([key])=>key===id).length).toBeGreaterThan(0);
  expect(vi.mocked(c.put).mock.calls.some(([key])=>key.startsWith(name))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});
it('keeps accessories and shoes within the display stock envelope',()=>{
  for(let n=0;n<5;n++) for(const id of ['B1-18','B1-19','L3-42','L3-47'] as ArcadeSpecialist[]){
    const a=new Atelier(),m=new MeshBasicMaterial();
    arcSpecialistProp(a,id,n);
    const group=a.emit(new Group(),{solid:m,clear:m,shadow:m} as unknown as Studio,'prop');
    let minimum=Infinity;
    group.traverse(obj=>{
      if(!('geometry' in obj))return;
      const geometry=obj.geometry as BufferGeometry;
      geometry.computeBoundingBox();
      const b=geometry.boundingBox!;
      minimum=Math.min(minimum,b.min.y);
      expect(b.min.y).toBeGreaterThanOrEqual(-.015);
      expect(b.max.y).toBeLessThan(.34);
      expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(.176);
      expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(.155);
    });
    expect(minimum).toBeLessThan(.002);
  }
});

it.each(['B1-18','B1-19'])('rebrands both faces of the existing overhead sign at %s',id=>{
  const d=LEVELS.find(x=>x.label==='B1')!;
  const room=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),hasSuppliedSign:vi.fn(()=>true),sign:vi.fn()};
  storeFront(new Atelier(),d,room,{print} as unknown as Mill,true);
  expect(print.suppliedSign.mock.calls.filter(([key])=>key===id)).toHaveLength(2);
  expect(print.sign.mock.calls.some(call=>call.includes(room.s.name))).toBe(false);
});
