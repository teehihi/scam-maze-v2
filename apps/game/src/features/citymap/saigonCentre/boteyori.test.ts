import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch } from './atelier';
import { boteyoriFlatTop, boteyoriPlate, boteyoriUnit } from './boteyori';
import type { Joinery } from './casework';
import { diningRoom } from './diningRoom';
import { meal } from './diningKitchen';
import { floorPlan, furnishingAt } from './fit';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS[6], rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===boteyoriUnit)!;

describe('BOTEYORI L5-08 Osaka grill',()=>{
  it('preserves the approved footprint, cooking line, seating and clear path up to the pass',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'L5-08',name:'HỒNG',displayName:'BOTEYORI',use:'grill',form:'shop',variant:107});
    expect(s.front.x).toBeCloseTo(10.945,4);
    expect(s.front.z).toBeCloseTo(-31.63,4);
    expect(s.width).toBeCloseTo(20.29,4);
    expect(s.depth).toBeCloseTo(12.23,4);
    expect(s.entry).toBeCloseTo(5.2,4);
    expect(items.slice(0,5).map(i=>i.kind)).toEqual(['kitchen','kitchen','kitchen','counter','host']);
    expect(items.filter(i=>i.kind==='table')).toHaveLength(8);
    expect(items.filter(i=>i.kind==='booth')).toHaveLength(4);
    expect(items[3].b.width).toBeCloseTo(11.8,4);
    expect(items[3].depth).toBeCloseTo(.98,4);
    expect(rooms.find(({s})=>s.id==='L5-07')?.s.displayName).toBe('ASANOMORI');
    expect(rooms.find(({s})=>s.id==='L5-06')?.s.displayName).toBe('SUSHI SORIN');
    const motion=createCentreMotion(furnishingAt);
    try {
      for (const v of [0.4,1.05,2.38,4.18,6.67,8.44]) {
        const [x,z]=point(s.front,0,v);
        expect(motion.canStand(deck,x,z,deck.y,.32,true)).toBe(true);
      }
      expect(motion.canStand(deck,items[3].b.x,items[3].b.z,deck.y,.32,true)).toBe(false);
    } finally { motion.dispose(); }
  });

  it('unifies the front, window, prep, pass and host while fitting the original chairs and booths',()=>{
    const {s,items}=room, a=new Atelier(), put=vi.fn<Joinery['put']>();
    const print={ suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true), sign:vi.fn<Mill['print']['sign']>() };
    const mill={print} as unknown as Mill;
    storeFront(a,deck,room,mill,true);
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill};
    for(const i of items) diningRoom(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(9);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===boteyoriUnit)).toBe(true);
    const keys=put.mock.calls.map(([k])=>k);
    expect(keys.filter(k=>k.startsWith('BOTEYORI timber booth'))).toHaveLength(4);
    expect(keys.filter(k=>k.startsWith('BOTEYORI leather chair'))).toHaveLength(40);
    expect(keys.filter(k=>k.startsWith('BOTEYORI Osaka plate'))).toHaveLength(19);
    expect(keys.filter(k=>k.startsWith('BOTEYORI loaded flat-top'))).toHaveLength(2);
    expect(keys.filter(k=>k.startsWith('BOTEYORI cabbage and spice mise'))).toHaveLength(1);
    expect(keys.some(k=>k.startsWith('ASANOMORI'))).toBe(false);
    const near=rooms.find(({s})=>s.id==='L5-07')!.s;
    put.mockClear();
    meal({put,s:near},axis(0,0),0,1,0,0,0);
    expect(put.mock.calls[0][0]).toBe('ASANOMORI divided two broths');
  });

  it('fits plate spatulas and the adorned flat-tops inside their existing dining envelopes',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(const grill of [false,true]){
        const a=new Atelier();
        if(grill) boteyoriFlatTop(a,1); else boteyoriPlate(a,1);
        const group=a.emit(new Group(),studio,'boteyori food');
        try{
          const bounds=new Box3().setFromObject(group,true);
          expect(bounds.min.y).toBeCloseTo(0,3);
          expect(bounds.max.y).toBeGreaterThan(grill?.15:.072);
          expect(bounds.max.y).toBeLessThan(grill?.239:.105);
          expect(Math.max(bounds.max.x,-bounds.min.x)).toBeLessThan(grill?.443:.20);
          expect(Math.max(bounds.max.z,-bounds.min.z)).toBeLessThan(grill?.361:.184);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
