import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { b2Dining,b2FoodItem } from './b2Dining';
import { casework,type Joinery } from './casework';
import { floorPlan } from './fit';
import { katsuIoriTray,katsuIoriUnit } from './katsuIori';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS[0],rooms=floorPlan(deck).rooms,room=rooms.find(({s})=>s.id===katsuIoriUnit)!;
describe('KATSU IORI B2-10',()=>{
  it('retains its authored diagonal frontage and four booths before the Japanese noodle return',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'B2-10',name:'HỘI QUÁN',displayName:'KATSU IORI',use:'dining',form:'shop'});
    expect(s.width).toBeCloseTo(8.97,4);
    expect(s.depth).toBeCloseTo(10.73,4);
    expect(s.entry).toBeCloseTo(3.27405,4);
    expect(items.map(i=>i.kind)).toEqual(['kitchen','kitchen','host','booth','booth','booth','booth','plant']);
    expect(rooms.find(({s})=>s.id==='B2-11')?.s.displayName).toBe('BAIKO KEN');
  });
  it('puts only brand-specific meals on the existing booths and repeats the art solely on host and rear header',()=>{
    const {s,items}=room,a=new Atelier();
    const put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    for(const i of items)if(i.kind!=='plant') b2FoodItem(deck,i)?b2Dining(c,i):casework(c,room,i);
    expect(put.mock.calls.filter(([key])=>key.startsWith('KATSU IORI panko tray '))).toHaveLength(8);
    expect(put.mock.calls.some(([key])=>key.startsWith('B2 serving '))).toBe(false);
    expect(print.suppliedSign.mock.calls.map(([id])=>id)).toEqual([katsuIoriUnit,katsuIoriUnit]);
  });
  it('keeps the two tray forms flat on the tabletop and bounded',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(const variant of [0,1]){
        const a=new Atelier();
        katsuIoriTray(a,variant);
        const group=a.emit(new Group(),studio,'katsu iori tray');
        try{
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeGreaterThan(.090);
          expect(q.max.y).toBeLessThan(.110);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.317);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.201);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
