import { expect, it, vi } from 'vitest';
import { Atelier, Finish } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { kenzooUnit } from './kenzooPrint';
import { GROUND } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const printMock=()=>({
  suppliedSign:vi.fn((..._args:unknown[])=>true),
  poster:vi.fn((..._args:unknown[])=>{}),
  sign:vi.fn(),
});

it('replaces three original portrait prints and one till card without changing the old print windows',()=>{
  const room=floorPlan(GROUND).rooms.find(r=>r.s.id===kenzooUnit)!;
  const s=room.s, y=GROUND.y, soffit=GROUND.soffit, st=interiorScheme(s);
  expect(s).toMatchObject({name:'CÔTE',displayName:'KENZOO',use:'fashion'});
  expect(st.print).toBe(4); // Formerly NẾP / THE FOLD from the shared atlas.
  const changed:number[]=[];
  for(const i of room.items){
    const print=printMock(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
    const a=new Atelier(), face=vi.spyOn(a,'face');
    const ctx={a,y,soffit,s,st,mill,put};
    casework(ctx,room,i);
    expect(print.poster).not.toHaveBeenCalled();
    if(!print.suppliedSign.mock.calls.length)continue;
    changed.push(i.number);
    expect(print.suppliedSign).toHaveBeenCalledTimes(1);

    // Untouched generic route gives the exact old panel dimensions for comparison.
    const legacy=printMock(), oldMill={print:legacy} as unknown as Mill;
    casework({...ctx,s:{...s,id:'L1-117'},mill:oldMill,a:new Atelier()},room,i);
    expect(legacy.poster).toHaveBeenCalledTimes(1);
    expect(legacy.suppliedSign).not.toHaveBeenCalled();
    const [,p,u,cy,v,w,h,slot]=legacy.poster.mock.calls[0] as [Atelier,unknown,number,number,number,number,number,number];
    expect(slot).toBe(4);
    expect(face).toHaveBeenCalledWith(p,u,cy,v,w,h,expect.objectContaining({finish:Finish.enamel}));
    expect(print.suppliedSign).toHaveBeenCalledWith(kenzooUnit,a,p,u,cy+.05*h,v-.002,Math.min(h*.72,w*.89/3));
  }
  expect(changed).toEqual([0,4,5,11]);
});
