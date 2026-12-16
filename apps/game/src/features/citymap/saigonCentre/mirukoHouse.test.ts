import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { includes } from './geometry';
import { cuts, LEVELS, ORIGIN_X, ORIGIN_Z } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { mirukoFirstShoe, mirukoItem, mirukoOveralls, mirukoUnit } from './mirukoHouse';
import { brandAtlasCell } from './brandAtlas';

const floor=LEVELS.find(d=>d.label==='L3')!;
const plan=floorPlan(floor),room=plan.rooms.find(r=>r.s.id===mirukoUnit)!;

describe('MIRUKO HOUSE infant clothing and shoe island',()=>{
  it('keeps existing GIẤY island dimensions and its two rails and plinth',()=>{
    expect(room.s).toMatchObject({name:'GIẤY',displayName:'MIRUKO HOUSE',use:'kids',form:'island',variant:373});
    expect(room.s.width).toBeCloseTo(11.29,4);
    expect(room.s.depth).toBeCloseTo(3.62,4);
    expect(room.s.front.z).toBeCloseTo(-6.01,4);
    expect(room.items.map(i=>i.kind)).toEqual(['rail','plinth','rail']);
    expect(room.items.every(i=>i.depth===1.54&&Math.abs(i.b.width-3.543333)<.00001&&i.b.z===-4.2)).toBe(true);
    expect(plan.rooms.find(r=>r.s.id==='L3-25')!.s.front.z).toBeCloseTo(room.s.front.z,4);
    expect(brandAtlasCell(32)).toEqual([276,108,126,42]);
  });
  it('places original art only on existing rails and plinth without introducing a suspended fascia',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===mirukoUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    expect(mirukoItem({...c,s:plan.rooms.find(r=>r.s.id==='L3-25')!.s},room.items[0])).toBe(false);
    expect(mirukoItem({...c,s:plan.rooms.find(r=>r.s.id==='L3-21')!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===mirukoUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled();
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([key])=>key.startsWith('MIRUKO woven overalls'))).toHaveLength(20);
    expect(put.mock.calls.filter(([key])=>key.startsWith('MIRUKO first shoe'))).toHaveLength(8);
    expect(put.mock.calls.filter(([key])=>key.startsWith('MIRUKO linen gift'))).toHaveLength(2);
  });
  it('checks model envelopes for cuffed trousers, bib shorts, and strapped infant shoes',()=>{
    const m=new ShaderMaterial();
    const measurements=[];
    const sketches=[(a:Atelier)=>mirukoOveralls(a,0,false),(a:Atelier)=>mirukoOveralls(a,1,true),
      (a:Atelier)=>mirukoFirstShoe(a,2)];
    try{
      for(const build of sketches){
        const a=new Atelier();build(a);
        expect(a.triangles).toBeGreaterThan(130);
        const mesh=a.emit(new Group(),{solid:m,clear:m,shadow:m},'MIRUKO soft stock');
        try{measurements.push(new Box3().setFromObject(mesh,true));}
        finally{discardBatch(mesh);}
      }
      const [trouser,short,shoe]=measurements;
      expect(trouser.min.y).toBeCloseTo(-.680,2);
      expect(short.min.y).toBeCloseTo(-.481,2);
      expect(trouser.max.x-trouser.min.x).toBeLessThan(.61);
      expect(trouser.max.y).toBeGreaterThan(0);
      expect(shoe.min.y).toBeCloseTo(0,4);
      expect(shoe.max.y).toBeLessThan(.145);
      expect(shoe.max.z-shoe.min.z).toBeLessThan(.295);
    }finally{m.dispose();}
  });
  it('checks all capture positions against L3 deck, voids and authored collision',()=>{
    for(const [x,z] of [[483.28,-33.12],[484.19,-35.02],[485.81,-39.91]]) {
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(poly=>includes(poly,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
