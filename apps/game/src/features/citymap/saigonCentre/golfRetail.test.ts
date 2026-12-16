import { expect, it, vi } from 'vitest';
import { Atelier, Finish } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, facesVoid, rotated } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it.each([
  ['L2-06', 'PAR & LONA', 233, [[1,2],[2,1],[3,0]], Finish.honedTile, 'club fitting stand'],
  ['L2-07', 'HAZZLE GOLF', 702, [[3,1]], Finish.wood, 'heritage pouches'],
] as const)('restyles %s with its approved archive mark and golf-specific fixtures', (id, name, variant, positions, finish, feature) => {
  const deck=LEVELS.find(d=>d.label==='L2')!;
  const room=floorPlan(deck).rooms.find(({s})=>s.id===id)!;
  const {s,items}=room;
  expect(s).toMatchObject({displayName:name, variant, use:'sport'});
  expect(items.some(({kind})=>kind==='cash')).toBe(false);
  const st=interiorScheme(s);
  const legacy=interiorScheme({...s,id:'L2-04'});
  expect(st.floor).toMatchObject({finish});
  expect(st.fascia).toBe(legacy.fascia);
  expect(st.glazing).toEqual(legacy.glazing);
  const a=new Atelier();
  const print={poster:vi.fn(),suppliedSign:vi.fn(),sign:vi.fn()};
  const put=vi.fn<Joinery['put']>();
  const c: Joinery={a,s,st,y:deck.y,soffit:deck.soffit,put,mill:{print} as unknown as Mill};
  for (const i of items) casework(c,room,i);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.suppliedSign).toHaveBeenCalledTimes(positions.length);
  positions.forEach(([number,col],j)=>{
    const item=items.find(i=>i.kind==='wall'&&i.number===number)!;
    expect(facesVoid(item.b)).toBe(false);
    const cols=Math.max(1,Math.round(item.b.width/1.58)), pitch=item.b.width/cols;
    const strip=rotated(item.b,(col-(cols-1)*.5)*pitch,0,pitch-.08);
    const args=print.suppliedSign.mock.calls[j];
    expect(args.slice(0,3)).toEqual([id,a,strip]);
    expect(args[6]*3).toBeLessThan(strip.width);
  });
  const tags=put.mock.calls.map(([tag])=>tag);
  expect(tags.length).toBeGreaterThan(12);
  expect(tags.every(t=>t.startsWith(`GOLF ${id} `))).toBe(true);
  expect(tags.some(t=>t.includes(feature))).toBe(true);
  expect(tags.some(t=>t.includes('club polos'))).toBe(true);
  expect(tags.some(t=>t.includes('cap row'))).toBe(true);

  // Negative control: same geometry still uses the standard poster for an
  // unrelated tenant so no shared campaign or sports fit-out was overwritten.
  const other={...s,id:'L2-04'};
  print.poster.mockClear();
  casework({...c,s:other,st:legacy}, {...room,s:other}, items.find(i=>i.kind==='wall'&&i.number===positions[0][0])!);
  expect(print.poster).toHaveBeenCalled();
});
