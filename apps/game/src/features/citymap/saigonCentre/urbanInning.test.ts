import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { inningItem, inningShoe, inningUnit } from './urbanInning';

const deck=LEVELS.find(d=>d.label==='L3')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===inningUnit)!;
describe('URBAN INNING retro footwear',()=>{
  it('keeps ROCK’s original room, entry, use and fixture coordinates',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({name:'ROCK',displayName:'URBAN INNING',variant:18,use:'shoes',form:'shop'});
    expect(s.front.x).toBeCloseTo(12.32,4);
    expect(s.front.z).toBeCloseTo(12.375,4);
    expect(s.entry).toBeCloseTo(2.58785,4);
    expect(items.map(i=>i.kind)).toEqual([...Array(6).fill('wall'),'plinth','plinth','cash']);
    expect(items[6].b.x).toBeCloseTo(13.08,4);
    expect(items[6].depth).toBeCloseTo(.792,4);
    expect(items[8].b.z).toBeCloseTo(14.44,4);
  });
  it('serves low and mid shoes on the actual family floor path with no stale campaign posters',()=>{
    const a=new Atelier(),put=vi.fn<Joinery['put']>(),s=room.s;
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(id=>id===inningUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:deck.y,soffit:deck.soffit,mill,put,st:interiorScheme(s)};
    const neighbour=rooms.find(r=>r.s.id==='L3-29')!;
    expect(inningItem({...c,s:neighbour.s},room.items[0])).toBe(false);
    storeFront(a,deck,room,mill,true);
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===inningUnit)).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.some(([key])=>key.startsWith('URBAN INNING low '))).toBe(true);
    expect(put.mock.calls.some(([key])=>key.startsWith('URBAN INNING mid '))).toBe(true);
    expect(put.mock.calls.every(([key])=>key.startsWith('URBAN INNING '))).toBe(true);
  });
  it('keeps both sneaker forms grounded within the stock slots with a higher mid collar',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    const dim:Box3[]=[];
    try {
      for(const mid of [false,true]){
        const a=new Atelier();
        inningShoe(a,mid,0);
        const mesh=a.emit(new Group(),studio,'inning-sneaker');
        try{
          const q=new Box3().setFromObject(mesh,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeLessThan(.17);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.071);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.17);
          dim.push(q);
        } finally {discardBatch(mesh);}
      }
      expect(dim[1].max.y-dim[0].max.y).toBeGreaterThan(.025);
    } finally {mat.dispose();}
  });
});
