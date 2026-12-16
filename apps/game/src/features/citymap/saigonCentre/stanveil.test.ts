import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { includes } from './geometry';
import { cuts,LEVELS,ORIGIN_X,ORIGIN_Z } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { stanveilItem, stanveilUnit, stanveilVessel } from './stanveil';
import { brandAtlasCell } from './brandAtlas';

const floor=LEVELS.find(d=>d.label==='L3')!;
const plan=floorPlan(floor),room=plan.rooms.find(r=>r.s.id===stanveilUnit)!;
describe('STANVEIL insulated drinkware island',()=>{
  it('keeps the compact LÁ NƯỚC bay, three display cases and public clearance',()=>{
    expect(room.s).toMatchObject({name:'LÁ NƯỚC',displayName:'STANVEIL',use:'home',form:'island',variant:223});
    expect(room.s.width).toBeCloseTo(10.11,4);
    expect(room.s.depth).toBeCloseTo(1.75,4);
    expect(room.s.front.z).toBeCloseTo(6.97,4);
    expect(room.items.map(i=>i.kind)).toEqual(['cabinet','cabinet','cabinet']);
    expect(room.items.every(i=>i.depth===1.54&&Math.abs(i.b.width-3.15)<.00001)).toBe(true);
    expect(brandAtlasCell(40)).toEqual([1348,108,126,42]);
    expect(plan.rooms.find(r=>r.s.id==='L3-50')!.s.displayName).toBe('FUJIFRAME');
  });
  it('uses the original mark on every tenant face and only original, distinct physical stock',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===stanveilUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    expect(stanveilItem({...c,s:plan.rooms.find(r=>r.s.id==='L3-50')!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(8);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===stanveilUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled();
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([id])=>id.startsWith('STANVEIL travel pack '))).toHaveLength(60);
    expect(put.mock.calls.filter(([id])=>id.startsWith('STANVEIL shelf vessel '))).toHaveLength(12);
    for(let i=0;i<3;i++)
      expect(put.mock.calls.filter(([id])=>id.startsWith('STANVEIL display vessel '+i+' '))).toHaveLength(12);
  });
  it('distinguishes the latch cup, web loop bottle and ribbed threaded flask without widening fixtures',()=>{
    const m=new ShaderMaterial(),height=[];
    try{
      for(const type of [0,1,2]){
        const a=new Atelier();stanveilVessel(a,type,type);
        expect(a.triangles).toBeGreaterThan(90);
        const mesh=a.emit(new Group(),{solid:m,clear:m,shadow:m},'distinct insulated bottle stock');
        try{
          const b=new Box3().setFromObject(mesh,true);
          expect(b.min.y).toBeCloseTo(0,4);
          expect(b.max.x-b.min.x).toBeLessThan(.240);
          expect(b.max.z-b.min.z).toBeLessThan(.160);
          height.push(b.max.y);
        } finally{discardBatch(mesh);}
      }
      expect(height[0]).toBeCloseTo(.283,3);
      expect(height[1]).toBeGreaterThan(.50);
      expect(height[2]).toBeCloseTo(.358,3);
    }finally{m.dispose();}
  });
  it('keeps each proposed photo pose out of L3 fixtures and atrium voids',()=>{
    for(const [x,z] of [[498.415,-28.44],[504.8,-27.5],[496.31,-27.32],[502.8,-23.55]]){
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(p=>includes(p,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
