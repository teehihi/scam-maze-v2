import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnishingAt } from './fit';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { apertureBowTray, apertureBowUnit } from './apertureBow';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS[3], rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===apertureBowUnit)!;

describe('APERTURE & BOW L2-48 optical island', () => {
  it('retains the three sales case collisions and both public side approaches', () => {
    const {s,items}=room;
    expect(s).toMatchObject({ id:'L2-48',name:'KHUNG',displayName:'APERTURE & BOW',use:'optics',form:'island',variant:512 });
    expect(s.front.x).toBeCloseTo(-9.41,4);
    expect(s.front.z).toBeCloseTo(-7.38,4);
    expect(s.width).toBeCloseTo(10.08,4);
    expect(s.depth).toBeCloseTo(3.33,4);
    expect(s.entry).toBe(s.width);
    expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales']);
    const movement=createCentreMotion(furnishingAt);
    try {
      for(let n=0;n<3;n++) {
        const {b,depth}=items[n];
        expect(b.width).toBeCloseTo(3.14,4);
        expect(depth).toBeCloseTo(1.54,4);
        expect(b.x).toBeCloseTo(-9.41+(1-n)*3.36,4);
        expect(b.z).toBeCloseTo(-9.045,4);
        expect(movement.canStand(deck,b.x,b.z,deck.y,.32,true)).toBe(false);
        for(const v of [.30,3.03]) {
          const [x,z]=point(s.front,(n-1)*3.36,v);
          expect(movement.canStand(deck,x,z,deck.y,.32,true)).toBe(true);
        }
      }
    } finally {movement.dispose();}
    expect(rooms.find(({s})=>s.id==='L2-51')?.s.name).toBe('DÁNG');
  });

  it('uses the original mark on both aisle-facing fascia faces and each countertop', () => {
    const {s,items}=room,a=new Atelier();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const put=vi.fn<Joinery['put']>();
    const mill={print} as unknown as Mill;
    storeFront(a,deck,room,mill,true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(2);
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill};
    for(const i of items) casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(9);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===apertureBowUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(12);
    expect(put.mock.calls.every(([key])=>key.startsWith('APERTURE & BOW tray '))).toBe(true);
    const captions=print.sign.mock.calls.map(v=>v[7]);
    expect(new Set(captions)).toEqual(new Set(['CARVED ACETATE','TITANIUM','SUN EDIT']));
  });

  it('keeps actual rims and temples within the warm-lined shallow trays and below the glass', () => {
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try {
      for(let style=0;style<3;style++) {
        const a=new Atelier();
        apertureBowTray(a,style,style+1);
        const group=a.emit(new Group(),studio,'aperture optical tray');
        try {
          const q=new Box3().setFromObject(group,true);
          expect(q.min.y).toBeCloseTo(0,3);
          expect(q.max.y).toBeLessThan(.12);
          expect(q.max.y).toBeGreaterThan(.098);
          expect(Math.max(q.max.x,-q.min.x)).toBeLessThan(.518);
          expect(Math.max(q.max.z,-q.min.z)).toBeLessThan(.122);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
