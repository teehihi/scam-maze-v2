import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { casework,type Joinery } from './casework';
import { createIndex,floorPlan,furnish } from './fit';
import { point } from './geometry';
import { loomfiveBag,loomfiveUnit } from './loomfive';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS[1],rooms=floorPlan(deck).rooms,room=rooms.find(({s})=>s.id===loomfiveUnit)!;
describe('LOOMFIVE B1-20 accessory island',()=>{
  it('retains two low cabinets, no perimeter walls and open viewing on each long face',()=>{
    const {s,items,walls}=room;
    expect(s).toMatchObject({id:'B1-20',name:'DỆT',displayName:'LOOMFIVE',use:'bags',form:'island'});
    expect(s.front.x).toBeCloseTo(-25.8,4);
    expect(s.front.z).toBeCloseTo(-3.43,4);
    expect(s.width).toBeCloseTo(8.68,4);
    expect(s.depth).toBeCloseTo(2.85,4);
    expect(s.entry).toBeCloseTo(8.68,4);
    expect(walls).toHaveLength(0);
    expect(items.map(i=>i.kind)).toEqual(['cabinet','cabinet']);
    expect(items).toEqual(furnish({...s,displayName:s.name}).items);
    for(const i of items){
      expect(i.b.width).toBeCloseTo(4.12,4);
      expect(i.depth).toBeCloseTo(1.54,4);
    }
    const index=createIndex();
    for(const i of items)index.add(i);
    for(const v of [-.30,s.depth+.30])for(const u of [-3,-1,0,1,3])
      expect(index.blocked(...point(s.front,u,v),.30)).toBe(false);
    expect(index.blocked(items[0].b.x,items[0].b.z,.30)).toBe(true);
    expect(rooms.find(({s})=>s.id==='B1-14')?.s.displayName).toBe('EVORIAN LEATHER');
  });
  it('uses its own original mark on both canopy faces and stock labels, with no generic bags',()=>{
    const {s,items}=room,a=new Atelier();
    const put=vi.fn<Joinery['put']>();
    const print={hasSuppliedSign:(id:string)=>id===loomfiveUnit,
      suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    storeFront(a,deck,room,c.mill,true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(2);
    for(const i of items)casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===loomfiveUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(60);
    expect(put.mock.calls.every(([key])=>key.startsWith('LOOMFIVE textile '))).toBe(true);
    expect([...new Set(put.mock.calls.map(([key])=>key.split(' ')[2]))].sort()).toEqual(['0','1','2']);
    expect(print.sign).not.toHaveBeenCalled();
  });
  it('bounds all fabric silhouettes on the sales decks',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(const kind of [0,1,2]){
        const a=new Atelier();
        loomfiveBag(a,kind,kind+1);
        const group=a.emit(new Group(),studio,'loomfive textile bag');
        try{
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeGreaterThan(.25);
          expect(q.max.y).toBeLessThan(.346);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.194);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.096);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
