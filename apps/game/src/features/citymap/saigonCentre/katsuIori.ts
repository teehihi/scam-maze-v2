import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const katsuIoriUnit='B2-10';
const root=axis(0,0);
const umber=paint(0x30251f,Finish.enamel,.53);
export const ioriWood=veneer(0xa46d44);
export const ioriTile=paint(0xdfd4bd,Finish.ceramic,.47);
const ash=veneer(0xc09b6e);
const riceWhite=paint(0xeee5cd,Finish.stone,.85);
const porcelain=paint(0xf3eadd,Finish.ceramic,.36);
const amber=light(0xffead1,1.38);
const red=paint(0x8a3d32,Finish.enamel,.52);
const crust=[0xa45d29,0xc68637,0xdb9c4b,0xe2ab62].map(c=>paint(c,Finish.stone,.86));
const meat=paint(0xf4c8a4,Finish.stone,.75);
const leaf=[0xb5bc8d,0xd3cca8,0xa6b27b,0xd6d2ab].map(c=>paint(c,Finish.fabric,.87));
const sauce=paint(0x554030,Finish.ceramic,.38);
const brass=steel(0x967345,.53);

export function katsuIoriScheme(s:Scheme):Scheme{
  return {...s,fascia:umber,trim:brass,lining:ioriTile,end:ioriWood,cabinetry:ioriWood,backing:ioriTile,
    floor:paint(0xc0af99,Finish.honedTile,.63),top:ash,ceiling:ioriTile,lamp:amber,glazing:glass(0xe2e5db,.108),logo:0xf4e9d8};
}

// Two distinct portions; thick cut ends, overlapping gold panko and thin cabbage,
// served over a rack on the fixture tabletop, not a flat menu decal.
export function katsuIoriTray(a:Atelier,style:number){
  form(a,root,0,0,0,[[0,.268,.162],[.012,.299,.184],[.022,.313,.195]],umber,16,.35);
  a.round(-.084,.032,0,.137,.026,porcelain,18);
  a.round(-.084,.046,0,.119,.005,ioriTile,16);
  for(let j=-3;j<=3;j++) a.tube([-.084+j*.025,.050,-.077],[-.084+j*.025,.050,.069],.002,brass,5);
  const sz=style===1?.84:1;
  for(let j=0;j<5;j++){
    const x=-.180+j*.038, z=-.031+Math.sin(j*1.7+style)*.007, length=(.074+Math.sin((j+1)*.48)*.036)*sz;
    form(a,root,x,.052,z,[[0,.018,length*.38],[.008,.020,length*.49],[.034,.019,length*.48],[.043,.016,length*.38]],
      crust[(j+style)%crust.length],12,.44);
    a.box(x+.019,.074,z,.002,.025,length*.72,meat);
    for(let p=0;p<7;p++){
      const u=x+.014*Math.sin(p*2.41+j), v=z+length*.37*Math.cos(p*1.81+j);
      a.oval(u,.096+Math.sin(p*1.2)*.003,v,.0038,.004,.0031,crust[(p+j+1)%crust.length],5,3);
    }
  }
  for(let j=0;j<17;j++){
    const p=j*2.4;
    const x=-.061+Math.cos(p)*(.018+j*.0020), z=.073+Math.sin(p)*(.008+j*.0011);
    a.tube([x,.053+(j%4)*.005,z],[x+.016*Math.cos(p+1),.057+(j%4)*.005,z+.017*Math.sin(p+1)],.0028,leaf[j%leaf.length],4);
  }
  form(a,root,.181,.023,-.069,[[0,.043,.043],[.027,.058,.058],[.048,.061,.061]],porcelain,16);
  a.oval(.181,.067,-.069,.052,.025,.049,riceWhite,12,6);
  for(let j=0;j<12;j++){
    const p=j*2.4,r=.013+(j%5)*.008;
    a.oval(.181+r*Math.cos(p),.084-(j%4)*.004,-.069+r*Math.sin(p),.008,.004,.004,porcelain,5,3);
  }
  form(a,root,.175,.025,.083,[[0,.041,.041],[.026,.055,.055],[.036,.057,.057]],red,16);
  a.round(.175,.062,.083,.052,.003,sauce,14);
  for(const x of [.162,.181,.19]) a.round(x,.065,.076,.005,.003,leaf[1],6);
  a.box(.006,.031,-.150,.039,.016,.023,porcelain);
  for(const k of [-1,1]) a.tube([-.102,.043,-.149+k*.009],[.123,.043,-.149+k*.009],.0036,ioriWood,5,.0026);
}

export function katsuIoriPendant(a:Atelier,b:Item['b'],y:number){
  form(a,b,0,y,0,[[-.062,.18,.18],[.012,.179,.179],[.078,.141,.141],[.132,.07,.07]],ioriTile,16);
  a.block(b,0,y+.135,0,.09,.053,.09,umber);
  form(a,b,0,y-.067,0,[[0,.155,.155],[.011,.157,.157]],amber,16);
}

export function katsuIoriBackbar(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const f=-d*.47-.07, h=Math.min(.356,(w-.35)/3);
  if(number===0){
    a.block(b,0,y+2.678,f+.068,w-.18,.76,.13,umber);
    mill.print.suppliedSign(katsuIoriUnit,a,b,0,y+2.713,f-.001,h);
  }else{
    a.block(b,0,y+2.678,f+.068,w-.18,.76,.13,umber);
    mill.print.sign(a,b,-w*.226,y+2.673,f-.002,w*.41,.136,'PORK LOIN SET',0xffeacc,3,.79);
    mill.print.sign(a,b,w*.226,y+2.673,f-.002,w*.41,.136,'TENDERLOIN SET',0xffeacc,3,.79);
    a.block(b,0,y+2.676,f-.003,.024,.262,.014,brass);
  }
}

export function katsuIoriHost(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i;
  const h=Math.min(.24,(b.width-.12)/3), f=-d/2+.004;
  a.block(b,0,y+.455,f+.012,3*h+.047,h+.036,.024,umber);
  mill.print.suppliedSign(katsuIoriUnit,a,b,0,y+.455,f-.007,h);
}
