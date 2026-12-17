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
import { tamotrekItem, tamotrekUnit, tamotrekVehicle } from './tamotrek';

const floor=LEVELS.find(d=>d.label==='L3')!;
const plan=floorPlan(floor),room=plan.rooms.find(r=>r.s.id===tamotrekUnit)!;

describe('TAMOTREK die-cast island',()=>{
  it('keeps the existing island, cabinet pairs and screen across the family aisle',()=>{
    expect(room.s).toMatchObject({name:'XE CON',displayName:'TAMOTREK',use:'toys',form:'island',variant:164});
    expect(room.s.width).toBeCloseTo(23.27,4);
    expect(room.s.depth).toBeCloseTo(3.82,4);
    expect(room.s.front.z).toBeCloseTo(4.41,4);
    expect(room.items.map(i=>i.kind)).toEqual([...Array(12).fill('cabinet'),'screen']);
    expect(room.items.slice(0,-1).every(i=>i.depth===1.06&&Math.abs(i.b.width-3.65833)<.00001)).toBe(true);
    expect(room.items.slice(0,-1).map(i=>i.b.z)).toEqual(Array.from({length:12},(_,i)=>i%2?1.2999999999999998:3.7));
    expect(room.items[12]).toMatchObject({kind:'screen',depth:.18,b:{width:3.8,z:2.5}});
    for(const id of ['L3-24','L3-25'])expect(plan.rooms.find(r=>r.s.id===id)!.s.front.z).toBeCloseTo(-6.01,4);
  });
  it('feeds the same approved original sign to both approaches and the hero cases',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===tamotrekUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    expect(tamotrekItem({...c,s:plan.rooms.find(r=>r.s.id==='L3-24')!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(8);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===tamotrekUnit)).toBe(true);
    expect(print.sign).not.toHaveBeenCalled();
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([key])=>key.startsWith('TAMOTREK carton'))).toHaveLength(264);
    const vehicles=put.mock.calls.filter(([key])=>key.startsWith('TAMOTREK die-cast'));
    expect(vehicles).toHaveLength(48);
    for(const type of [0,1,2])expect(vehicles.filter(([key])=>key.startsWith('TAMOTREK die-cast '+type+' '))).toHaveLength(16);
  });
  it('models four wheels and three compact, differently profiled vehicles',()=>{
    const heights=[];
    for(const type of [0,1,2]){
      const a=new Atelier(),spy=vi.spyOn(a,'tube');
      tamotrekVehicle(a,type,type);
      expect(spy.mock.calls.filter(([, , , , sides])=>sides===12)).toHaveLength(4);
      const m=new ShaderMaterial(),mesh=a.emit(new Group(),{solid:m,clear:m,shadow:m},'physical miniatures');
      try {
        const b=new Box3().setFromObject(mesh,true);
        expect(b.min.y).toBeCloseTo(0,4);
        expect(b.max.x-b.min.x).toBeLessThan(.58);
        expect(b.max.z-b.min.z).toBeLessThan(.28);
        heights.push(b.max.y);
      }finally{discardBatch(mesh);m.dispose();spy.mockRestore();}
    }
    expect(heights[1]).toBeLessThan(heights[0]-.03);
    expect(heights[2]).toBeGreaterThan(heights[0]+.03);
  });
  it('keeps the three capture poses in open L3 floor space',()=>{
    for(const [x,z] of [[504.83,-25.85],[502.78,-27.10],[503.74,-33.89]]) {
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(poly=>includes(poly,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
