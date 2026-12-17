import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { clovettaItem, clovettaUnit, clovettaWrap } from './clovetta';
import { floorPlan } from './fit';
import { includes } from './geometry';
import { cuts,LEVELS,ORIGIN_X,ORIGIN_Z } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { brandAtlasCell } from './brandAtlas';

const floor=LEVELS.find(d=>d.label==='L2')!;
const plan=floorPlan(floor),room=plan.rooms.find(r=>r.s.id===clovettaUnit)!;
describe('CLOVETTA wrap apparel',()=>{
  it('keeps BƯỞI, its window pads, twelve fixtures and existing entrance geometry',()=>{
    expect(room.s).toMatchObject({name:'BƯỞI',displayName:'CLOVETTA',use:'fashion',form:'shop',variant:530});
    expect(room.s.width).toBeCloseTo(8.05,4);
    expect(room.s.depth).toBeCloseTo(9.12,4);
    expect(room.s.entry).toBeCloseTo(2.93825,4);
    expect(room.s.front.x).toBeCloseTo(12.07,4);
    expect(room.items.map(i=>i.kind)).toEqual([...Array(6).fill('wall'),
      'mannequin','mannequin','plinth','cash','plinth','rail']);
    expect(room.items.slice(6,8).every(i=>i.depth===.792)).toBe(true);
    expect(brandAtlasCell(48)).toEqual([410,158,126,42]);
  });
  it('consistently uses supplied original artwork on every approved display and till',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===clovettaUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    for(const id of ['L2-22','L2-24'])
      expect(clovettaItem({...c,s:plan.rooms.find(r=>r.s.id===id)!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(19);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===clovettaUnit)).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
    expect(print.sign).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([id])=>id.startsWith('CLOVETTA rail wrap '))).toHaveLength(30);
    expect(put.mock.calls.filter(([id])=>id.startsWith('CLOVETTA window drape '))).toHaveLength(2);
  });
  it('uses physical crossed folds and separate blouse and asymmetrical midi volumes',()=>{
    const m=new ShaderMaterial(),extents=[];
    try{
      for(const dress of [false,true]){
        const a=new Atelier();
        clovettaWrap(a,dress?2:1,dress,true);
        expect(a.triangles).toBeGreaterThan(190);
        const g=a.emit(new Group(),{solid:m,clear:m,shadow:m},'original wrap silhouette');
        try{
          const b=new Box3().setFromObject(g,true);
          expect(b.max.y).toBeGreaterThan(0);
          expect(b.max.x-b.min.x).toBeLessThan(.62);
          expect(b.max.z-b.min.z).toBeLessThan(.29);
          extents.push(b.min.y);
        } finally{discardBatch(g);}
      }
      expect(extents[0]).toBeCloseTo(-.614,3);
      expect(extents[1]).toBeLessThan(-1.10);
    }finally{m.dispose();}
  });
  it('places all four native capture poses outside fixtures and floor openings',()=>{
    for(const [x,z] of [[517.2,3.7],[522.43,3.87],[526.05,3.72],[518.2,5.3]]){
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(p=>includes(p,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
