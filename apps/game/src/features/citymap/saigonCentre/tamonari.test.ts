import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch } from './atelier';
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
import { tamonariBlancher, tamonariBowl, tamonariPrep, tamonariUnit } from './tamonari';

const deck=LEVELS[6], rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===tamonariUnit)!;

describe('TAMONARI UDON L5-21 narrow Sanuki noodle shop',()=>{
  it('retains the approved noodle programme, narrow opening, kitchen, pass and booth fit',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'L5-21',name:'KATSU',displayName:'TAMONARI UDON',use:'noodles',form:'shop',variant:444});
    expect(s.front.x).toBeCloseTo(12.27,4);
    expect(s.front.z).toBeCloseTo(24.27,4);
    expect(s.width).toBeCloseTo(10.5,4);
    expect(s.depth).toBeCloseTo(8.77,4);
    expect(s.entry).toBeCloseTo(3.8325,4);
    expect(items.map(i=>i.kind)).toEqual(['kitchen','kitchen','counter','host','booth','booth','plant']);
    expect(items[0].b.x).toBeCloseTo(20.33,4);
    expect(items[0].b.width).toBeCloseTo(4.907,4);
    expect(items[2].b.x).toBeCloseTo(18.28,4);
    expect(items[2].b.width).toBeCloseTo(7.04,4);
    expect(items[2].depth).toBeCloseTo(.98,4);
    expect(rooms.find(({s})=>s.id==='L5-20')?.s.name).toBe('HƯƠNG');
    expect(rooms.find(({s})=>s.id==='L5-22')?.s.name).toBe('LỬA');
    const motion=createCentreMotion(furnishingAt);
    try {
      for (const v of [.35,1.05,2.38,3.59,5.06]) {
        const [x,z]=point(s.front,0,v);
        expect(motion.canStand(deck,x,z,deck.y,.32,true)).toBe(true);
      }
      expect(motion.canStand(deck,items[2].b.x,items[2].b.z,deck.y,.32,true)).toBe(false);
    } finally { motion.dispose(); }
  });

  it('replaces owned graphics and service props while keeping ramen and the other Japanese rooms separate',()=>{
    const {s,items}=room,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const mill={print} as unknown as Mill;
    storeFront(a,deck,room,mill,true);
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill};
    for(const i of items)diningRoom(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(8);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===tamonariUnit)).toBe(true);
    const keys=put.mock.calls.map(([k])=>k);
    expect(keys.filter(k=>k.startsWith('TAMONARI UDON bowl'))).toHaveLength(7);
    expect(keys.filter(k=>k.startsWith('TAMONARI UDON moss booth'))).toHaveLength(2);
    expect(keys.filter(k=>k.startsWith('TAMONARI UDON moss chair'))).toHaveLength(4);
    expect(keys.filter(k=>k.startsWith('TAMONARI UDON blanching baskets'))).toHaveLength(1);
    expect(keys.filter(k=>k.startsWith('TAMONARI UDON tempura mise'))).toHaveLength(1);
    expect(keys.some(k=>k.startsWith('BOTEYORI')||k.startsWith('ASANOMORI')||k.startsWith('L5 noodle bowl'))).toBe(false);
    const ramen=rooms.find(({s})=>s.id==='L5-05')!.s;
    put.mockClear();
    meal({s:ramen,put},axis(0,0),0,1,0,0,0);
    expect(put.mock.calls[0][0]).toMatch(/^L5 noodle bowl/);
  });

  it('keeps the substantial Sanuki dishes and existing pass and cookline stock within bounds',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(const kind of ['plain','egg','tempura','prep','blanch']){
        const a=new Atelier();
        if(kind==='blanch')tamonariBlancher(a);
        else if(kind==='prep')tamonariPrep(a);
        else tamonariBowl(a,['plain','egg','tempura'].indexOf(kind));
        const batch=a.emit(new Group(),studio,kind);
        try{
          const b=new Box3().setFromObject(batch,true), kitchen=kind==='prep'||kind==='blanch';
          expect(b.min.y).toBeCloseTo(0,3);
          expect(b.max.y).toBeLessThan(kitchen?.275:.156);
          expect(b.max.y).toBeGreaterThan(kitchen?.17:.103);
          expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(kitchen?.49:.221);
          expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(kitchen?.36:.135);
        } finally {discardBatch(batch);}
      }
    } finally {mat.dispose();}
  });
});
