import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import type { Joinery } from './casework';
import { createIndex,floorPlan,furnish } from './fit';
import { point } from './geometry';
import { luxiLoopTray,luxiLoopUnit } from './luxiLoop';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { hasVanity,vanityCounter } from './vanity';

const deck=LEVELS[1],rooms=floorPlan(deck).rooms,room=rooms.find(({s})=>s.id===luxiLoopUnit)!;
describe('LUXI LOOP B1-31',()=>{
  it('keeps exactly three authored open podiums, no partitions, and two clear public sides',()=>{
    const {s,items,walls}=room;
    expect(s).toMatchObject({id:'B1-31',name:'BỘT',displayName:'LUXI LOOP',use:'cosmetics',form:'island'});
    expect(s.width).toBeCloseTo(11.77,4);
    expect(s.depth).toBeCloseTo(2.45,4);
    expect(s.entry).toBeCloseTo(11.77,4);
    expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales']);
    expect(items).toEqual(furnish({...s,displayName:s.name}).items);
    expect(walls).toHaveLength(0);
    const index=createIndex();
    for(const i of items)index.add(i);
    for(const v of [-.35,s.depth+.35])for(const u of [-4,-2,0,2,4])
      expect(index.blocked(...point(s.front,u,v),.30)).toBe(false);
    expect(index.blocked(items[0].b.x,items[0].b.z,.30)).toBe(true);
    expect(rooms.find(({s})=>s.id==='B1-30')?.s.displayName).not.toBe('LUXI LOOP');
    expect(rooms.find(({s})=>s.id==='B1-32')?.s.displayName).toBe('MIRROR CRATE');
  });
  it('mounts original graphics through the actual vanity upline and display path, with tools rather than cosmetic palettes',()=>{
    const {s,items}=room,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={hasSuppliedSign:(id:string)=>id===luxiLoopUnit,
      suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    storeFront(a,deck,room,c.mill,true);
    expect(hasVanity(s)).toBe(true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4);
    for(const i of items)vanityCounter(c,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(12);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===luxiLoopUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(13);
    const stock=put.mock.calls.map(([key])=>key);
    expect(stock.filter(key=>key.startsWith('LUXI LOOP device '))).toHaveLength(12);
    expect(stock.includes('LUXI LOOP demo dock')).toBe(true);
    expect([...new Set(stock.filter(key=>key.startsWith('LUXI LOOP device ')).map(key=>key.split(' ')[3]))].sort()).toEqual(['0','1','2']);
    expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['CLEANSING DEVICES','CLEANSING DEVICES','FACIAL MASSAGE','FACIAL MASSAGE','TRAVEL DOCKS','TRAVEL DOCKS']);
  });
  it('keeps all three complete demo families touching their trays and within stock dimensions',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(let kind=0;kind<3;kind++){
        const a=new Atelier();
        luxiLoopTray(a,kind,kind);
        const group=a.emit(new Group(),studio,'luxi loop testers');
        try{
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeGreaterThan(.203);
          expect(q.max.y).toBeLessThan(.33);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.334);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.216);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
