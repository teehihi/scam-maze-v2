import { type Atelier, axis, Finish, glass, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { handBags, shoes } from './clothing';
import { windowModel } from './collection';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export type WestFashionUnit = 'L2-02' | 'L2-03' | 'L2-05';
export function isWestFashionUnit(id: string): id is WestFashionUnit {
  return id === 'L2-02' || id === 'L2-03' || id === 'L2-05';
}

const plaster = paint(0xeee5d4, Finish.stone, .71);
const paleOak = paint(0xd2ae7a, Finish.counterOak, .58);
const cream = paint(0xf0e6d6, Finish.honedTile, .49);
const brass = steel(0xbb9a5f, .45);
const sand = paint(0xbeb09d, Finish.honedTile, .54);
const umber = veneer(0x805e44);
const graphite = paint(0x29292b, Finish.stone, .72);
const silver = paint(0xb8c1c5, Finish.brushedBand, .48, .60);
const plasterGrey = paint(0xadb7bc, Finish.stone, .66);
const porousGrey = paint(0xc4c9cb, Finish.granite, .70);
const smokyBlue = glass(0x1479d0,.68);
const coolLine = light(0xd8e9fc,1.05);
const honey = light(0xffe1aa,1.22);
const white = light(0xffeed4,1.14);

// Only room finishes. Leave the exterior fascia, sign colour and window hardware unchanged.
export function westFashionScheme(s: Scheme, id: WestFashionUnit): Scheme {
  if (id === 'L2-02') return {
    ...s, floor: paleOak, lining: plaster, end: plaster, backing: cream,
    cabinetry: paleOak, top: cream, lamp: honey, ceiling: plaster,
  };
  if (id === 'L2-03') return {
    ...s, floor: cream, lining: sand, end: sand, backing: sand,
    cabinetry: umber, top: cream, lamp: white, ceiling: cream,
  };
  return {
    ...s, floor: porousGrey, lining: plasterGrey, end: plasterGrey, backing: silver,
    cabinetry: silver, top: porousGrey, lamp: coolLine, ceiling: plasterGrey,
  };
}

export function westFashionCheckout(c: Joinery, item: Item, id: WestFashionUnit) {
  const { a, y, mill } = c;
  const { b, depth } = item;
  const front = -(depth - .025) * .5;
  const h = Math.min(.265,(b.width-.19)/3);
  const mount = id === 'L2-02' ? cream : id === 'L2-03' ? graphite : silver;
  a.block(b,0,y+.51,front-.006,h*3+.074,h+.048,.028,mount);
  mill.print.suppliedSign(id,a,b,0,y+.51,front-.022,h);
}

function bayBags(c: Joinery, b: Bay, y: number, span: number, number: number) {
  c.put('WEST accessory row '+number, a=>handBags(a,number),b,0,y,0,Math.min(span-.13,1.06),.89,.81);
}

function atelierBag(a: Atelier, colour: number) {
  const b = axis(0,0);
  const leather=paint(colour,Finish.fabric,.48,.10);
  form(a,b,0,0,0,[[0,.170,.071],[.036,.199,.085],[.171,.190,.069],[.201,.164,.054]],leather,16,.50);
  for(const v of [-.042,.042]) arc(a,b,0,.193,v,.127,.184,.011,leather,15);
  a.block(b,0,.127,-.074,.095,.039,.018,brass);
}

function majouEditorial(c: Joinery, b: Bay, d: number, h: number, n: number) {
  const { a, y, mill, s } = c;
  const w=b.width-.068, back=d*.5-.114;
  const top=y+h-.263, bottom=y+.393, center=(top+bottom)*.5;
  a.block(b,0,center,back,w,top-bottom,.078,paleOak);
  a.block(b,0,top-.055,0,w,.093,d-.104,cream);
  a.block(b,0,top-.106,-.134,w-.11,.015,.024,honey);
  for (const u of [-w*.46,w*.46])
    a.block(b,u,center,back-.046,.021,top-bottom-.11,.026,brass);
  mill.print.suppliedSign(s.id,a,b,0,top-.329,back-.043,Math.min(.32,(w-.16)/3));
  for(let j=0;j<2;j++){
    const yy=bottom+.49+j*.54;
    a.block(b,0,yy-.028,0,w-.12,.057,d-.132,cream);
    a.block(b,0,yy-.049,-d*.36,w-.15,.017,.023,brass);
    if(j===0) bayBags(c,b,yy, w,n%4);
    else c.put('WEST Majou bag '+(n%2), kit=>atelierBag(kit,n%2 ? 0x9b4a5b : 0x525447),
      b,0,yy,-.021,1,1,1,.22);
  }
}

function tailoredJacket(a: Atelier, tone: number) {
  const b=axis(0,0);
  const cloth=paint(tone,Finish.textile,.83), hem=paint(0x30313a,Finish.textile,.88);
  form(a,b,0,0,0,[[-.71,.178,.071],[-.40,.159,.070],[-.165,.199,.088],[-.077,.113,.058]],cloth,16,.76);
  a.tube([-.182,-.13,0],[-.231,-.646,.015],.057,cloth,10,.047);
  a.tube([.182,-.13,0],[.237,-.635,-.009],.059,cloth,10,.047);
  for(const k of [-1,1]) {
    a.beam(locate(b,k*.07,-.128,-.062),locate(b,k*.02,-.35,-.078),.041,.012,hem);
    a.block(b,k*.096,-.52,-.072,.098,.045,.013,cloth);
  }
  for(let i=0;i<3;i++)a.round(.013,-.411-i*.089,-.073,.006,.009,brass,6);
  a.tube([-.137,-.102,0],[0,-.042,0],.014,umber,7);
  a.tube([.137,-.102,0],[0,-.042,0],.014,umber,7);
  a.tube([0,-.047,0],[0,.023,0],.006,silver,6);
}

function sandrawEditorial(c: Joinery, b: Bay, d: number, h: number, n: number) {
  const { a, y, mill, s }=c;
  const w=b.width-.075, back=d*.5-.112, boardH=h-.583;
  a.block(b,0,y+.414+boardH*.5,back,w,boardH,.051,sand);
  // Travertine panel joints stay behind the coat; no panels in the walkway.
  for(const j of [1,2,3,4])a.block(b,0,y+.43+j*boardH*.18,back-.028,w-.024,.013,.012,cream);
  mill.print.suppliedSign(s.id,a,b,0,y+h-.457,back-.042,Math.min(.334,(w-.17)/3));
  const railH=y+h-1.107;
  const span=Math.min(w-.11,.935);
  a.tube(locate(b,-span*.5,railH,-.003),locate(b,span*.5,railH,-.003),.014,graphite,8);
  const tones=[0x282b35,0x615554,0x8a7764];
  const colour=tones[n%tones.length];
  c.put('WEST Sandraw tailoring '+colour, kit=>tailoredJacket(kit,colour),b,0,railH,-.006,1,1,1,.08);
  a.block(b,0,y+.522,0,w-.17,.065,d-.107,umber);
  a.block(b,0,y+.568,0,w-.254,.025,d-.176,cream);
}

function labelEditorial(c: Joinery, b: Bay, d: number, h: number, n: number) {
  const { a, y, mill, s }=c;
  const w=b.width-.076, back=d*.5-.105, boardH=h-.588;
  a.block(b,0,y+.406+boardH*.50,back,w,boardH,.07,silver);
  for(const k of [-1,1]) {
    a.block(b,k*w*.445,y+.412+boardH*.48,back-.056,.043,boardH*.82,.033,graphite);
    a.block(b,k*w*.424,y+.412+boardH*.48,back-.067,.023,boardH*.82,.021,coolLine);
  }
  mill.print.suppliedSign(s.id,a,b,0,y+h-.49,back-.049,Math.min(.32,(w-.16)/3));
  a.block(b,0,y+1.26,d*.12,w*.728,1.14,.034,smokyBlue);
  a.block(b,0,y+.711,-.027,w*.745,.072,d-.145,porousGrey);
  a.block(b,0,y+.453,-.027,w*.36,.461,d-.245,silver);
  const colour=n%2 ? 0x2c384d : 0xd0bca4;
  c.put('WEST Label Lag bag '+colour,kit=>atelierBag(kit,colour),b,0,y+.747,-.031,1,1,1,.18);
}

export function westFashionFeature(c: Joinery,b:Bay,d:number,h:number,n:number,id:WestFashionUnit) {
  if(id==='L2-02') return majouEditorial(c,b,d,h,n);
  if(id==='L2-03') return sandrawEditorial(c,b,d,h,n);
  return labelEditorial(c,b,d,h,n);
}

const clothingStory = {
  'L2-02': [0xe7d5c4,0xe4acaf,0xb86f7b,0x596958,0x9b624f,0xc4af99,0x3e363d],
  'L2-03': [0xe2d8c8,0xc4ab8b,0x8a776b,0x4a5055,0x303843,0x595450,0x252630],
  'L2-05': [0xdce3e7,0xb3b6a7,0x7298aa,0x324362,0x3f515a,0x536b6d,0x20242c],
};
export function westFashionClothing(id: WestFashionUnit, index: number) {
  const colours = clothingStory[id], from = (index % 4) * 2;
  return [...colours.slice(from), ...colours.slice(0,from)];
}

export function westFashionRailMetal(id: WestFashionUnit) {
  return id === 'L2-02' ? brass : id === 'L2-03' ? graphite : silver;
}

export function westFashionPlinth(c: Joinery, item: Item, id: WestFashionUnit) {
  const { a,y }=c, { b, depth:d }=item, w=b.width;
  if(id==='L2-03'){
    a.block(b,0,y+.332,0,w-.07,.648,d-.07,umber);
    a.block(b,0,y+.669,0,w,.044,d,cream);
    for(const k of [-1,1]) {
      a.block(b,k*w*.254,y+.72,-d*.12,w*.35,.055,d*.44,sand);
      c.put('WEST Sandraw footwear '+k,kit=>shoes(kit,k===1?2:1),b,k*w*.254,y+.748,-d*.095,w*.28,1,.86);
    }
  }else{
    for(const k of [-1,1]){
      a.block(b,k*w*.37,y+.38,0,w*.14,.726,d*.81,porousGrey);
      a.block(b,k*w*.37,y+.34,-d*.38,w*.09,.639,.044,silver);
    }
    a.block(b,0,y+.751,0,w,.066,d,silver);
    a.block(b,0,y+.393,d*.36,w*.79,.031,.075,silver);
    a.block(b,w*.31,y+.967,d*.21,w*.23,.367,.026,smokyBlue);
    a.block(b,w*.31,y+.817,d*.223,w*.26,.07,.083,silver);
    c.put('WEST Label Lag plinth bags',kit=>handBags(kit,3),b,-w*.11,y+.784,-.066,w*.61,.98,1);
  }
}

export function westFashionRunway(c: Joinery, item: Item, id: WestFashionUnit) {
  const { a,y,st }=c, { b,depth:d,number }=item, w=b.width;
  const material=id==='L2-02'?cream:id==='L2-03'?umber:porousGrey;
  a.block(b,0,y+.121,0,w-.054,.226,d-.063,material);
  a.block(b,0,y+.241,0,w,.024,d,st.top);
  const palette: [number, number, number][] = id==='L2-02'
    ? [[1,0xb96574,0x322835],[3,0xe3c7b5,0x765966],[5,0x7d8866,0x433637]]
    : id==='L2-03' ? [[0,0x242d37,0x343038],[2,0x877459,0x4b3e3f],[4,0xe0d3bd,0x857364]]
    : [[4,0x59636c,0x31353f],[2,0x304558,0x697a82],[0,0x2b2d39,0xc1b199]];
  const count=Math.max(1,Math.floor(w/.85));
  for(let j=0;j<count;j++){
    const [look,body,trousers]=palette[(number*2+j)%palette.length];
    const angle=j%2?-.21:.14;
    const bay=rotated(b,(j-(count-1)*.5)*w/count,0,w/count);
    c.put(`WEST showroom ${id} ${look}`,kit=>windowModel(kit,look,{body,trousers}),bay,0,y+.253,.026,.97,.97,.97,angle);
  }
}
