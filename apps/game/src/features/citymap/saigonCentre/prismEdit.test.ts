import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { type Joinery } from './casework';
import { createIndex,floorPlan,furnish } from './fit';
import { point } from './geometry';
import { LEVELS } from './plan';
import { prismEditTester,prismEditUnit } from './prismEdit';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { hasVanity,vanityCounter } from './vanity';

const deck=LEVELS[1],rooms=floorPlan(deck).rooms,room=rooms.find(({s})=>s.id===prismEditUnit)!;
describe('PRISM EDIT B1-30',()=>{
  it('keeps exactly three open sales podiums and both visitor approach lines',()=>{
    const {s,items,walls}=room;
    expect(s).toMatchObject({id:'B1-30',name:'MÀU',displayName:'PRISM EDIT',use:'cosmetics',form:'island'});
    expect(s.width).toBeCloseTo(10.21,4);
    expect(s.depth).toBeCloseTo(2.65,4);
    expect(s.entry).toBeCloseTo(10.21,4);
    expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales']);
    expect(items).toEqual(furnish({...s,displayName:s.name}).items);
    expect(walls).toHaveLength(0);
    const index=createIndex();
    for(const i of items)index.add(i);
    for(const v of [-.35,s.depth+.35]) for(const u of [-4,-2,0,2,4])
      expect(index.blocked(...point(s.front,u,v),.30)).toBe(false);
    expect(index.blocked(items[0].b.x,items[0].b.z,.30)).toBe(true);
    expect(rooms.find(({s})=>s.id==='B1-31')?.s).toMatchObject({name:'BỘT',displayName:'LUXI LOOP'});
    expect(rooms.find(({s})=>s.id==='B1-32')?.s.displayName).toBe('MIRROR CRATE');
  });
  it('uses original marks on both fascia faces and the six sales faces, with three visibly different product testers',()=>{
    const {s,items}=room,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={hasSuppliedSign:(id:string)=>id===prismEditUnit,
      suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    storeFront(a,deck,room,c.mill,true);
    expect(hasVanity(s)).toBe(true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4); // actual hanging front/back and end blades
    for(const i of items)vanityCounter(c,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(12); // eight counter fronts and service plate faces
    expect(print.suppliedSign.mock.calls.every(([id])=>id===prismEditUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(12);
    expect(put.mock.calls.every(([key])=>key.startsWith('PRISM EDIT tester '))).toBe(true);
    expect([...new Set(put.mock.calls.map(([key])=>key.split(' ')[3]))].sort()).toEqual(['0','1','2']);
    expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['COLOR TESTERS','COLOR TESTERS','SKINCARE','SKINCARE','DAILY SPF','DAILY SPF']);
  });
  it('keeps tester stock inside its stock bounds and resting on each organized tray',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(let kind=0;kind<3;kind++){
        const a=new Atelier();
        prismEditTester(a,kind,kind);
        const group=a.emit(new Group(),studio,'prism edit tester');
        try{
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeGreaterThan(.17);
          expect(q.max.y).toBeLessThan(.35);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.324);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.224);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
