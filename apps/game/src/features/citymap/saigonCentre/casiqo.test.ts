import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { casiqoTray, casiqoUnit } from './casiqo';
import { floorPlan, furnishingAt } from './fit';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS[4], rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===casiqoUnit)!;

describe('CASIQO L3-17 digital watch island',()=>{
  it('keeps the two rows, dividing screen, and exterior approaches',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'L3-17',name:'BA GIỜ',displayName:'CASIQO',use:'watch',form:'island',variant:945});
    expect(s.front.x).toBeCloseTo(-34.39,5);
    expect(s.front.z).toBeCloseTo(-23.83,5);
    expect(s.width).toBeCloseTo(9.92,5);
    expect(s.depth).toBeCloseTo(3.76,5);
    expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales','sales','screen']);
    for(const i of items.slice(0,4)){
      expect(i.b.width).toBeCloseTo(4.74,5);
      expect(i.depth).toBeCloseTo(1.06,5);
    }
    expect(items[0].b.x).toBeCloseTo(-35.10,5);
    expect(items[1].b.x).toBeCloseTo(-37.44,5);
    expect(items[4].b.width).toBeCloseTo(3.8,5);
    expect(items[4].depth).toBeCloseTo(.18,5);
    const motion=createCentreMotion(furnishingAt);
    try {
      for(const u of [-2.48,2.48]){
        for(const v of [-.54,4.30]){
          const [x,z]=point(s.front,u,v);
          expect(motion.canStand(deck,x,z,deck.y,.32,true)).toBe(true);
        }
      }
      for(const i of items) expect(motion.canStand(deck,i.b.x,i.b.z,deck.y,.32,true)).toBe(false);
    } finally {motion.dispose();}
    expect(rooms.find(({s})=>s.id==='L3-18')?.s.name).toBe('VỢT');
  });

  it('uses the original mark on the existing screen and cases without adding a suspended sign',()=>{
    const {s,items}=room, a=new Atelier();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true), sign:vi.fn<Mill['print']['sign']>()};
    const put=vi.fn<Joinery['put']>();
    const mill={print} as unknown as Mill;
    storeFront(a,deck,room,mill,true);
    expect(print.suppliedSign).not.toHaveBeenCalled(); // this fit never had an overhead fascia
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill};
    for(const i of items) casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(18);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===casiqoUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled(); // neither old lettering nor pseudo words
    expect(put).toHaveBeenCalledTimes(16); // four watches on each tray
    expect(put.mock.calls.every(([key])=>key.startsWith('CASIQO digital resin stock '))).toBe(true);
  });

  it('keeps tilted digital resin stock below the case glazing and within its tray',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try {
      for(let style=0;style<3;style++){
        const a=new Atelier();
        casiqoTray(a,style,style);
        const batch=a.emit(new Group(),studio,'casiqo moulded resin stock');
        try{
          const b=new Box3().setFromObject(batch,true);
          expect(b.min.y).toBeCloseTo(0,3);
          expect(b.max.y).toBeGreaterThan(.095);
          expect(b.max.y).toBeLessThan(.139);
          expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(.594);
          expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(.155);
        } finally {discardBatch(batch);}
      }
    } finally {mat.dispose();}
  });
});
