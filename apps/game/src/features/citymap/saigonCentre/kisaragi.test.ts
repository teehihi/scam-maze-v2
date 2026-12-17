import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { b2Dining,b2FoodItem } from './b2Dining';
import { casework,type Joinery } from './casework';
import { createIndex,floorPlan,furnish } from './fit';
import { point } from './geometry';
import { kisaragiTray,kisaragiUnit } from './kisaragi';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS[0],rooms=floorPlan(deck).rooms,room=rooms.find(({s})=>s.id===kisaragiUnit)!;
describe('KISARAGI SWEETS B2-24',()=>{
  it('preserves the same island, four glass service cases, spine and external viewing footprints',()=>{
    const {s,items,walls}=room;
    expect(s).toMatchObject({id:'B2-24',name:'MƠ',displayName:'KISARAGI SWEETS',use:'bakery',form:'island'});
    expect(s.width).toBeCloseTo(7.47,4);
    expect(s.depth).toBeCloseTo(3.69,4);
    expect(s.entry).toBeCloseTo(7.47,4);
    expect(walls).toHaveLength(0);
    expect(items.map(i=>i.kind)).toEqual(['counter','counter','counter','counter','screen']);
    expect(items).toEqual(furnish({...s,displayName:s.name}).items);
    const index=createIndex();
    for(const i of items)index.add(i);
    for(const v of [-.35,s.depth+.35]) for(const u of [-3,-1,0,1,3]) {
      expect(index.blocked(...point(s.front,u,v),.30)).toBe(false);
    }
    expect(index.blocked(items[0].b.x,items[0].b.z,.30)).toBe(true);
    expect(rooms.find(({s})=>s.id==='B2-25')?.s.displayName).toBe('SAOBITE');
  });
  it('uses only the original art and confectionery across the cases and former generic screen',()=>{
    const {s,items}=room,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={hasSuppliedSign:(id:string)=>id===kisaragiUnit,
      suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    storeFront(a,deck,room,c.mill,true);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    // This authored narrow aisle deliberately has no suspended canopy.
    for(const i of items)b2FoodItem(deck,i)?b2Dining(c,i):casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===kisaragiUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(24);
    expect(put.mock.calls.every(([key])=>key.startsWith('KISARAGI SWEETS wagashi shelf '))).toBe(true);
    expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['DORAYAKI  ·  WAGASHI','DORAYAKI  ·  WAGASHI']);
  });
  it('keeps preview foods and presentation gifts inside the case shelf and touching their tray',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(let kind=0;kind<6;kind++){
        const a=new Atelier();
        kisaragiTray(a,kind);
        const group=a.emit(new Group(),studio,'kisaragi sweets preview');
        try{
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeGreaterThan(.067);
          expect(q.max.y).toBeLessThan(.126);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.319);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.204);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
