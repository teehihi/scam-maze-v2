import { expect,it,vi } from 'vitest';
import { Atelier } from './atelier';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const testCases=[
  ['L1','L1-28','VỌNG','DYNAIRE','DYNAIRE'],
  ['L1','L1-31','MINUIT','TACH HOUR','TACH HOUR timing'],
  ['L2','L2-44','DẤU +','FAIRWAY LINE','FAIRWAY LINE'],
  ['B1','B1-40','SÁP','WAVE BRUSH','WAVE BRUSH'],
] as const;

it.each(testCases)('retains %s %s fixture positions and renders own stock', (floor,id,previous,name,prefix)=>{
  const d=LEVELS.find(x=>x.label===floor)!;
  const r=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name:previous,displayName:name});
  expect(r.items).toEqual(furnish({...r.s,displayName:previous}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const s:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  for(const i of r.items)casework(s,r,i);
  expect(print.suppliedSign.mock.calls.some(([mark])=>mark===id)).toBe(true);
  expect(vi.mocked(s.put).mock.calls.some(([key])=>key.startsWith(prefix))).toBe(true);
});

it('replaces both portrait faces of the FAIRWAY LINE divider without using the shared NẾP artwork',()=>{
  const d=LEVELS.find(x=>x.label==='L2')!;
  const r=floorPlan(d).rooms.find(x=>x.s.id==='L2-44')!;
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const c:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  const dividers=r.items.filter(i=>i.kind==='screen');
  expect(dividers.length).toBeGreaterThan(0);
  for(const i of dividers)casework(c,r,i);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.suppliedSign.mock.calls).toHaveLength(2*dividers.length);
  expect(print.suppliedSign.mock.calls.map(mark=>mark.at(-1))).toContain(true);
  expect(print.suppliedSign.mock.calls.map(mark=>mark.at(-1))).toContain(false);
});
