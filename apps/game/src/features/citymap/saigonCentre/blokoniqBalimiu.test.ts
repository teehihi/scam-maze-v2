import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { balimiuRaincoat, balimiuUnit, blokoniqTown, blokoniqUnit, familyPairItem } from './blokoniqBalimiu';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const floor=LEVELS.find(d=>d.label==='L3')!;
const rooms=floorPlan(floor).rooms;
function setup(id:string){
  const room=rooms.find(r=>r.s.id===id)!,s=room.s,a=new Atelier();
  const put=vi.fn<Joinery['put']>();
  const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
    hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===id),
    sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
  const mill={print} as unknown as Mill;
  const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
  return {room,c,put,print};
}
describe('L3 family toys and kidswear pair',()=>{
  it('retains the original uses, variants and island fittings',()=>{
    const blocks=setup(blokoniqUnit).room,clothes=setup(balimiuUnit).room;
    expect(blocks.s).toMatchObject({name:'KHỐI',displayName:'BLOKONIQ',variant:284,use:'toys',form:'island'});
    expect(clothes.s).toMatchObject({name:'NẮNG MAI',displayName:'BALIMIU KIDS',variant:670,use:'kids',form:'island'});
    expect(blocks.items.map(i=>i.kind)).toEqual(['cabinet','cabinet']);
    expect(clothes.items.map(i=>i.kind)).toEqual(['rail','plinth','rail']);
    expect(blocks.s.front.x).toBeCloseTo(.71,5);
    expect(clothes.s.front.x).toBeCloseTo(-10.655,5);
    expect(blocks.items[0].depth).toBeCloseTo(1.54,5);
    expect(clothes.items[1].b.width).toBeCloseTo(3.19,5);
  });
  it('shows new brand art only on the existing fascia/fixture faces and distinct toy/apparel stock',()=>{
    const toys=setup(blokoniqUnit),wear=setup(balimiuUnit);
    for(const {room,c,print} of [toys,wear]){
      storeFront(c.a,floor,room,c.mill,true);
      for(const i of room.items)familyCase(c,room,i);
      expect(print.suppliedSign).toHaveBeenCalled();
      expect(print.suppliedSign.mock.calls.every(([id])=>id===room.s.id)).toBe(true);
      expect(print.poster).not.toHaveBeenCalled();
    }
    expect(toys.print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(wear.print.suppliedSign).toHaveBeenCalledTimes(8);
    expect(toys.put.mock.calls.filter(([key])=>key.startsWith('BLOKONIQ carton '))).toHaveLength(56);
    expect(toys.put.mock.calls.filter(([key])=>key.startsWith('BLOKONIQ built town '))).toHaveLength(6);
    expect(wear.put.mock.calls.filter(([key])=>key.startsWith('BALIMIU raincoat '))).toHaveLength(16);
    expect(wear.put.mock.calls.filter(([key])=>key.startsWith('BALIMIU rain boot '))).toHaveLength(4);
    expect(wear.put.mock.calls.filter(([key])=>key.startsWith('BALIMIU folded shell '))).toHaveLength(8);
    expect(familyPairItem({...toys.c,s:rooms.find(r=>r.s.id==='L3-11')!.s},toys.room.items[0])).toBe(false);
  });
  it('fits assembled models and physically hung raincoats within the existing pods',()=>{
    const material=new ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
    try{
      for(const [m,d,low,high] of [
        [(a:Atelier)=>blokoniqTown(a,1),[.650,.486,.405],-.002,.005],
        [(a:Atelier)=>blokoniqTown(a,2),[.650,.486,.405],-.002,.005],
        [(a:Atelier)=>balimiuRaincoat(a,0,true),[.615,.745,.181],-.725,-.665],
      ] as const){
        const a=new Atelier();m(a);
        const mesh=a.emit(new Group(),studio,'family retail stock');
        try{
          const b=new Box3().setFromObject(mesh,true);
          expect(b.min.y).toBeGreaterThan(low);
          expect(b.min.y).toBeLessThan(high);
          [b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z].forEach((n,j)=>expect(n).toBeLessThan(d[j]));
        }finally{discardBatch(mesh);}
      }
    }finally{material.dispose();}
  });
});
