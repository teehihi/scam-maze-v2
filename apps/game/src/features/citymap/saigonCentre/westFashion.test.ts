import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { casework } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it.each([
  ['L2-02','OLIVE','majou', 3],
  ['L2-03','JARDIN','SANDRAW', 4],
  ['L2-05','Ô CỬA','LABEL LAG', 5],
] as const)('uses only the approved tenant artwork on internal signage at %s', (id, name, displayName, signCount) => {
  const deck=LEVELS[3];
  const room=floorPlan(deck).rooms.find(({s})=>s.id===id)!;
  const {s,items}=room;
  expect(s).toMatchObject({name,displayName,use:'fashion'});
  const a=new Atelier(), suppliedSign=vi.fn(), poster=vi.fn(), put=vi.fn();
  const c={
    a,y:deck.y,soffit:deck.soffit,s,st:interiorScheme(s),put,
    mill:{print:{poster,suppliedSign}} as unknown as Mill,
  };
  for(const i of items) casework(c,room,i);
  expect(poster).not.toHaveBeenCalled();
  expect(suppliedSign).toHaveBeenCalledTimes(signCount);
  expect(suppliedSign.mock.calls.every(([unit])=>unit===id)).toBe(true);
  expect(put.mock.calls.some(([key])=>key.startsWith(`WEST showroom ${id}`))).toBe(true);
  const family={ 'L2-02':'WEST accessory row', 'L2-03':'WEST Sandraw tailoring', 'L2-05':'WEST Label Lag bag' };
  expect(put.mock.calls.some(([key])=>key.startsWith(family[id]))).toBe(true);
});
