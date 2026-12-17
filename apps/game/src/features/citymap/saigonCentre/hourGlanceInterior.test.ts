import { expect, it, vi } from 'vitest';
import { galleryPanels } from './arcade';
import { Atelier } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { GROUND } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

function mockPrint(){
  return {
    hourGlancePoster:vi.fn((..._args:unknown[])=>{}),
    poster:vi.fn((..._args:unknown[])=>{}),
    sign:vi.fn(),
    suppliedSign:vi.fn(),
  };
}

it('replaces exactly the three owned watch-column posters and checkout card while keeping each print window',()=>{
  const room=floorPlan(GROUND).rooms.find(r=>r.s.id==='L1-04')!;
  const s=room.s,y=GROUND.y,soffit=GROUND.soffit;
  const st=interiorScheme(s);
  expect(s).toMatchObject({name:'MÉRIDIEN',displayName:'THE HOUR GLANCE',variant:828});
  expect(st.print).toBe(1);
  const modified:number[]=[];
  for(const i of room.items){
    const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
    casework({a,y,s,st,soffit,mill,put},room,i);
    expect(print.poster).not.toHaveBeenCalled();
    if(!print.hourGlancePoster.mock.calls.length)continue;
    modified.push(i.number);
    expect(print.hourGlancePoster).toHaveBeenCalledTimes(1);
    if(i.kind==='cash'){
      expect(print.hourGlancePoster).toHaveBeenCalledWith(a,i.b,-i.b.width*.37,y+1.165,-.175,.215,.312);
    }else{
      expect(i.kind).toBe('wall');
    }
    // The previous generic method and scoped replacement receive the same
    // fixture coordinates, dimensions and padding for every printed position.
    const unowned={...s,id:'L1-104'};
    const prior=mockPrint(),priorMill={print:prior} as unknown as Mill;
    casework({a,y,s:unowned,st,soffit,mill:priorMill,put},room,i);
    expect(prior.hourGlancePoster).not.toHaveBeenCalled();
    expect(prior.poster).toHaveBeenCalledTimes(1);
    const position=print.hourGlancePoster.mock.calls[0];
    expect(prior.poster.mock.calls[0]).toEqual([...position,1,false,false,{title:'MÉRIDIEN',use:'watch'}]);
  }
  expect(modified).toEqual([1,2,3,9]);
});

it('retains the five atrium frames with exact contemporary mall campaigns',()=>{
  const print=mockPrint(), mill={print} as unknown as Mill;
  galleryPanels(new Atelier(),mill);
  expect(print.hourGlancePoster).not.toHaveBeenCalled();
  expect(print.poster.mock.calls.map(args=>args[10])).toEqual([
    {title:'XERVOIX',use:'perfume'}, {title:'ELIXELLE',use:'cosmetics'}, {title:'COUCH',use:'bags'},
    {title:'THE HOUR GLANCE',use:'watch'}, {title:'LỘC THỊNH',use:'jewels'},
  ]);
});
