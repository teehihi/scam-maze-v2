import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { briscoviCase, briscoviUnit } from './briscovi';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { jacqoraFlat, jacqoraUnit } from './jacqora';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck = LEVELS.find((l)=>l.label==='B1')!;
const rooms = floorPlan(deck).rooms;
const find = (id:string)=>rooms.find(({s})=>s.id===id)!;
function setup(id:string) {
  const room=find(id),a=new Atelier(),put=vi.fn<Joinery['put']>();
  const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
    hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>((key)=>key===id),
    sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
  const mill={print} as unknown as Mill;
  const c={a,y:deck.y,soffit:deck.soffit,s:room.s,st:interiorScheme(room.s),put,mill};
  return {room,a,put,print,mill,c};
}

describe('B1 soft travel / hand-finished footwear',()=>{
  it('retains each original identity seed, use, circulation footprint and fitted item positions',()=>{
    const trip=find(briscoviUnit),shoe=find(jacqoraUnit);
    expect(trip.s).toMatchObject({name:'NỐI',displayName:'BRISCOVI',variant:281,form:'island',use:'luggage'});
    expect(shoe.s).toMatchObject({name:'MIÊN',displayName:'JACQORA',variant:132,form:'department',use:'shoes'});
    expect(trip.items.map((i)=>i.kind)).toEqual(['cabinet','cabinet','cabinet','cabinet','screen']);
    expect(shoe.items.map((i)=>i.kind)).toEqual(['wall','wall','wall','wall','sales']);
    expect(trip.items[4].b.z).toBeCloseTo(14.17,4);
    expect(shoe.items[4].b.z).toBeCloseTo(13.842,4);
    expect(shoe.s.entry).toBeCloseTo(4.669,4);
    // The neighbor retains its deterministic BƯỚC programme seed; its later tenant pass owns the visible name.
    expect(find('B1-24').s).toMatchObject({name:'BƯỚC',displayName:'SOFTSTRIDE'});
  });

  it('uses BRISCOVI only on existing island fixtures, including both campaign faces',()=>{
    const {room,c,put,print,mill,a}=setup(briscoviUnit);
    storeFront(a,deck,room,mill,true);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    for(const i of room.items)casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(10);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===briscoviUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(80);
    expect(put.mock.calls.some(([key])=>key.startsWith('BRISCOVI canvas upright'))).toBe(true);
    expect(put.mock.calls.some(([key])=>key.startsWith('BRISCOVI canvas weekender'))).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
  });

  it('carries JACQORA from the fascia to the shoe walls and the existing sales counter',()=>{
    const {room,c,put,print,mill,a}=setup(jacqoraUnit);
    storeFront(a,deck,room,mill,true);
    for(const i of room.items)casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===jacqoraUnit)).toBe(true);
    expect(put.mock.calls.some(([key])=>key.startsWith('JACQORA leather ballet'))).toBe(true);
    expect(put.mock.calls.some(([key])=>key.startsWith('JACQORA leather loafer'))).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
  });

  it('bounds soft travel stock and low shoes inside their shelves without floating',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    const models=[
      {draw:(a:Atelier)=>briscoviCase(a,true,0),max:[.27,.38,.168],minHeight:.3},
      {draw:(a:Atelier)=>briscoviCase(a,false,1),max:[.216,.59,.146],minHeight:.51},
      {draw:(a:Atelier)=>jacqoraFlat(a,true,2),max:[.061,.075,.154],minHeight:.045},
      {draw:(a:Atelier)=>jacqoraFlat(a,false,3),max:[.061,.075,.154],minHeight:.041},
    ] as const;
    try {
      for(const {draw,max,minHeight} of models) {
        const a=new Atelier(); draw(a);
        const group=a.emit(new Group(),studio,'fitted original stock');
        try {
          const b=new Box3().setFromObject(group,true);
          expect(b.min.y).toBeCloseTo(0,2);
          expect(b.max.y).toBeGreaterThan(minHeight);
          expect(b.max.y).toBeLessThan(max[1]);
          expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(max[0]);
          expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(max[2]);
        } finally {discardBatch(group);}
      }
    } finally {mat.dispose();}
  });
});
