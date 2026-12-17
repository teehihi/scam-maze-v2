import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { b2Dining } from './b2Dining';
import { casework, type Joinery } from './casework';
import { floorPlan, furnishingAt } from './fit';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';
import { trufavoHob, trufavoTableSet, trufavoUnit } from './trufavo';

const deck=LEVELS[0], rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===trufavoUnit)!;

describe('TRUFAVO B2-31 fitted dining shell',()=>{
  it('keeps all approved seating, prep, staff, entrance and existing dining programme',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({ id:'B2-31',name:'CHẢ',displayName:'TRUFAVO',form:'shop',use:'dining',variant:564 });
    expect(s.front.x).toBeCloseTo(5.5,4);
    expect(s.front.z).toBeCloseTo(9.915,4);
    expect(s.width).toBeCloseTo(16.55,4);
    expect(s.depth).toBeCloseTo(12.14,4);
    expect(s.entry).toBeCloseTo(5.2,4);
    expect(items.slice(0,3).map(i=>i.kind)).toEqual(['kitchen','kitchen','host']);
    expect(items.filter(i=>i.kind==='table')).toHaveLength(6);
    expect(items.filter(i=>i.kind==='booth')).toHaveLength(6);
    expect(items[0].b.x).toBeCloseTo(-5.93,4);
    expect(items[0].b.width).toBeCloseTo(7.932,4);
    expect(rooms.find(({s})=>s.id==='B2-30')?.s.displayName).toBe('LOWLANDS COFFEE');
    const movement=createCentreMotion(furnishingAt);
    try {
      for (const v of [0.4,1.25,2.4,3.9,5.9,7.75,9.6,10.35]) {
        const [x,z]=point(s.front,0,v);
        expect(movement.canStand(deck,x,z,deck.y,.32,true)).toBe(true);
      }
    } finally {movement.dispose();}
  });

  it('uses the same TRUFAVO logo and real visual pasta set on both prep bays and existing host',()=>{
    const {s,items}=room,a=new Atelier();
    const put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill:{print}} as unknown as Joinery;
    for(const i of items) {
      if(i.kind==='host') casework(c,room,i);
      else b2Dining(c,i);
    }
    expect(print.suppliedSign).toHaveBeenCalledTimes(3);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===trufavoUnit)).toBe(true);
    const keys=put.mock.calls.map(([k])=>k);
    expect(keys.filter(k=>k.startsWith('TRUFAVO pasta service'))).toHaveLength(12);
    expect(keys.filter(k=>k.startsWith('TRUFAVO upholstered booth'))).toHaveLength(6);
    expect(keys.filter(k=>k.startsWith('TRUFAVO bistro chair'))).toHaveLength(36);
    expect(keys.filter(k=>k.startsWith('TRUFAVO two-pan cookline'))).toHaveLength(4);
    expect(keys.filter(k=>k.startsWith('TRUFAVO open mise'))).toHaveLength(6);
    expect(keys.some(k=>k.startsWith('SKIFF SIAM'))).toBe(false);
    expect(new Set(print.sign.mock.calls.map(v=>v[7]))).toEqual(new Set(['TAGLIATELLE','CREMA','PASTA AL TARTUFO','RIGATONI','TARTUFO','FORNO']));
  });

  it('bounds pasta service to the existing tabletop and the saucepan handle within the 0.92 m prep span',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try {
      for(const kind of ['table','hob']) {
        const a=new Atelier();
        if(kind==='table') trufavoTableSet(a,1); else trufavoHob(a,1);
        const g=a.emit(new Group(),studio,kind);
        try {
          const b=new Box3().setFromObject(g,true);
          // Existing plate base uses a sub-millimetre offset to avoid z-fighting.
          expect(b.min.y).toBeGreaterThanOrEqual(0);
          expect(b.min.y).toBeLessThan(.001);
          expect(b.max.y).toBeLessThan(.177);
          expect(b.max.y).toBeGreaterThan(.098);
          expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(kind==='table'?.59:.38);
          expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(kind==='table'?.28:.42);
        } finally {discardBatch(g);}
      }
    } finally {mat.dispose();}
  });
});
