import { Box3,Group,ShaderMaterial } from 'three';
import { describe,expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { bosoundItem,bosoundProduct,bosoundUnit } from './bosound';
import { casework,type Joinery } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS[5],rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===bosoundUnit)!;

describe('BOSOUND L4-22 audio room',()=>{
  it('keeps the approved east entrance, clearance and fixture layout',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'L4-22',name:'TẦN',displayName:'BOSOUND',use:'audio',form:'shop'});
    expect(s.front.x).toBeCloseTo(-25.18,4);
    expect(s.front.z).toBeCloseTo(34.55,4);
    expect(s.width).toBeCloseTo(6.26,4);
    expect(s.depth).toBeCloseTo(7.34,4);
    expect(items.map(i=>i.kind)).toEqual([...Array(6).fill('wall'),'plinth','plinth','cash']);
    expect(items[0].b.width).toBeCloseTo(2.852,4);
    expect(items[2].b.width).toBeCloseTo(2.557,4);
    expect(items[7].depth).toBeCloseTo(.792,4);
    expect(rooms.find(({s})=>s.id==='L4-21')?.s.displayName).toBe('SAMSONIVA');
  });
  it('reuses the approved room fixtures, uniquely stocking four audio-device kinds',()=>{
    const {s,items}=room,a=new Atelier();
    const put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    expect(bosoundItem({...c,s:rooms.find(({s})=>s.id==='L4-21')!.s},items[0])).toBe(false);
    expect(put).not.toHaveBeenCalled();
    for(const i of items)casework(c,room,i);
    expect(put).toHaveBeenCalledTimes(64);
    expect([...new Set(put.mock.calls.map(([key])=>key.split(' ')[1]))].sort()).toEqual(['0','1','2','3']);
    expect(print.sign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign).toHaveBeenCalledTimes(1);
    expect(print.suppliedSign.mock.calls[0][0]).toBe(bosoundUnit);
  });
  it('puts stock in contact with shelves and inside each authored demo footprint',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try {
      for(const kind of [0,1,2,3]) {
        const a=new Atelier();
        bosoundProduct(a,kind,kind%3);
        const group=a.emit(new Group(),studio,'bosound product');
        try {
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,2);
          expect(q.max.y).toBeLessThan(.35);
          expect(q.max.y).toBeGreaterThan(.05);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.274);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.148);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
