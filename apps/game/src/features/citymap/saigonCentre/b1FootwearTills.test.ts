import {expect,it,vi} from 'vitest';
import {Atelier} from './atelier';
import {casework,type Joinery} from './casework';
import {floorPlan,furnish} from './fit';
import {LEVELS} from './plan';
import {interiorScheme} from './shopStyles';
import type {Mill} from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const unitData=[['B1-29','CONVERSTAR',5],['B1-35','XYZ GRANDSTEP',4]] as const;

it.each(unitData)('replaces only the bad checkout card for %s using the approved original mark',(id,displayName,tile)=>{
  const room=floorPlan(deck).rooms.find(({s})=>s.id===id)!;
  const fixtures=room.items.filter(({kind})=>kind==='cash');
  const s=room.s,st=interiorScheme(s);
  expect(s.displayName).toBe(displayName);
  expect(fixtures).toHaveLength(1);
  expect(st.print).toBe(tile);
  const item=fixtures[0],{b,depth}=item;
  expect(b.width).toBe(2.27);
  expect(depth).toBe(.81);
  expect(room.items).toEqual(furnish({...s,displayName:s.name}).items);

  const a=new Atelier();
  const block=vi.spyOn(a,'block');
  const face=vi.spyOn(a,'face');
  const suppliedSign=vi.fn(),xyzGrandstep=vi.fn(),poster=vi.fn();
  const c:Joinery={a,s,st,y:deck.y,soffit:deck.soffit,put:vi.fn(),mill:{print:{suppliedSign,xyzGrandstep,poster}} as unknown as Mill};
  casework(c,room,item);
  const width=.52, logoH=(width-.038)/3, u=-b.width*.37, y=deck.y+1.10;
  expect(poster).not.toHaveBeenCalled();
  if(id==='B1-29'){
    expect(suppliedSign).toHaveBeenCalledExactlyOnceWith(id,a,b,u,y,-.178,logoH);
    expect(xyzGrandstep).not.toHaveBeenCalled();
  }else{
    expect(xyzGrandstep).toHaveBeenCalledExactlyOnceWith(a,b,u,y,-.178,logoH);
    expect(suppliedSign).not.toHaveBeenCalled();
  }
  expect(block.mock.calls.at(-1)?.slice(0,7)).toEqual([b,u,y,-.16,width,.18,.025]);
  expect(Math.abs(u)+width/2).toBeLessThan(b.width/2);
  expect(Math.abs(-.16)+.025/2).toBeLessThan(depth/2);
  expect(1.10-.18/2).toBeCloseTo(1.01);
  const body=block.mock.calls.slice(0,-1);
  const posFaces=face.mock.calls.slice();

  block.mockClear();
  face.mockClear();
  const unrelated={...s,id:'B1-30'};
  casework({...c,s:unrelated},{...room,s:unrelated},item);
  expect(block.mock.calls.slice(0,-1)).toEqual(body);
  expect(face.mock.calls).toEqual(posFaces);
  expect(poster).toHaveBeenCalledExactlyOnceWith(a,b,u,deck.y+1.165,-.175,.215,.312,tile);
});
