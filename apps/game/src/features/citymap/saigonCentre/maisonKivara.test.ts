import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { kivaraFolded, kivaraHanging, kivaraUnit } from './maisonKivara';

const d = LEVELS.find(level => level.label === 'L2')!;
const rooms = floorPlan(d).rooms;
const room = rooms.find(r => r.s.id === kivaraUnit)!;
const s = room.s;
const mockPrint = (loaded = true) => ({
  suppliedSign: vi.fn((...p: unknown[]) => loaded && p[0] === kivaraUnit),
  hasSuppliedSign: (id: string) => loaded && id === kivaraUnit,
  sign: vi.fn((..._p: unknown[]) => {}),
  poster: vi.fn(), portrait: vi.fn(),
});

it('retains the exact original MẦM rectangle, seed, open approach, rails and plinths', () => {
  expect(s).toMatchObject({ name: 'MẦM', displayName: 'MAISON KIVARA', use: 'fashion', form: 'island', variant: 775 });
  expect(s.width).toBeCloseTo(14.88, 7);
  expect(s.depth).toBeCloseTo(3.59, 7);
  expect(s.entry).toBeCloseTo(14.88, 7);
  expect(room.items.map(i => i.kind)).toEqual(['rail','plinth','rail','plinth']);
  const pre = furnish({ ...s, displayName: s.name });
  expect(room.items).toEqual(pre.items);
  expect(room.walls).toEqual(pre.walls);
});

it('uses only the existing fascia on each face, in both detail states, with a truthful fallback', () => {
  for (const loaded of [true,false]) {
    const print=mockPrint(loaded), mill={print} as unknown as Mill;
    for (const close of [false,true]) storeFront(new Atelier(),d,room,mill,close);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4);
    for (const [id, , ,u,y,v,h,flip] of print.suppliedSign.mock.calls) {
      expect(id).toBe(s.id);
      expect(u).toBe(0);
      expect(y).toBeCloseTo(9.27,8);
      expect(Math.abs(Number(v))).toBe(.137);
      expect(h).toBe(.396);
      expect(flip).toBe(Number(v)>0);
    }
    expect(print.sign.mock.calls.filter(x=>x[7]==='MAISON KIVARA')).toHaveLength(loaded?0:4);
    expect(print.sign.mock.calls.some(x=>x[7]==='MẦM')).toBe(false);
  }
});

it('suspends original compact knitwear and folds only on the existing four fixture positions', () => {
  const print=mockPrint(), mill={print} as unknown as Mill, a=new Atelier(), put=vi.fn<Joinery['put']>();
  const ctx=(r:typeof room)=>({ a, s:r.s, st:interiorScheme(r.s), mill, put, y:d.y, soffit:d.soffit });
  for (const item of room.items) casework(ctx(room),room,item);
  expect(put.mock.calls.filter(x=>x[0].startsWith('L2 KIVARA hanger '))).toHaveLength(28);
  expect(put.mock.calls.filter(x=>x[0].startsWith('L2 KIVARA folded knit '))).toHaveLength(12);
  expect(put.mock.calls.every(x=>x[0].startsWith('L2 KIVARA'))).toBe(true);
  expect(print.suppliedSign.mock.calls.map(x => x[2])).toEqual(room.items.filter(x => x.kind === 'plinth').map(x => x.b));
  expect(print.suppliedSign.mock.calls.every(x => x[0] === s.id && x[6] === .198)).toBe(true);
  expect(print.sign.mock.calls.some(x => x[7] === 'MẦM')).toBe(false);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  put.mockClear();
  const peer=rooms.find(x=>x.s.id==='L2-44')!;
  for (const item of peer.items) casework(ctx(peer),peer,item);
  expect(put.mock.calls.some(x=>x[0].includes('KIVARA'))).toBe(false);
});

it('garment hook and tabletop stock remain inside the original fitting envelope', () => {
  const mat=new T.ShaderMaterial(), studio={solid:mat,clear:mat,shadow:mat};
  try {
    for (let j=0;j<6;j++) for(const kit of [kivaraHanging,kivaraFolded]) {
      const a=new Atelier();kit(a,j);
      const g=a.emit(new T.Group(),studio,'KIVARA garment bounds');
      try {
        const b=new T.Box3().setFromObject(g), size=b.getSize(new T.Vector3());
        if(kit===kivaraHanging) {
          expect(b.min.y).toBeGreaterThan(-.77);
          expect(b.max.y).toBeGreaterThan(.02);
          expect(b.max.y).toBeLessThan(.04);
          expect(size.x).toBeLessThan(.61);
          expect(size.z).toBeLessThan(.15);
        } else {
          expect(b.min.y).toBeCloseTo(0,6);
          expect(b.max.y).toBeLessThan(.19);
          expect(size.x).toBeLessThan(.85);
          expect(size.z).toBeLessThan(.30);
        }
      } finally { discardBatch(g); }
    }
  } finally { mat.dispose(); }
});
