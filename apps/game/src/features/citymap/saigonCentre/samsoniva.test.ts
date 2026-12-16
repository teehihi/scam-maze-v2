import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { samsonivaUnit, samsonivaLuggage, samsonivaItem } from './samsoniva';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS[5], rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===samsonivaUnit)!;

describe('SAMSONIVA L4-21 travel shop', () => {
  it('retains the east-facing luggage bay and ten approved fixtures', () => {
    const {s,items}=room;
    expect(s).toMatchObject({ id:'L4-21',name:'LĂN',displayName:'SAMSONIVA',use:'luggage',form:'shop',variant:638 });
    expect(s.front.x).toBeCloseTo(-25.18,4);
    expect(s.front.z).toBeCloseTo(26.025,4);
    expect(s.width).toBeCloseTo(10.63,4);
    expect(s.depth).toBeCloseTo(7.34,4);
    expect(s.entry).toBeCloseTo(3.87995,4);
    expect(items.map(i=>i.kind)).toEqual([...Array(6).fill('wall'),'plinth','plinth','cash','cabinet']);
    expect(items[0].b.width).toBeCloseTo(5.037,4);
    expect(items[7].depth).toBeCloseTo(.792,4);
    expect(items[8].b.x).toBeCloseTo(-28.695,4);
    expect(items[8].b.z).toBeCloseTo(23.3875,4);
    expect(items[9].b.width).toBeCloseTo(3.1,4);
    expect(rooms.find(({s})=>s.id==='L4-22')?.s.displayName).toBe('TẦN');
  });

  it('replaces only this tenant’s stock, bay headers, window signage and actual checkout mark', () => {
    const {s,items}=room,a=new Atelier();
    const put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    const adjacent=rooms.find(({s})=>s.id==='L4-22')!.s;
    expect(samsonivaItem({...c,s:adjacent},items[0])).toBe(false);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    for(const i of items) casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(9);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===samsonivaUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(96);
    expect(put.mock.calls.every(([key])=>key.startsWith('SAMSONIVA travel '))).toBe(true);
    expect(put.mock.calls.filter(([key])=>key.endsWith('true'))).toHaveLength(2);
  });

  it('keeps molded shells and fabric specimens within existing stock slots and wheels near the floor', () => {
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try {
      for(let style=0;style<3;style++) {
        for(const extended of [false,true]) {
          const a=new Atelier();
          samsonivaLuggage(a,style,style+1,extended);
          const group=a.emit(new Group(),studio,'samsoniva luggage');
          try {
            const q=new Box3().setFromObject(group,true);
            expect(q.min.y).toBeCloseTo(0,2);
            expect(q.max.y).toBeLessThan(extended ? 1.01 : .759);
            expect(q.max.y).toBeGreaterThan(extended ? .90 : .65);
            expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.242);
            expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.181);
          } finally {discardBatch(group);}
        }
      }
    } finally {mat.dispose();}
  });
});
