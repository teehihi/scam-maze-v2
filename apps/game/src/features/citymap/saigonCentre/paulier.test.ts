import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,axis,discardBatch,locate,yawOf } from './atelier';
import type { Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { paulierItem,paulierUnit } from './paulier';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(x=>x.label==='L2')!, rooms=floorPlan(d).rooms;
const room=rooms.find(r=>r.s.id===paulierUnit)!;
function printMock(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),
    sign:vi.fn(),poster:vi.fn(),hasSuppliedSign:(id:string)=>id===paulierUnit,
  };
}
it('preserves the original bakery-café geometry, fitting schedule and seed',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'BỘT MÌ',displayName:'PAULIER',use:'cafe',form:'shop',variant:894});
  expect(s.width).toBeCloseTo(8.88,6);
  expect(s.depth).toBeCloseTo(10.08,6);
  expect(s.entry).toBeCloseTo(3.2412,6);
  const before=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(before.items);
  expect(room.walls).toEqual(before.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['kitchen','kitchen','counter','table','table','table','table','plant']);
});

it('uses the new image on the fascia, existing blade, pastry checkout and backbar only',()=>{
  const s=room.s,print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(3);
  expect(print.suppliedSign.mock.calls.every(args=>args[0]===paulierUnit)).toBe(true);
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(paulierItem(c,i)).toBe(i.kind!=='plant');
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===paulierUnit)).toBe(true);
  }
  expect(branded).toEqual(['kitchen:1','counter:2']);
  expect(put.mock.calls.map(x=>x[0])).toEqual(['PAULIER espresso','PAULIER prep basin']);
  expect(print.sign).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
});

it('does not change adjacent clothes or the separate French-parody unrelated leases',()=>{
  for(const id of ['L2-02','L2-03','L2-05','L2-06','L2-08','L2-15']){
    const r=rooms.find(x=>x.s.id===id)!;
    expect(r.s.displayName).not.toBe('PAULIER');
    const print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
    for(const i of r.items)expect(paulierItem(c,i)).toBe(false);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  }
});

it('keeps real pastry fixtures, loose display props and bistro seating inside their footprints',()=>{
  const material=new T.ShaderMaterial(),fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),s=room.s,print=printMock(),mill={print} as unknown as Mill;
      const fit=(box:T.Box3)=>{
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.02);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.02);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
      };
      const measure=(kit:Atelier,m?:T.Matrix4)=>{
        const group=kit.emit(new T.Group(),fake,`Paulier fixture ${i.kind}`);
        try{
          const bound=new T.Box3().setFromObject(group);
          if(m)bound.applyMatrix4(m);
          fit(bound);
          expect(bound.max.y).toBeLessThan(i.kind==='table'?1.20:3.001);
        }finally{discardBatch(group);}
      };
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,mill,put(_key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
        const stage=new Atelier();make(stage);
        const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
        measure(stage,m);
      }} satisfies Joinery;
      if(paulierItem(c,{...i,b:axis(0,0,0,i.b.width)}))measure(a);
    }
  }finally{material.dispose();}
});
