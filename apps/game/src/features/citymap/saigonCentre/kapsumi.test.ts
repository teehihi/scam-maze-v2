import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { includes } from './geometry';
import { cuts, LEVELS, ORIGIN_X, ORIGIN_Z } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { kapsumiCapsule, kapsumiItem, kapsumiUnit } from './kapsumi';
import { brandAtlasCell } from './brandAtlas';

const floor=LEVELS.find(d=>d.label==='L3')!;
const plan=floorPlan(floor),room=plan.rooms.find(r=>r.s.id===kapsumiUnit)!;
describe('KAPSUMI department toy showroom',()=>{
  it('leaves the toy department and fourteen fixtures plus till on the original layout',()=>{
    expect(room.s).toMatchObject({name:'NẮP',displayName:'KAPSUMI',use:'toys',form:'department',variant:871});
    expect(room.s.width).toBeCloseTo(13.25,4);
    expect(room.s.depth).toBeCloseTo(9.59,4);
    expect(room.s.entry).toBeCloseTo(7.7,4);
    expect(room.s.front.x).toBeCloseTo(11.4,4);
    expect(room.items.map(i=>i.kind)).toEqual([...Array(7).fill('wall'),'cabinet','cabinet','cash',...Array(5).fill('cabinet')]);
    expect(room.items.filter(i=>i.kind==='wall').slice(0,3).every(i=>i.depth===.711)).toBe(true);
    expect(room.items.filter(i=>i.kind==='wall').slice(3).every(i=>i.depth===.66)).toBe(true);
    expect(room.items.filter(i=>i.kind==='cabinet').every(i=>i.depth===1.14)).toBe(true);
    expect(brandAtlasCell(36)).toEqual([812,108,126,42]);
  });
  it('uses original signage consistently and installs static sample models, only in this bay',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===kapsumiUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    expect(kapsumiItem({...c,s:plan.rooms.find(r=>r.s.id==='L3-11')!.s},room.items[0])).toBe(false);
    expect(kapsumiItem({...c,s:plan.rooms.find(r=>r.s.id==='L3-13')!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(24);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===kapsumiUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled();
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([key])=>key.startsWith('KAPSUMI capsule '))).toHaveLength(186);
    expect(put.mock.calls.filter(([key])=>key.startsWith('KAPSUMI open shell '))).toHaveLength(42);
    expect(put.mock.calls.filter(([key])=>key.startsWith('KAPSUMI exhibit '))).toHaveLength(42);
  });
  it('makes physically split capsule samples rather than printed discs',()=>{
    const m=new ShaderMaterial();
    try{
      for(const open of [false,true]){
        const a=new Atelier();kapsumiCapsule(a,1,open);
        expect(a.triangles).toBeGreaterThan(120);
        const mesh=a.emit(new Group(),{solid:m,clear:m,shadow:m},'physical split capsule sample');
        try {
          const b=new Box3().setFromObject(mesh,true);
          expect(b.min.y).toBeCloseTo(0,3);
          expect(b.max.y).toBeCloseTo(open?.067:.123,3);
          expect(b.max.x).toBeCloseTo(open?.167:.067,3);
          expect(b.max.z-b.min.z).toBeLessThan(.14);
        }finally{discardBatch(mesh);}
      }
    }finally{m.dispose();}
  });
  it('keeps all camera positions off L3 voids and fitted collisions',()=>{
    for(const [x,z] of [[514.10,-50.90],[523.72,-50.36],[527.08,-50.45],[528.4,-50.602]]) {
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(poly=>includes(poly,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
