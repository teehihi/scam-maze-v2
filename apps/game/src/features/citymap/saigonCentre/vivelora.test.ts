import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {Atelier,axis,discardBatch,locate,yawOf} from './atelier';
import type {Joinery} from './casework';
import {floorPlan,furnish} from './fit';
import {LEVELS} from './plan';
import {interiorScheme} from './shopStyles';
import {storeFront} from './storeFront';
import type {Mill} from './studio';
import {viveloraItem,viveloraUnit} from './vivelora';

const d=LEVELS.find(x=>x.label==='L2')!, rooms=floorPlan(d).rooms;
const room=rooms.find(x=>x.s.id===viveloraUnit)!;
function printMock(){return {
  suppliedSign:vi.fn((..._args:unknown[])=>true),
  sign:vi.fn(),poster:vi.fn(),hasSuppliedSign:(id:string)=>id===viveloraUnit,
};}

it('keeps the original CỎ shoe-shop floor, access, fixture centres and fitting seat',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'CỎ',displayName:'VIVELORA',use:'shoes',form:'shop',variant:846});
  expect(s.width).toBeCloseTo(7.84,6);
  expect(s.depth).toBeCloseTo(7.02,6);
  expect(s.entry).toBeCloseTo(2.8616,6);
  const before=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(before.items);
  expect(room.walls).toEqual(before.walls);
  expect(room.items.map(x=>x.kind)).toEqual(['wall','wall','wall','wall','plinth','plinth','cash','seat']);
});

it('uses family-specific knit flats and scoped signs on the old fascia, blade, window and till spots',()=>{
  const s=room.s,print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(3);
  expect(print.suppliedSign.mock.calls.every(args=>args[0]===viveloraUnit)).toBe(true);
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(viveloraItem(c,i)).toBe(true);
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===viveloraUnit)).toBe(true);
  }
  expect(branded).toEqual(['wall:0','wall:1','plinth:4','plinth:5','cash:6']);
  for(const label of ['almond ballet','square toe','knit strap'])
    expect(put.mock.calls.some(([key])=>key.includes(label))).toBe(true);
  expect(put.mock.calls.every(([key])=>key.startsWith('VIVELORA'))).toBe(true);
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['KNIT FIT','FLEXIBLE FLATS']);
  expect(print.poster).not.toHaveBeenCalled();
});

it('never dispatches VIVELORA into neighboring cosmetics, fashion or other shoes',()=>{
  const print=printMock(),a=new Atelier(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L2-25','L2-38','L2-39','L2-40','L2-41','L2-42','L2-44']){
    const r=rooms.find(x=>x.s.id===id)!;
    expect(r.s.displayName).not.toBe('VIVELORA');
    const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
    for(const i of r.items)expect(viveloraItem(c,i)).toBe(false);
  }
  expect(put).not.toHaveBeenCalled();
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('keeps the rendered fitting seat, cupboards and every assembled shoe inside original fixture extents',()=>{
  const material=new T.ShaderMaterial(),fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),s=room.s,print=printMock(),mill={print} as unknown as Mill;
      const measure=(kit:Atelier,m?:T.Matrix4)=>{
        const group=kit.emit(new T.Group(),fake,'Vivelora bounded fixture');
        try{
          const box=new T.Box3().setFromObject(group);
          if(m)box.applyMatrix4(m);
          expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.018);
          expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.018);
          expect(box.min.y).toBeGreaterThanOrEqual(0);
          expect(box.max.y).toBeLessThan(i.kind==='wall'?2.825:i.kind==='seat'?.47:i.kind==='cash'?1.51:1.25);
        }finally{discardBatch(group);}
      };
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,mill,put(_key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
        const stage=new Atelier();make(stage);
        const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
        measure(stage,m);
      }} satisfies Joinery;
      expect(viveloraItem(c,{...i,b:axis(0,0,0,i.b.width)})).toBe(true);
      measure(a);
    }
  }finally{material.dispose();}
});
