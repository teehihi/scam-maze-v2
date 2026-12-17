import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { yamareiInstrument, yamareiItem, yamareiUnit } from './yamareiKeys';

const floor=LEVELS.find(d=>d.label==='L3')!;
const rooms=floorPlan(floor).rooms,room=rooms.find(r=>r.s.id===yamareiUnit)!;
describe('YAMAREI KEYS instrument display',()=>{
  it('retains the KHUÔNG opening, internal variant and original ten fixtures',()=>{
    expect(room.s).toMatchObject({name:'KHUÔNG',displayName:'YAMAREI KEYS',use:'audio',form:'shop',variant:603});
    expect(room.s.front.x).toBeCloseTo(2.5,4);
    expect(room.s.front.z).toBeCloseTo(-19.06,4);
    expect(room.s.entry).toBeCloseTo(3.9274,5);
    expect(room.items.map(i=>i.kind)).toEqual([...Array(6).fill('wall'),'plinth','plinth','cash','plinth']);
    expect(room.items[0].b.width).toBeCloseTo(5.102,4);
    expect(room.items[6].depth).toBeCloseTo(.792,4);
    expect(room.items[9].depth).toBeCloseTo(1.14,4);
  });
  it('uses the same wordmark on existing front, samples and till with only original stock and no unrelated campaign poster',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>(key=>key===yamareiUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    const neighbor=rooms.find(r=>r.s.id==='L3-17')!;
    expect(yamareiItem({...c,s:neighbor.s},room.items[1])).toBe(false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(9);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===yamareiUnit)).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.every(([key])=>key.startsWith('YAMAREI instrument'))).toBe(true);
    expect(put.mock.calls.filter(([key])=>key.startsWith('YAMAREI instrument 2'))).not.toHaveLength(0);
    expect(put.mock.calls.filter(([key])=>key.startsWith('YAMAREI instrument 0'))).not.toHaveLength(0);
  });
  it('uses 52 independent white keys and 36 black keys with octave gaps in the console model',()=>{
    const a=new Atelier(),spy=vi.spyOn(a,'block');
    yamareiInstrument(a,2);
    const white=spy.mock.calls.filter(item=>item[5]===.016&&item[6]===.161);
    const black=spy.mock.calls.filter(item=>item[5]===.021&&item[6]===.092);
    expect(white).toHaveLength(52);
    expect(black).toHaveLength(36);
    expect(new Set(white.map(x=>x[1])).size).toBe(52);
    expect(black.some((x,i)=>i>0&&x[1]-black[i-1][1]>.04)).toBe(true);
    const material=new ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
    const mesh=a.emit(new Group(),studio,'physical console keys');
    try{
      const bounds=new Box3().setFromObject(mesh,true);
      expect(bounds.min.y).toBeCloseTo(0,4);
      expect(bounds.max.y).toBeLessThan(.177);
      expect(bounds.max.x-bounds.min.x).toBeCloseTo(1.285,3);
      expect(bounds.max.z-bounds.min.z).toBeCloseTo(.419,3);
    }finally{discardBatch(mesh);material.dispose();spy.mockRestore();}
  });
});
