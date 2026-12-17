import { black, brass, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { terminal,type Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const niospiraUnit='B1-37';
const espresso=paint(0x392421,Finish.enamel,.49);
const cocoa=paint(0x4d3229,Finish.enamel,.52);
const crema=paint(0xe4cfad,Finish.fleck,.57);
const dark=paint(0x252225,Finish.enamel,.49);
const shell=paint(0xb6a697,Finish.enamel,.53);
const walnut=veneer(0xa87953);
const clay=paint(0xaf745a,Finish.enamel,.50);
const linen=paint(0xcba68c,Finish.textile,.83);
const copper=steel(0xb58763,.49);
const chrome=steel(0x8f9290,.43);
const glaze=paint(0xece1ce,Finish.ceramic,.40,.047);
const lightWarm=light(0xffe2be,1.34);
const caf=paint(0x68362b,Finish.enamel,.61);
const lucent=glass(0xe1e4df,.138);
const tone=[0x903e4d,0x2f6a66,0xc88642,0x876480,0x577890,0x4e5a44,0xaa784f,0xb09b73];
const capsuleShell=tone.map(color=>paint(color,Finish.enamel,.46,.10));
const packaging=tone.map(color=>paint(color,Finish.carton,.69));

export function niospiraScheme(s:Scheme):Scheme{
  return {...s,fascia:espresso,logo:0xffeed7,trim:copper,lining:crema,end:walnut,floor:crema,
    cabinetry:walnut,top:crema,backing:cocoa,lamp:lightWarm,fabric:linen,
    swatch:[0x392421,0xe4cfad,0xa87953,0xaf745a,0x4e5a44]};
}

function cup(a:Atelier,b:Bay,u:number,y:number,v:number){
  a.round(...locate(b,u,y+.008,v),.070,.016,glaze,14,.064);
  form(a,b,u,y+.017,v,[[0,.031,.031],[.009,.036,.036],[.045,.048,.048],
    [.058,.047,.047],[.056,.041,.041],[.038,.038,.038]],glaze,15,1,false);
  a.round(...locate(b,u,y+.069,v),.039,.006,caf,14,.036);
  a.tube(locate(b,u+.039,y+.061,v),locate(b,u+.061,y+.055,v),.007,glaze,7);
  a.tube(locate(b,u+.061,y+.055,v),locate(b,u+.061,y+.041,v),.007,glaze,7);
  a.tube(locate(b,u+.061,y+.041,v),locate(b,u+.040,y+.036,v),.007,glaze,7);
}

function capsule(a:Atelier,b:Bay,u:number,y:number,v:number,k:number,scale=1){
  form(a,b,u,y,v,[[0,.024*scale,.024*scale],[.008*scale,.028*scale,.028*scale],
    [.019*scale,.025*scale,.025*scale],[.048*scale,.017*scale,.017*scale]],
    capsuleShell[k%tone.length],12,1);
  a.round(...locate(b,u,y+.008*scale,v),.028*scale,.006*scale,copper,12,.027*scale);
}

function capsuleBox(a:Atelier,b:Bay,u:number,y:number,v:number,k:number,wide:number){
  a.block(b,u,y+.121,v,wide,.242,.071,packaging[k%tone.length]);
  a.block(b,u,y+.232,v,wide-.010,.019,.073,copper);
  a.block(b,u,y+.125,v-.040,wide*.47,.039,.004,crema);
  a.block(b,u,y+.067,v-.041,wide*.30,.010,.003,cocoa);
}

/** Compact capsule-brewing unit, not the old espresso-grinder assembly. */
function compact(a:Atelier,variant:number){
  const wide=variant===1?.333:.248, deep=variant===1?.365:.328;
  const finish=variant===0?dark:variant===1?clay:shell;
  a.box(0,.023,0,wide,.046,deep,dark);
  a.box(0,.031,-deep*.31,wide-.035,.012,deep*.395,chrome);
  a.box(0,.159,deep*.201,wide-.017,.253,deep*.489,finish);
  a.box(0,.276,-deep*.068,wide,.099,deep*.767,finish);
  a.box(0,.238,-deep*.292,wide*.72,.035,.075,copper);
  a.round(0,.218,-deep*.313,.032,.032,dark,12,.032);
  for(const side of [-1,1])a.box(side*(wide*.5-.022),.300,deep*.074,.020,.012,.155,chrome);
  a.box(0,.327,deep*.046,.067,.015,.081,copper);
  for(let j=0;j<4;j++)
    a.box(0,.040,-deep*.407+j*.022,wide*.72,.009,.008,dark);
  a.box(0,.288,-deep*.468,.066,.012,.009,lightWarm);
  if(variant===2){
    a.box(wide*.386,.157,deep*.327,.053,.255,.073,lucent);
    a.box(wide*.386,.294,deep*.327,.058,.022,.079,copper);
  }
}

function run(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width, top=y+.944,z=d*.5;
  a.block(b,0,y+.487,0,w-.035,.842,d-.036,walnut);
  a.block(b,0,top-.037,0,w,.074,d,crema);
  a.block(b,0,y+1.913,z-.059,w-.027,1.937,.071,espresso);
  const n=Math.round(w/.601), step=w/n;
  for(let j=0;j<n;j++){
    const u=(j+.5-n*.5)*step;
    a.block(b,u,y+.520,-z+.026,step-.021,.723,.041,j%2?walnut:cocoa);
    a.block(b,u+.084,y+.754,-z+.004,.184,.020,.022,copper);
  }
  const cap=y+2.861;
  a.block(b,0,cap-.038,0,w-.03,.186,d-.074,espresso);
  a.block(b,0,cap-.133,-z+.052,w-.102,.020,.064,lightWarm);
  const left=-w*.251,right=-left;
  if(number===1){
    a.block(b,0,y+2.347,z-.119,w*.736,.55,.041,cocoa);
    mill.print.suppliedSign(niospiraUnit,a,b,0,y+2.347,z-.142,.371);
    for(const u of [left,0,right]){
      c.put(`NIOSPIRA tasting demonstrator ${number===1&&u===0?1:2}`,kit=>compact(kit,u===0?1:2),b,u,top,-.047,1.06,1.06,1.06,u*.016);
      cup(a,b,u+.32,top,-.117);
    }
    a.block(b,0,y+1.643,z-.165,w*.92,.039,.297,walnut);
    for(let k=-4;k<=4;k++)capsule(a,b,k*w*.082,y+1.664,z-.170,(k+5)%tone.length,1.23);
  }else{
    for(let row=0;row<3;row++){
      const h=y+1.077+row*.458;
      a.block(b,0,h-.024,.142,w-.091,.048,.427,walnut);
      a.block(b,0,h-.048,-.063,w-.122,.017,.034,lightWarm);
      const columns=12, gap=(w-.128)/columns;
      for(let j=0;j<columns;j++){
        const x=(j+.5-columns*.5)*gap, color=(number*3+Math.floor(j*.5)+row*2)%tone.length;
        capsuleBox(a,b,x,h,.203,color,gap*.866);
        if(row===0)capsule(a,b,x,h,.025,color,1.09);
      }
      a.block(b,0,h+.022,-.070,w-.12,.015,.014,copper);
    }
  }
}

function counter(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width, top=y+1.004, front=-d*.5;
  a.block(b,0,y+.083,0,w-.109,.135,d-.073,espresso);
  a.block(b,0,y+.518,0,w-.057,.842,d-.045,walnut);
  a.block(b,0,top-.041,0,w,.082,d,crema);
  const slats=Math.round(w/.137);
  for(let j=0;j<slats;j++){
    const x=(j+.5-slats*.5)*w/slats;
    a.block(b,x,y+.55,front+.018,.070,.723,.037,j%5?walnut:cocoa);
  }
  a.block(b,0,y+.817,front+.021,w-.09,.018,.030,lightWarm);
  const markX=-w*.097;
  a.block(b,markX,y+.552,front+.004,1.525,.474,.027,espresso);
  mill.print.suppliedSign(niospiraUnit,a,b,markX,y+.552,front-.013,.426);
  for(let j=0;j<4;j++){
    const u=-w*.313+j*w*.132;
    a.block(b,u,top+.027,-.020,.729,.054,.584,j%2?walnut:espresso);
    c.put(`NIOSPIRA bar capsule appliance ${j%3}`,kit=>compact(kit,j%3),b,u-.113,top+.054,-.027,1,1,1,(j%2?1:-1)*.128);
    cup(a,b,u+.239,top+.055,-.073);
    capsule(a,b,u+.196,top+.055,.113,(j+6)%tone.length,1.14);
    capsule(a,b,u+.264,top+.055,.108,(j+1)%tone.length,1.14);
  }
  const staff=w*.337;
  terminal(a,b,staff,top,-.044);
  a.block(b,staff-.698,top+.072,-.03,.302,.144,.242,cocoa);
  a.block(b,staff-.698,top+.149,-.03,.306,.026,.249,copper);
}

function tasting(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d,number}=i, top=y+.789, zSeat=Math.min(.72,d*.5-.258);
  a.round(...locate(b,0,y+.062,0),.321,.062,espresso,16,.298);
  a.round(...locate(b,0,y+.392,0),.064,.682,copper,12,.062);
  a.round(...locate(b,0,top-.04,0),.523,.080,crema,24,.516);
  for(const side of [-1,1]){
    const v=side*zSeat;
    for(const k of [-1,1])for(const j of [-1,1]){
      a.beam(locate(b,k*.199,y+.018,v+j*.193),locate(b,k*.174,y+.422,v+j*.162),.034,.035,walnut);
    }
    form(a,b,0,y+.463,v,[[-.058,.211,.186],[-.023,.232,.201],[0,.218,.190]],linen,14,.52);
    a.block(b,0,y+.637,v+side*.173,.400,.346,.041,walnut);
    a.block(b,0,y+.645,v+side*.148,.355,.294,.031,linen);
  }
  a.block(b,0,top+.011,-.042,.528,.023,.313,espresso);
  for(const s of [-1,1]){
    cup(a,b,s*.161,top+.024,-.056);
  }
  for(let j=-1;j<=1;j++)capsule(a,b,j*.059,top+.024,.070,(j+number+5)%tone.length,.90);
  // Retain the original café pendant geometry, height and warm output.
  if(number%3===0){
    const h=c.soffit-y, bottom=2.025+((number+c.s.variant)%3)*.117;
    const [x,,z]=locate(b,0,0,0);
    a.round(x,y+(bottom+h)*.5,z,.011,h-bottom,black,5);
    a.round(x,y+bottom+.077,z,.242,.18,brass,12,.082);
    a.round(x,y+bottom-.02,z,.151,.058,light(0xffdf9f,2.56),11);
  }
}

export function niospiraItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==niospiraUnit)return false;
  switch(i.kind){
    case 'kitchen':run(c,i);return true;
    case 'counter':counter(c,i);return true;
    case 'table':tasting(c,i);return true;
    default:return false;
  }
}
