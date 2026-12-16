import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { pleatKoviaUnit, pleatKoviaGarment, pleatKoviaItem } from './pleatKovia';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck = LEVELS[3], rooms = floorPlan(deck).rooms;
const room = rooms.find(({s}) => s.id === pleatKoviaUnit)!;

describe('PLEAT KOVIA L2-16 geometric micropleats', () => {
  it('retains the fashion bay, glazed windows, walk and existing collision fixtures', () => {
    const {s,items}=room;
    expect(s).toMatchObject({ id:'L2-16',name:'DẢI',displayName:'PLEAT KOVIA',use:'fashion',form:'shop',variant:971 });
    expect(s.front.x).toBeCloseTo(11.24, 4);
    expect(s.front.z).toBeCloseTo(-24.425, 4);
    expect(s.width).toBeCloseTo(9.17, 4);
    expect(s.depth).toBeCloseTo(9.95, 4);
    expect(s.entry).toBeCloseTo(3.34705, 4);
    expect(items.map(i=>i.kind)).toEqual([...Array(6).fill('wall'),'mannequin','mannequin','rail','cash','rail','plinth']);
    expect(items[6].b.width).toBeCloseTo(2.201475, 5);
    expect(items[6].depth).toBeCloseTo(.792, 4);
    expect(items[9].b.x).toBeCloseTo(17.48, 4);
    expect(items[9].b.z).toBeCloseTo(-22.1525, 4);
    expect(rooms.find(({s})=>s.id==='L2-15')?.s.displayName).toBe('ATELIER FINCH');
    expect(rooms.find(({s})=>s.id==='L2-17')?.s.name).toBe('VÂN');
  });

  it('fits every owned fixture and gives the old checkout and stock the same original identity', () => {
    const s=room.s, a=new Atelier();
    const print={ suppliedSign: vi.fn<Mill['print']['suppliedSign']>(()=>true), sign: vi.fn<Mill['print']['sign']>() };
    const put=vi.fn<Joinery['put']>();
    const c={a,y:deck.y, soffit:deck.soffit, s, st:interiorScheme(s), put, mill:{print}} as unknown as Joinery;
    const neighbor=rooms.find(({s})=>s.id==='L2-17')!.s;
    expect(pleatKoviaItem({...c,s:neighbor},room.items[0])).toBe(false);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    for(const i of room.items) casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(8);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===pleatKoviaUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(38);
    expect(put.mock.calls.every(([key])=>key.startsWith('PLEAT KOVIA '))).toBe(true);
  });

  it('keeps waist and folded silhouette bounded for all three hanger garments and display forms', () => {
    const mat = new ShaderMaterial(), studio = {solid:mat,clear:mat,shadow:mat};
    try {
      for(const window of [false,true]) for(let look=0;look<3;look++) {
        const a=new Atelier();
        pleatKoviaGarment(a,look,look+1,window);
        const group=a.emit(new Group(),studio,'PLEAT KOVIA geometry');
        try {
          const b=new Box3().setFromObject(group,true);
          expect(b.min.y).toBeCloseTo(window ? 0 : .063, 2);
          expect(b.max.y).toBeGreaterThan(window ? 1.30 : 1.14);
          expect(b.max.y).toBeLessThan(window ? 1.46 : 1.18);
          expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(.31);
          expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(.165);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
