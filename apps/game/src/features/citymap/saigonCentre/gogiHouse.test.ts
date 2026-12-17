import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { diningCeiling, restaurantSoffit } from './diningFront';
import { diningRoom } from './diningRoom';
import { floorPlan, furnish } from './fit';
import { gogiBoothBack, gogiCeilingGrid, gogiExhaust, gogiHouseUnit, gogiHouseScheme, gogiTabletop } from './gogiHouse';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Joinery } from './casework';

const deck = LEVELS.find(d=>d.label==='L5')!;
const room = floorPlan(deck).rooms.find(r=>r.s.id===gogiHouseUnit)!;
const st = interiorScheme(room.s);

it('keeps the approved L5-11 bay, ceiling height, booths and fixtures',()=>{
  expect(room.s).toMatchObject({name:'KHÓI',displayName:'GOGÌ HOUSE',use:'grill'});
  const sameLayout=furnish({...room.s,displayName:room.s.name});
  expect(room.items.filter(i=>i.kind!=='host')).toEqual(sameLayout.items.filter(i=>i.kind!=='host'));
  expect(room.walls).toEqual(sameLayout.walls);
  expect(diningCeiling).toBe(3.356);
  const a=new Atelier(), block=vi.spyOn(a,'block');
  restaurantSoffit(a,deck,room.s,st);
  expect(block.mock.calls.some(([, , y, , , h])=> Math.abs(y-h/2-deck.y-diningCeiling)<1e-9)).toBe(true);
});
it('mounts a centered black exhaust above an existing table and a round grill at its surface',()=>{
  const b=room.items.find(i=>i.kind==='table'||i.kind==='booth')!.b;
  const a=new Atelier(), tube=vi.spyOn(a,'tube'), round=vi.spyOn(a,'round');
  gogiExhaust(a,b,deck.y,deck.y+diningCeiling);
  expect(tube.mock.calls[0]?.[0]).toEqual([b.x,deck.y+2.19+.27,b.z]);
  expect(tube.mock.calls[0]?.[1][1]).toBeGreaterThan(deck.y+3.3);
  expect(round.mock.calls.every(([,, ,r])=>r<=.232)).toBe(true);
  const surface=deck.y+.771;
  gogiTabletop(a,b,surface,0);
  expect(round.mock.calls.some(([x,y,z,r])=>x===b.x&&z===b.z&&y>surface&&r>.2)).toBe(true);
});
it('uses the site palette and keeps seats mounted on the existing fixture anchors',()=>{
  const base=interiorScheme({...room.s,id:'L5-111'});
  expect(st).toEqual(gogiHouseScheme(base));
  const item=room.items.find(i=>i.kind==='booth')!;
  const put=vi.fn<Joinery['put']>();
  diningRoom({a:new Atelier(),s:room.s,y:deck.y,soffit:deck.soffit,st,mill:{} as Joinery['mill'],put},room,item);
  const booths=put.mock.calls.filter(([key,,b])=>key==='GOGÌ HOUSE timber booth'&&b===item.b);
  expect(booths.map(([, , ,u,,v])=>[u,v])).toEqual([[0,.709]]);
  expect(put.mock.calls.filter(([key])=>/oak chair/.test(key))).toHaveLength(2);
});
it('keeps the new booth rails and ceiling grid inside the existing envelopes',()=>{
  const a=new Atelier(), box=vi.spyOn(a,'box'), block=vi.spyOn(a,'block');
  gogiBoothBack(a);
  expect(box).toHaveBeenCalledTimes(5);
  expect(box.mock.calls.every(([x,y,z,w,h,d])=>
    Math.abs(x)+w/2<=.903 && y+h/2<.986 && Math.abs(z)+d/2<=.282)).toBe(true);
  const {front,width,depth}=room.s, h=deck.y+diningCeiling;
  block.mockClear();
  gogiCeilingGrid(a,front,width,depth,h);
  expect(block.mock.calls.length).toBeGreaterThan(12);
  expect(block.mock.calls.filter(([,x,y,z,w,hh,d])=>
    !(Math.abs(x)+w/2<width/2 && z-d/2>=.17 && z+d/2<=depth-.17 && y-hh/2>=h-.36))
    .map(([,x,y,z,w,hh,d])=>({x,y:y-h,z,w,hh,d,width,depth}))).toEqual([]);
});
