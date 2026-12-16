import { b2FixtureBrand } from './tenantIdentity';
import { annomCafeUnit, annomMarketUnit } from './annom';
import { expect, it } from 'vitest';
import { diningPlaces } from './b2Life';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { furnish, furnishingAt } from './fit';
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
  const rails=furnish(unit).items.filter(i=>i.kind==='screen');
  expect(rails).toHaveLength(3);
  const motion=createCentreMotion(furnishingAt);
  try{
    for(let v=-1.8;v<=2.4;v+=.20){
      const [x,z]=point(unit.front,0,v);
      expect(motion.canStand(b2,x,z,b2.y,.30,true),`entrance at ${v}`).toBe(true);
    }
    for(let v=.5;v<=5.1;v+=.20){
      const [x,z]=point(unit.front,-4.32,v);
      expect(motion.canStand(b2,x,z,b2.y,.30,true),`escalator-side aisle at ${v}`).toBe(true);
    }
    for(const i of rails)expect(motion.canStand(b2,i.b.x,i.b.z,b2.y,.30,true)).toBe(false);
  }finally{motion.dispose();}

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

it('retains the two adjacent B2 market and cafe programs as separate game units',()=>{
  const rooms=programme(LEVELS[0]);
  const market=rooms.find(r=>r.id===annomMarketUnit)!;
  const café=rooms.find(r=>r.id===annomCafeUnit)!;
  expect(market).toMatchObject({displayName:'ANNOM GOURMET',use:'market'});
  expect(café).toMatchObject({displayName:'ANNOM CAFÉ',use:'cafe'});
  expect(furnish(market).items).toEqual(furnish({...market,name:'VƯỜN NAM'}).items);
  expect(furnish(café).items).toEqual(furnish({...café,name:'VƯỜN CAFÉ'}).items);
});

it('fits the B1 shoe store without moving its entry or displays',()=>{
  const rooms=programme(LEVELS[1]);
  const shop=rooms.find(r=>r.id==='B1-35')!;
  const prior={...shop,name:'THẲNG'};
  expect(shop).toMatchObject({displayName:'XYZ GRANDSTEP',use:'sport',form:'shop'});
  expect(furnish(shop).items).toEqual(furnish(prior).items);
  expect(furnish(shop).walls).toEqual(furnish(prior).walls);
  expect(rooms.find(r=>r.id==='B1-11')?.displayName).toBe('Style by CNJ');
});

it('preserves the L1 travel bay and nearby approved signs',()=>{
  const rooms=programme(LEVELS[2]);
  expect(rooms.find(r=>r.id==='L1-18')).toMatchObject({displayName:'RIVAGE',use:'luggage'});
  expect(rooms.find(r=>r.id==='L1-03')?.displayName).toBe('LOUIS VUITUOI');
  expect(rooms.find(r=>r.id==='L1-08')?.displayName).toBe('COUCH');
});

it('keeps the open L2 tea salon and the CNJ shops unchanged in the programme',()=>{
  const rooms=programme(LEVELS[3]);
  const tea=rooms.find(r=>r.id==='L2-08')!;
  expect(tea).toMatchObject({name:'TRÀ VÀNG',form:'open',use:'tea'});
  expect(furnish(tea).items.map(i=>i.kind)).toEqual(expect.arrayContaining(['kitchen','counter','table']));
  expect(rooms.find(r=>r.id==='L2-34')?.displayName).toBe('CNJ');
  expect(programme(LEVELS[1]).find(r=>r.id==='B1-11')?.displayName).toBe('Style by CNJ');
});

it('keeps L5 dining and grill fit-outs when supplying five documented signs', () => {
  const rooms = programme(LEVELS[6]);
  for (const [id,name,displayName,use] of [
    ['L5-13', 'SẢ', 'Som Tấm Thai', 'dining'],
    ['L5-15', 'TRE', 'Điểm Tức Tắc', 'dining'],
    ['L5-20', 'HƯƠNG', 'Jin Din Bun', 'dining'],
    ['L5-22', 'LỬA', 'Yakiniku Lite', 'grill'],
    ['L5-24', 'CƠM', 'Kang Hơi', 'dining'],
  ]) {
    const shop = rooms.find((s) => s.id === id)!;
    expect(shop).toMatchObject({name, displayName, use});
    expect(furnish(shop).items).toEqual(furnish({...shop, displayName:name}).items);
    expect(furnish(shop).walls).toEqual(furnish({...shop, displayName:name}).walls);
  }
  expect(rooms.find((s) => s.id === 'L5-14')?.displayName).toBe('TSUKI');
});

it('keeps both L3 footwear and luggage pairs in their original fitted uses', () => {
  const rooms = programme(LEVELS[4]);
  for (const [id,name,displayName,use] of [
    ['L3-04', 'TÀU', 'AMERICAN TOURLISTER', 'luggage'],
    ['L3-05', 'RƠI', 'A.CARRY', 'luggage'],
    ['L3-31', 'GỌNG', 'MUJOLT', 'optics'],
    ['L3-32', 'NHẢY', 'BURKENSTEPS', 'shoes'],
  ]) {
    const shop = rooms.find((s) => s.id === id)!;
    expect(shop).toMatchObject({name, displayName, use});
    expect(furnish(shop).items).toEqual(furnish({...shop, displayName:name}).items);
    expect(furnish(shop).walls).toEqual(furnish({...shop, displayName:name}).walls);
  }
});

it('keeps four photo-referenced storefront identities in their original fitted uses', () => {
  const rooms = [...programme(LEVELS[2]), ...programme(LEVELS[3])];
  for (const [id,name,displayName,use] of [
    ['L1-09', 'MÂY', 'RIMORA', 'luggage'],
    ['L2-06', 'GOLF 09', 'PAR & LONA', 'sport'],
    ['L2-07', 'TEE', 'HAZZLE GOLF', 'sport'],
    ['L2-25', 'SÁNG', 'ONI STRIPE', 'shoes'],
  ]) {
    const shop = rooms.find((s) => s.id === id)!;
    expect(shop).toMatchObject({name, displayName, use});
    expect(furnish(shop).items).toEqual(furnish({...shop, displayName:name}).items);
    expect(furnish(shop).walls).toEqual(furnish({...shop, displayName:name}).walls);
  }
});

it('keeps two pantry fixtures and the L5 ramen room in their original fitted uses', () => {
  const rooms = [...programme(LEVELS[0]), ...programme(LEVELS[6])];
  for (const [id,name,displayName,use] of [
    ['B2-43', 'MUỐI', 'IRVISH', 'pantry'],
    ['B2-26', 'QUÀ', 'ROYAL CRUMB', 'pantry'],
    ['L5-05', 'MÌ SỢI', 'RAMEN ICHIBOWL', 'noodles'],
  ]) {
    const shop = rooms.find((s) => s.id === id)!;
    expect(shop).toMatchObject({name, displayName, use});
    expect(furnish(shop).items).toEqual(furnish({...shop, displayName:name}).items);
    expect(furnish(shop).walls).toEqual(furnish({...shop, displayName:name}).walls);
  }
});

it('keeps both established uses when renaming fragrance and denim signage', () => {
  const rooms = [...programme(LEVELS[2]), ...programme(LEVELS[3])];
  for (const [id,name,displayName,use] of [
    ['L1-16', 'MOUSSE', 'DIPTIC', 'perfume'],
    ['L2-35', 'XANH', 'DSQUBED2', 'denim'],
  ]) {
    const shop = rooms.find((s) => s.id === id)!;
    expect(shop).toMatchObject({name, displayName, use});
    expect(furnish(shop).items).toEqual(furnish({...shop, displayName:name}).items);
    expect(furnish(shop).walls).toEqual(furnish({...shop, displayName:name}).walls);
  }
});

it('keeps the original L1 skincare counter and fitted geometry when applying the La Prélune sign', () => {
  const counter = programme(LEVELS[2]).find(s => s.id === 'L1-38')!;
  expect(counter).toMatchObject({name:'NÉN',displayName:'LA PRÉLUNE',use:'cosmetics'});
  expect(furnish(counter).items).toEqual(furnish({...counter,displayName:counter.name}).items);
});

it('fits the three Lê Lợi fragrance and beauty signs without changing their fitting seeds', () => {
  const row = programme(LEVELS[2]).filter((s) => ['L1-05', 'L1-06', 'L1-07'].includes(s.id));
  expect(row.map(({name, displayName, use}) => [name, displayName, use])).toEqual([
    ['THẢO', 'L’OCCITRINE', 'perfume'],
    ['CÉLESTE', 'XERVOIX', 'perfume'],
    ['NỤ', 'ELIXELLE', 'cosmetics'],
  ]);
  for (const shop of row) {
    const before = furnish({...shop, displayName: shop.name});
    expect(furnish(shop).items).toEqual(before.items);
    expect(furnish(shop).walls).toEqual(before.walls);
  }
});

it('publishes the first approved signage batch without renaming fixture seeds',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName,use] of [
    ['B2-29','LA MIE','BreadBark','bakery'],
    ['L3-41','ĐỒI','MIYUMI','cafe'],
    ['L5-03','GÀ','POULOL','grill'],
    ['L5-04','XƯỞNG',"L'USINETTE",'cafe'],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName,use});
});

it('keeps nine original furnishing seeds while installing the second artwork batch',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["L2-31","VŨ","CALVIN CLYNE"],
    ["L2-30","ĐƯỜNG","ARMANNO EXCHANGE"],
    ["L2-29","TÂY","PEDRÉ"],
    ["L2-28","ÉLAN","ALDU"],
    ["L2-27","BẮC","TOMMY HILLFIGURE"],
    ["L4-18","GÓC RỘNG","DJY"],
    ["L4-19","NHỎ","MINIGÜD"],
    ["L1-17","CÔTE","KENZOO"],
    ["L1-23","NẮNG","RuNằm"],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName});
  expect(rooms.find(s=>s.id==='L4-20')?.displayName).toBe('NHỊP');
});

it('exports the four next approved identities without relabelling unresolved bays',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["B1-27","MẮT","OWNDAZE"],
    ["L2-39","MÙA","CHARLES & NEAT"],
    ["L2-41","RUBAN","LYNX"],
    ["L5-02","LÁ CHANH","RẮC THÁI"],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName});
  expect(rooms.find(s=>s.id==='L2-40')?.name).toBe('LỐI');
  expect(rooms.find(s=>s.id==='L5-01')?.name).toBe('LỤC');
});

it('exports the two approved B2 units from batch 04 without moving or reseeding either',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["B2-36","BÒ ĐỎ","MEAT & MATE"],
    ["B2-18","MẠCH","YUMAZAKI"],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName});
  expect(rooms.find(s=>s.id==='B2-31')?.displayName).toBe('CHẢ');
  expect(rooms.find(s=>s.id==='B2-19')?.displayName).toBe('ĐẬU');
  expect(rooms.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
});

it('exports the two approved L3 units from batch 04 without moving or reseeding either',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["L3-36","MỊN","GIORDANOVA LADIES"],
    ["L3-37","SỌC","FIVA"],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName});
  expect(rooms.find(s=>s.id==='B2-31')?.displayName).toBe('CHẢ');
  expect(rooms.find(s=>s.id==='B2-19')?.displayName).toBe('ĐẬU');
  expect(rooms.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
});

it('exports the two approved L5 units from batch 04 without moving or reseeding either',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["L5-25","SUMI","GYU SIZZLE"],
    ["L5-26","TIÊU","PEPPER PUNCH"],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName});
  expect(rooms.find(s=>s.id==='B2-31')?.displayName).toBe('CHẢ');
  expect(rooms.find(s=>s.id==='B2-19')?.displayName).toBe('ĐẬU');
  expect(rooms.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
});

it('exports batch 05 meal, chocolate-counter and beauty-island identities without renaming XYZ GRANDSTEP',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ['B2-17','GẠO','CƠM TẤM MỘT DĨA'],
    ['B2-27','CA CAO','MAROO STATION'],
    ['B1-12','LAVANDE','YVES ROCHEUX'],
  ]) expect(rooms.find(s=>s.id===id)).toMatchObject({id,name,displayName});
  expect(rooms.find(s=>s.id==='B1-35')?.displayName).toBe('XYZ GRANDSTEP');
});

it('keeps the bookstore and shallow toy kiosk while rebranding the enclosed L4 toy tenant',()=>{
  const rooms=LEVELS.flatMap(level=>programme(level));
  expect(rooms.find(s=>s.id==='L4-13')).toMatchObject({id:'L4-13',name:'HỘP',displayName:'PLOP MART',use:'toys'});
  expect(rooms.find(s=>s.id==='L4-14')?.displayName).toBe('SAHARA');
  expect(rooms.find(s=>s.id==='L4-17')?.displayName).toBe('BÔNG');
});

it('mounts the new L2 shoe tenant alongside the existing Tommy analogue',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L2-26')).toMatchObject({name:'LÒ XO',displayName:'SOLE HAAN',use:'shoes'});
  expect(spaces.find(s=>s.id==='L2-27')?.displayName).toBe('TOMMY HILLFIGURE');
  expect(spaces.find(s=>s.id==='L2-25')).toMatchObject({name:'SÁNG',displayName:'ONI STRIPE',use:'shoes'});
});

it('exports the approved display identity for L4-12 and leaves existing neighbors intact',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L4-12')).toMatchObject({name:'NHÀ',displayName:'QHOMIE'});
  expect(spaces.find(s=>s.id==='L4-13')?.displayName).toBe('PLOP MART');
  expect(spaces.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
  expect(spaces.find(s=>s.id==='L5-18')?.displayName).toBe('MÁT LẠNH');
  expect(spaces.find(s=>s.id==='L1-03')?.displayName).toBe('LOUIS VUITUOI');
});

it('exports the approved display identity for L5-17 and leaves existing neighbors intact',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L5-17')).toMatchObject({name:'MÂY HỒNG',displayName:'the 351F'});
  expect(spaces.find(s=>s.id==='L4-13')?.displayName).toBe('PLOP MART');
  expect(spaces.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
  expect(spaces.find(s=>s.id==='L5-18')?.displayName).toBe('MÁT LẠNH');
  expect(spaces.find(s=>s.id==='L1-03')?.displayName).toBe('LOUIS VUITUOI');
});

it('exports the approved display identity for L1-02 and leaves existing neighbors intact',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L1-02')).toMatchObject({name:'ESTELLE',displayName:'Christian Louboots'});
  expect(spaces.find(s=>s.id==='L4-13')?.displayName).toBe('PLOP MART');
  expect(spaces.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
  expect(spaces.find(s=>s.id==='L5-18')?.displayName).toBe('MÁT LẠNH');
  expect(spaces.find(s=>s.id==='L1-03')?.displayName).toBe('LOUIS VUITUOI');
});

it('exports the approved display identity for L1-01 and leaves existing neighbors intact',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L1-01')).toMatchObject({name:'CHÉRIE',displayName:'Chloué'});
  expect(spaces.find(s=>s.id==='L4-13')?.displayName).toBe('PLOP MART');
  expect(spaces.find(s=>s.id==='L5-16')?.displayName).toBe('NHÂN SÂM');
  expect(spaces.find(s=>s.id==='L5-18')?.displayName).toBe('MÁT LẠNH');
  expect(spaces.find(s=>s.id==='L1-03')?.displayName).toBe('LOUIS VUITUOI');
});

it('exposes the approved identity for L5-11, keeping the existing cooking programme',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L5-11')).toMatchObject({name:'KHÓI',displayName:'GOGÌ HOUSE',use:'grill'});
  expect(spaces.find(s=>s.id==='L5-14')?.displayName).toBe('TSUKI');
});

it('exposes the approved identity for L5-12, keeping the existing cooking programme',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  expect(spaces.find(s=>s.id==='L5-12')).toMatchObject({name:'LẨU',displayName:'MANWOW',use:'dining'});
  expect(spaces.find(s=>s.id==='L5-14')?.displayName).toBe('TSUKI');
});

it('keeps the furnishing seeds while exporting lot 10 approved public identities',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["L2-02", "OLIVE", "majou"],
    ["L2-03", "JARDIN", "SANDRAW"],
    ["L2-05", "Ô CỬA", "LABEL LAG"],
    ["L2-22", "CHÂN", "GEOZ"],
    ["L2-33", "DIỆP", "SJG"],
  ]) expect(spaces.find(s=>s.id===id)).toMatchObject({id,name,displayName});
});

it('keeps the furnishing seeds while exporting lot 11 approved public identities',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["B1-29", "KẺ", "CONVERSTAR"],
    ["L3-02", "THẤU", "J!NX"],
    ["L3-03", "CHÀM", "GASP"],
    ["L2-38", "LỤC BẢO", "LUSSH"],
    ["L2-40", "LỐI", "WEEKEND MAX MIRA"],
  ]) expect(spaces.find(s=>s.id===id)).toMatchObject({id,name,displayName});
});

it('keeps the furnishing seeds while exporting lot 12 approved public identities',()=>{
  const spaces=LEVELS.flatMap(level=>programme(level));
  for(const [id,name,displayName] of [
    ["L2-08", "TRÀ VÀNG", "TEA WORTH GOLD"],
    ["L1-04", "MÉRIDIEN", "THE HOUR GLANCE"],
    ["L5-01", "LỤC", "LONG GRIN"],
    ["L5-23", "MÂM", "GENKYO SUSHI"],
    ["B2-11", "SỢI", "BAIKO KEN"],
    ["B2-14", "BẾP THAN", "TSUKOJI GRILL"],
    ["B2-12", "SASA", "TSUKOJI SUSHI"],
  ]) expect(spaces.find(s=>s.id===id)).toMatchObject({id,name,displayName});
});


it('uses the approved B2 public names on the three secondary fixture marks without renaming other bays', () => {
  const rooms = programme(LEVELS.find(level => level.label === 'B2')!);
  for (const [id, internal, display] of [
    ['B2-11','SỢI','BAIKO KEN'],
    ['B2-12','SASA','TSUKOJI SUSHI'],
    ['B2-14','BẾP THAN','TSUKOJI GRILL'],
  ]) {
    const room = rooms.find(s => s.id === id)!;
    expect(room.name).toBe(internal);
    expect(room.displayName).toBe(display);
    for (const fixture of ['counter', 'menu', 'backbar', 'curtain'] as const)
      expect(b2FixtureBrand(id, room.name, fixture)).toBe(display);
  }
  expect(b2FixtureBrand('B2-19', 'ĐẬU', 'backbar')).toBe('ĐẬU');
  expect(b2FixtureBrand('B2-29', 'LA MIE', 'counter')).toBe('BreadBark');
  expect(b2FixtureBrand('B2-29', 'LA MIE', 'backbar')).toBe('LA MIE');
});
