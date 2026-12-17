import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {Atelier,axis,discardBatch} from './atelier';
import type {Joinery} from './casework';
import {floorPlan,furnish} from './fit';
import {project} from './geometry';
import {LEVELS} from './plan';
import {mucOngTamItem,mucOngTamUnit} from './mucOngTam';
import {interiorScheme} from './shopStyles';
import {storeFront} from './storeFront';
import type {Mill} from './studio';
import {b2FixtureBrand} from './tenantIdentity';

const d=LEVELS.find(x=>x.label==='B2')!,rooms=floorPlan(d).rooms;
const room=rooms.find(x=>x.s.id===mucOngTamUnit)!;
function printMock(){return {
  suppliedSign:vi.fn((..._args:unknown[])=>true),
  sign:vi.fn(),poster:vi.fn(),hasSuppliedSign:(id:string)=>id===mucOngTamUnit,
};}

it('preserves the quick-service TÂM noodle seed, original door width, counter and cookline',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'TÂM',displayName:'MỰC ÔNG TÂM',use:'noodles',form:'food',variant:954});
  expect(s.width).toBeCloseTo(8.41,6);
  expect(s.depth).toBeCloseTo(6.13,6);
  expect(s.entry).toBeCloseTo(5.2,6);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['kitchen','counter']);
  expect(room.items.map(i=>project(s.front,i.b.x,i.b.z)[1])).toEqual([expect.closeTo(5.50,5),expect.closeTo(1.49,5)]);
});

it('routes the existing fascia, blade, curtain, cookline and counter through their own mark, not the legacy name',()=>{
  const s=room.s,print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(3);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===mucOngTamUnit)).toBe(true);
  expect(b2FixtureBrand(s.id,s.name,'curtain')).toBe('MỰC ÔNG TÂM');
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['MỰC ÔNG TÂM']);
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(mucOngTamItem(c,i)).toBe(true);
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(x=>x[0]===mucOngTamUnit)).toBe(true);
  }
  expect(branded).toEqual(['kitchen:0','counter:1']);
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['MỰC ÔNG TÂM','HỦ TIẾU MỰC']);
  expect(print.poster).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled(); // purpose-built local geometry, no generic bundled dishes
});

it('does not inject the squid concept into either neighboring lease or other noodles/grill routes',()=>{
  const print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  for(const id of ['B2-11','B2-12','B2-13','B2-14','B2-15','B2-17','B2-37']){
    const r=rooms.find(x=>x.s.id===id)!;
    expect(r.s.displayName).not.toBe('MỰC ÔNG TÂM');
    const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
    for(const i of r.items)expect(mucOngTamItem(c,i)).toBe(false);
  }
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('bounds the built broth, squid, woven front, prep and seasoning trays to their original fixture extents',()=>{
  const material=new T.ShaderMaterial(),fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),s=room.s,print=printMock(),mill={print} as unknown as Mill;
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,put:vi.fn<Joinery['put']>(),mill};
      expect(mucOngTamItem(c,{...i,b:axis(0,0,0,i.b.width)})).toBe(true);
      const group=a.emit(new T.Group(),fake,'Muc Ong Tam retained fixture');
      try{
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.018);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.018);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='kitchen'?3.147:1.46);
      }finally{discardBatch(group);}
    }
  }finally{material.dispose();}
});
