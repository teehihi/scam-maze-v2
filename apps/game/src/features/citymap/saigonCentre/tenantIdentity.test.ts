import { expect, it } from 'vitest';
import { diningPlaces } from './b2Life';
import { furnish } from './fit';
import { lowlandsName, lowlandsUnit } from './lowlands';
import { LEVELS } from './plan';
import { programme } from './programme';
import { storefrontAliases } from './tenantIdentity';

it('keeps game unit identifiers, the ĐÁ variant and the QUÊ restaurant after the B2 rename',()=>{
  const b2=LEVELS[0], rooms=programme(b2);
  const unit=rooms.find(s=>s.id===lowlandsUnit)!;
  const variant=Array.from('ĐÁ').reduce((n,s)=>(n*31+s.charCodeAt(0))>>>0,b2.index+1)%997;
  expect(unit.name).toBe(lowlandsName);
  expect(unit.displayName).toBe('LOWLANDS COFFEE');
  expect(unit.variant).toBe(variant);
  expect(unit.use).toBe('cafe');
  expect(unit.form).toBe('open');
  expect(furnish(unit).items).toEqual(furnish({...unit,name:'ĐÁ'}).items);
  expect(furnish(unit).walls).toEqual(furnish({...unit,name:'ĐÁ'}).walls);
  expect(rooms.find(s=>s.id==='B2-15')).toMatchObject({name:'QUÊ',displayName:'QUÊ',use:'dining'});
  expect(diningPlaces(b2).filter(p=>p.role==='seat')).toHaveLength(5);
});

it('exports the confirmed storefront names without reassigning tenant uses or sibling entrances',()=>{
  const all=LEVELS.flatMap(d=>programme(d));
  expect(LEVELS.map(l=>programme(l).length)).toEqual([43,40,46,53,51,24,27]);
  for(const [id,name] of Object.entries(storefrontAliases))
    expect(all.find(s=>s.id===id)?.displayName).toBe(name);
  expect(all.find(s=>s.id==='L4-10')).toMatchObject({name:'NẾP',displayName:'NẾP (UNICOOL)'});
  expect(all.find(s=>s.id==='L1-34')?.displayName).toBe('QUACKOVSKI');
  expect(all.find(s=>s.id==='B1-11')?.displayName).toBe('Style by CNJ');
  expect(all.find(s=>s.id==='L2-34')?.displayName).toBe('CNJ');
});
