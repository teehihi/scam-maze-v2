import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { floorPlan, furnish, furnishingAt } from './fit';
import { point } from './geometry';
import { horology, horologyFront, thanhNhipUnit, watchTray } from './horology';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS[3],rooms=floorPlan(deck).rooms;
const room=rooms.find(({s})=>s.id===thanhNhipUnit)!;

describe('THÀNH NHỊP L2-50 analogue watch island',()=>{
  it('retains four original watch cases, clock spine and public approaches',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({id:'L2-50',name:'MÚI',displayName:'THÀNH NHỊP',use:'watch',form:'island'});
    expect(s.front.x).toBeCloseTo(-20.215,4);
    expect(s.front.z).toBeCloseTo(2.19,4);
    expect(s.width).toBeCloseTo(4.47,4);
    expect(s.depth).toBeCloseTo(6.27,4);
    expect(s.entry).toBe(s.width);
    expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales','sales','screen']);
    expect(items).toEqual(furnish({...s,displayName:s.name}).items);
    expect(items[0].b.x).toBeCloseTo(-21.74,4);
    expect(items[1].b.x).toBeCloseTo(-18.69,4);
    expect(items[0].b.z).toBeCloseTo(.6225,4);
    for(const i of items.slice(0,4)){
      expect(i.b.width).toBeCloseTo(2.915,4);
      expect(i.depth).toBeCloseTo(1.06,4);
    }
    expect(items[4].b.width).toBeCloseTo(2.5707,4);
    expect(items[4].depth).toBeCloseTo(.18,4);
    const motion=createCentreMotion(furnishingAt);
    try {
      for(const u of [-2.83,2.83]) for(const v of [1.5675,4.7025]){
        const [x,z]=point(s.front,u,v);
        expect(motion.canStand(deck,x,z,deck.y,.32,true)).toBe(true);
      }
      for(const i of items)expect(motion.canStand(deck,i.b.x,i.b.z,deck.y,.32,true)).toBe(false);
    } finally {motion.dispose();}
    expect(rooms.find(({s})=>s.id==='L2-51')?.s.displayName).toBe('MARIVEKKA');
  });

  it('replaces old two-sided lettering on the physical clocks, overhead ends, four displays and sample towers',()=>{
    const {s,items}=room,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),sign:vi.fn<Mill['print']['sign']>()};
    const mill={print} as unknown as Mill;
    horologyFront(a,deck,s,mill.print,true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4);
    const c={a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,mill};
    for(const i of items)horology(c,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(22);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===thanhNhipUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled();
    expect(put).toHaveBeenCalledTimes(28);
    expect(put.mock.calls.every(([key])=>key.startsWith('THÀNH NHỊP analogue tray '))).toBe(true);
  });

  it('keeps each enriched bracelet and dial inside the original shallow three-watch tray envelope',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(let style=0;style<3;style++){
        const a=new Atelier();
        watchTray(a,style);
        const group=a.emit(new Group(),studio,'thanh nhip analogue stock');
        try{
          const b=new Box3().setFromObject(group,true);
          expect(b.min.y).toBeCloseTo(0,5);
          expect(b.max.y).toBeGreaterThan(.235);
          expect(b.max.y).toBeLessThan(.308);
          expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(.142);
          expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(.367);
        } finally{discardBatch(group);}
      }
    } finally{mat.dispose();}
  });
});
