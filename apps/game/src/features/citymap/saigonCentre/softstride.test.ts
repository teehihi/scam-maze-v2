import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { casework,type Joinery } from './casework';
import { floorPlan } from './fit';
import { point } from './geometry';
import { LEVELS } from './plan';
import { softstrideItem,softstrideShoe,softstrideUnit } from './softstride';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS[1],plan=floorPlan(deck),room=plan.rooms.find(({s})=>s.id===softstrideUnit)!;
describe('SOFTSTRIDE B1-24 walking shoes',()=>{
  it('preserves the north-facing concession, protected fixture bounds and walking path',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'B1-24',name:'BƯỚC',displayName:'SOFTSTRIDE',use:'shoes',form:'department'});
    expect(s.front.x).toBeCloseTo(-52.185,4);
    expect(s.front.z).toBeCloseTo(11.33,4);
    expect(s.width).toBeCloseTo(6.69,4);
    expect(s.depth).toBeCloseTo(6.28,4);
    expect(s.entry).toBeCloseTo(4.683,4);
    expect(items.map(i=>i.kind)).toEqual(['wall','wall','wall','wall','sales']);
    const clearance=[-.55,-.15,.15,.55,1.15,1.55,2.10];
    expect(clearance.map(v=>plan.blocked(...point(s.front,.28,v),.30))).toEqual(clearance.map(()=>false));
    expect(plan.blocked(items[0].b.x,items[0].b.z,.30)).toBe(true);
    expect(plan.rooms.find(({s})=>s.id==='B1-23')?.s.displayName).toBe('JACQORA');
  });
  it('fits three walking silhouettes to the actual shelves and consultation bench only',()=>{
    const {s,items}=room,a=new Atelier();
    const put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    expect(softstrideItem({...c,s:plan.rooms.find(({s})=>s.id==='B1-23')!.s},items[0])).toBe(false);
    for(const item of items)casework(c,room,item);
    expect(put).toHaveBeenCalledTimes(114);
    expect(print.suppliedSign.mock.calls.map(([k])=>k)).toEqual([softstrideUnit,softstrideUnit]);
    expect(print.sign).toHaveBeenCalledTimes(3);
    expect(put.mock.calls.every(([key])=>key.startsWith('SOFTSTRIDE cushioned '))).toBe(true);
    expect([...new Set(put.mock.calls.map(([key])=>key.split(' ')[2]))].sort()).toEqual(['0','1','2']);
  });
  it('seats every foam outsole on its display and stays within intended stock depth',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(const style of [0,1,2]){
        const a=new Atelier();
        softstrideShoe(a,style,style+1);
        const group=a.emit(new Group(),studio,'softstride shoe');
        try{
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,2);
          expect(q.max.y).toBeGreaterThan(.082);
          expect(q.max.y).toBeLessThan(.114);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.066);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.168);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
