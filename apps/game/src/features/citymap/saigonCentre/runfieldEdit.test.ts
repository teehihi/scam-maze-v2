import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { apparel, apparelFront, runfieldUnit } from './apparel';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import type { PrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const d = LEVELS.find(level => level.label === 'L2')!;
const rooms = floorPlan(d).rooms;
const room = rooms.find(x => x.s.id === runfieldUnit)!;
const mockPrint = (active = true) => ({
  hasSuppliedSign: (id: string) => active && [runfieldUnit,'L2-51'].includes(id),
  suppliedSign: vi.fn((...p: unknown[]) => active && [runfieldUnit,'L2-51'].includes(String(p[0]))),
  sign: vi.fn((..._p: unknown[]) => {}),
  poster: vi.fn(), portrait: vi.fn(),
});

it('keeps SEN’s stable legacy seed, exact opening, and original five runway fixtures', () => {
  const s = room.s;
  expect(s).toMatchObject({ name: 'SEN', displayName: 'RUNFIELD EDIT', variant: 747, form: 'island', use: 'fashion' });
  expect(s.width).toBeCloseTo(7.48,8);
  expect(s.depth).toBeCloseTo(5.9,8);
  expect(s.entry).toBeCloseTo(7.48,8);
  expect(room.items.map(x => x.kind)).toEqual(['rail','rail','plinth','plinth','screen']);
  expect(room.items).toEqual(furnish({ ...s, displayName: s.name }).items);
  expect(room.walls).toEqual(furnish({ ...s, displayName: s.name }).walls);
});

it('prints only the existing plaques and both old poster faces under the approved public identity', () => {
  for (const active of [true,false]) {
    const print = mockPrint(active), mill = { print } as unknown as Mill, a = new Atelier();
    for (const close of [false,true]) apparelFront(a,d,room.s,print as unknown as PrintRoom,close);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign.mock.calls.map(p=>p[4])).toEqual(
      [d.y+3.121,d.y+3.121,d.y+3.121,d.y+3.121,d.y+3.121+.026,d.y+3.121+.026]);
    print.suppliedSign.mockClear();
    const counts = [1,1,4,1,2];
    const c = { a, s: room.s, st: interiorScheme(room.s), mill, put: vi.fn<Joinery['put']>(), y: d.y, soffit: d.soffit };
    for(const i of room.items){
      const before = print.suppliedSign.mock.calls.length;
      apparel(c,i);
      expect(print.suppliedSign.mock.calls.length-before).toBe(counts[i.number]);
    }
    expect(print.suppliedSign.mock.calls.every(p=>p[0]===runfieldUnit)).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
    expect(print.portrait).not.toHaveBeenCalled();
    expect(print.sign.mock.calls.filter(p=>p[7]==='RUNFIELD EDIT')).toHaveLength(active?0:15);
    expect(print.sign.mock.calls.some(p=>p[7]==='SEN'||p[7]==='S E N')).toBe(false);
  }
});

it('uses only fitted settings for the drapery and keeps the adjacent MARIVEKKA art and stock independent', () => {
  const print=mockPrint(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const ctx=(s:typeof room.s)=>({a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit});
  for(const i of room.items)apparel(ctx(room.s),i);
  const placements=put.mock.calls;
  expect(placements.filter(p=>p[0].startsWith('RUNFIELD drape '))).toHaveLength(6);
  expect(placements.filter(p=>p[0].startsWith('RUNFIELD hero cut '))).toHaveLength(2);
  expect(placements.filter(p=>p[0].startsWith('RUNFIELD look '))).toHaveLength(1);
  expect(placements.filter(p=>p[0].startsWith('RUNFIELD folded '))).toHaveLength(1);
  const mat=new T.ShaderMaterial(), studio={solid:mat,clear:mat,shadow:mat};
  try{
    for(const item of placements.filter(p=>p[0].startsWith('RUNFIELD hero cut '))) {
      const kit=new Atelier();
      item[1](kit);
      const group=kit.emit(new T.Group(),studio,'RUNFIELD asymmetric sample');
      try {
        const box=new T.Box3().setFromObject(group);
        expect(box.min.y).toBeGreaterThan(-1.25);
        expect(box.max.y).toBeLessThan(.032);
        expect(box.max.z-box.min.z).toBeLessThan(.20);
      } finally {discardBatch(group);}
    }
  } finally {mat.dispose();}
  print.suppliedSign.mockClear();put.mockClear();
  const peer=rooms.find(x=>x.s.id==='L2-51')!;
  apparelFront(a,d,peer.s,print as unknown as PrintRoom,true);
  for(const i of peer.items)apparel(ctx(peer.s),i);
  expect(put.mock.calls.some(x=>x[0].includes('RUNFIELD'))).toBe(false);
  expect(print.suppliedSign.mock.calls.filter(p=>p[0]===runfieldUnit)).toHaveLength(0);
  expect(print.suppliedSign.mock.calls.some(p=>p[0]==='L2-51')).toBe(true);
});
