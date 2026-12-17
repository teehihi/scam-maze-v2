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
import { kidfoliaItem, kidfoliaPleated, kidfoliaPolo, kidfoliaUnit } from './kidfolia';
import { brandAtlasCell } from './brandAtlas';

const floor=LEVELS.find(d=>d.label==='L3')!;
const plan=floorPlan(floor),room=plan.rooms.find(r=>r.s.id===kidfoliaUnit)!;
describe('KIDFOLIA curated junior knitwear island',()=>{
  it('retains LEN clearance and all four rails, two plinths and the original screen',()=>{
    expect(room.s).toMatchObject({name:'LEN',displayName:'KIDFOLIA',use:'kids',form:'island',variant:880});
    expect(room.s.width).toBeCloseTo(12.85,4);
    expect(room.s.depth).toBeCloseTo(3.76,4);
    expect(room.s.front.z).toBeCloseTo(-8.07,4);
    expect(room.items.map(i=>i.kind)).toEqual(['rail','rail','plinth','plinth','rail','rail','screen']);
    expect(room.items.slice(0,-1).every(i=>i.depth===1.06&&Math.abs(i.b.width-4.063333)<.00001)).toBe(true);
    expect(room.items[6]).toMatchObject({kind:'screen',depth:.18,b:{width:3.8,z:-9.95}});
    expect(plan.rooms.find(r=>r.s.id==='L3-26')!.s.front.z).toBeCloseTo(-6.01,4);
    expect(brandAtlasCell(44)).toEqual([1884,108,126,42]);
  });
  it('uses approved art on the existing fascia, rails, table and screen, and leaves adjacent tenants alone',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===kidfoliaUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    for(const adjacent of ['L3-25','L3-26','L3-22'])
      expect(kidfoliaItem({...c,s:plan.rooms.find(r=>r.s.id===adjacent)!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(10);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===kidfoliaUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled();
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([id])=>id.startsWith('KIDFOLIA pleated dress '))).toHaveLength(12);
    expect(put.mock.calls.filter(([id])=>id.startsWith('KIDFOLIA knit polo '))).toHaveLength(12);
    expect(put.mock.calls.filter(([id])=>id.startsWith('KIDFOLIA folded knit '))).toHaveLength(8);
    expect(put.mock.calls.filter(([id])=>id.startsWith('KIDFOLIA occasion sample '))).toHaveLength(2);
  });
  it('models different physical garments with distinct sleeve and pleat silhouettes',()=>{
    const m=new ShaderMaterial();
    const models=[(a:Atelier)=>kidfoliaPolo(a,0,false),(a:Atelier)=>kidfoliaPolo(a,1,true),
      (a:Atelier)=>kidfoliaPleated(a,5,false)];
    try{
      for(const [j,build] of models.entries()){
        const a=new Atelier();build(a);
        expect(a.triangles).toBeGreaterThan(120);
        const g=a.emit(new Group(),{solid:m,clear:m,shadow:m},'curated original knitwear');
        try{
          const b=new Box3().setFromObject(g,true);
          expect(b.min.y).toBeCloseTo(j===2?-.784:-.588,3);
          expect(b.max.x-b.min.x).toBeLessThan(.70);
          expect(b.max.z-b.min.z).toBeLessThan(.28);
          if(j===2)expect(b.max.y).toBeLessThan(-.14);
          else expect(b.max.y).toBeGreaterThan(0);
        }finally{discardBatch(g);}
      }
    }finally{m.dispose();}
  });
  it('keeps the four native photo positions in traversable L3 space',()=>{
    for(const [x,z] of [[485.195,-47.45],[485.2,-39.79],[491.83,-43.45],[479.8,-46.56]]){
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(p=>includes(p,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
