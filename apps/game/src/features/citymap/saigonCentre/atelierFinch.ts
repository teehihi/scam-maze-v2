import { Atelier, black, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const finchUnit='L2-15';
const walnut=veneer(0x51392f), cocoa=veneer(0x34241f), trim=steel(0xaa8560,.51);
const cream=paint(0xe7d9c2,Finish.stone,.61);
const saddle=paint(0x26282d,Finish.fabric,.63);
const piping=paint(0x3c3835,Finish.enamel,.67);
const polished=steel(0x66646a,.39);
const opal=light(0xf5ead6,1.39);
const mirror=paint(0xd5dad2,Finish.mirror,.073,.86);
const ceramic=paint(0xf2ece1,Finish.ceramic,.29);
const towelSkin=(n:number)=>paint(n%2?0xd7c1a1:0xece5d9,Finish.textile,.87);
const comb=paint(0x614d49,Finish.enamel,.63);

export function finchScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:paint(0x261a16,Finish.enamel,.60),logo:0xf3e6d1,style:0,trim,
    lining:cream,end:walnut,floor:veneer(0xbb9d7e),cabinetry:walnut,top:cream,backing:cocoa,
    lamp:opal,ceiling:paint(0xe7ded0,Finish.stone,.72),fabric:saddle,
  };
}

const wash=(i:Item)=>i.number===12||i.number===16;

function leg(a:Atelier,b:Bay,u:number,y:number,v:number,h:number) {
  a.round(...locate(b,u,y+.018,v),.211,.036,black,16);
  a.round(...locate(b,u,y+.041,v),.195,.021,polished,16,.166);
  a.round(...locate(b,u,y+h/2,v),.045,h-.013,polished,10,.039);
}

function stylingChair(a:Atelier,b:Bay,y:number,v:number,fine:boolean) {
  leg(a,b,0,y,v,.437);
  form(a,b,0,y,v,[[.375,.212,.177],[.422,.246,.219],[.506,.242,.212],[.526,.204,.174]],saddle,14,.38);
  form(a,b,0,y,v-.155,[[.435,.202,.052],[.557,.242,.062],
    [.829,.231,.071,0,-.052],[.907,.178,.052,0,-.073]],saddle,14,.51);
  for(const k of [-1,1]){
    a.beam(locate(b,k*.188,y+.472,v+.117),locate(b,k*.250,y+.686,v+.11),.034,.04,polished);
    a.beam(locate(b,k*.232,y+.658,v-.145),locate(b,k*.258,y+.673,v+.151),.075,.068,saddle);
    if(fine) a.beam(locate(b,k*.235,y+.701,v-.115),locate(b,k*.255,y+.710,v+.13),.038,.010,piping);
  }
  if(fine){
    for(const k of [-1,1])
      a.tube(locate(b,k*.133,y+.404,v+.167),locate(b,k*.126,y+.234,v+.358),.014,polished,7);
    a.block(b,0,y+.232,v+.352,.322,.027,.107,polished);
    for(let k=-2;k<=2;k++)a.block(b,k*.051,y+.252,v+.352,.012,.009,.093,black);
  }
}

function mirrorStation(a:Atelier,b:Bay,u:number,y:number,v:number,w:number,full:boolean) {
  const h=full?2.526:2.21;
  a.block(b,u,y+h*.5,v,w,h,.106,cocoa);
  const top=h-.065;
  a.block(b,u,y+(top+.361)/2,v-.065,w-.113,top-.361,.025,mirror);
  for(const k of [-1,1]) {
    a.block(b,u+k*(w/2-.042),y+(top+.358)/2,v-.071,.047,top-.358,.040,walnut);
    a.block(b,u+k*(w/2-.047),y+(top+.471)/2,v-.094,.017,top-.471,.012,opal);
  }
  a.block(b,u,y+h-.066,v-.085,w-.12,.029,.039,opal);
}

function dryer(a:Atelier,b:Bay,u:number,y:number,v:number) {
  const model=rotated(b,u,v,.34,-.34);
  a.tube(locate(model,-.112,y+.073,0),locate(model,.054,y+.073,0),.047,saddle,12,.052);
  a.tube(locate(model,.048,y+.073,0),locate(model,.116,y+.073,0),.033,cocoa,9,.039);
  a.tube(locate(model,-.049,y+.058,.019),locate(model,-.08,y+.016,.093),.021,saddle,8,.023);
  a.tube(locate(model,-.11,y+.073,0),locate(model,-.117,y+.073,0),.038,polished,10,.037);
  for(let k=-2;k<=2;k++)a.block(model,-.120,y+.076+k*.011,0,.006,.004,.059,black);
}
function tools(a:Atelier,b:Bay,u:number,y:number,v:number,edition:number) {
  a.block(b,u,y+.007,v,.324,.014,.196,piping);
  if(edition%2===0) dryer(a,b,u,y+.014,v-.019);
  else {
    a.tube(locate(b,u-.121,y+.032,v+.038),locate(b,u+.129,y+.032,v+.048),.011,polished,7);
    a.tube(locate(b,u-.115,y+.036,v+.001),locate(b,u+.124,y+.035,v-.014),.012,cocoa,7);
  }
  a.block(b,u,y+.019,v-.057,.264,.008,.03,comb);
  for(let j=0;j<13;j++) a.block(b,u-.115+j*.018,y+.019,v-.082,.009,.008,.023,comb);
}
function towels(a:Atelier,b:Bay,u:number,y:number,v:number,n:number) {
  for(let k=0;k<n;k++)form(a,b,u+.013*(k%2),y+k*.058,v,
    [[0,.131,.082],[.011,.146,.095],[.044,.145,.094],[.058,.132,.084]],towelSkin(k),10,.34);
}
function station(a:Atelier,i:Item,y:number,st:Scheme,fine:boolean) {
  const {b,depth:d}=i,w=b.width;
  mirrorStation(a,b,0,y,d*.337,1.244,true);
  a.block(b,0,y+.418,d*.343,1.49,.748,.241,walnut);
  a.block(b,0,y+.803,d*.331,1.75,.087,.38,st.top);
  a.block(b,0,y+.747,d*.155,1.68,.018,.029,st.lamp);
  for(const k of [-1,1])a.block(b,k*.566,y+.669,d*.223,.132,.019,.021,trim);
  stylingChair(a,b,y,-d*.187,fine);
  if(!fine)return;
  // A separate rolling service trolley lives beside the salon chair entirely
  // within the same non-walkable fixture footprint; no new path blockers.
  const side=i.number%2===0?1:-1,u=side*(w*.392);
  for(const h of [.129,.346,.69])a.block(b,u,y+h,-.087,.347,.034,.378,cocoa);
  for(const k of [-1,1])for(const j of [-1,1]){
    a.block(b,u+k*.142,y+.382,-.087+j*.162,.019,.632,.021,polished);
    a.round(...locate(b,u+k*.139,y+.043,-.087+j*.15),.026,.052,black,10);
  }
  towels(a,b,u,y+.365,-.092,2);
  tools(a,b,u,y+.708,-.076,i.number);
}
function washChair(a:Atelier,i:Item,y:number,st:Scheme,fine:boolean) {
  // Reorient the shampoo kit inside the footprint, not the fixture itself;
  // a long recliner now fits without borrowing any corridor depth.
  const {b,depth:d}=i, p=rotated(b,0,0,d,i.number===12?Math.PI/2:-Math.PI/2);
  a.block(p,0,y+.092,-.281,.486,.172,.913,cocoa);
  form(a,p,0,y,-.272,[[.17,.228,.401],[.29,.252,.456],[.47,.255,.453],[.507,.231,.427]],saddle,14,.38);
  form(a,p,0,y,.096,[[.45,.235,.101],[.57,.232,.117,0,.051],
    [.721,.183,.105,0,.161],[.766,.146,.063,0,.24]],saddle,14,.5);
  for(const k of [-1,1])a.beam(locate(p,k*.22,y+.523,-.397),locate(p,k*.237,y+.607,.065),.071,.065,saddle);
  a.block(p,0,y+.386,.648,.454,.752,.466,st.cabinetry);
  // Sloped bowl surface returns to a recessed drain. Neck rest is on the
  // chair side, with faucet/plumbing entirely inside the original cabinet.
  form(a,p,0,y,.647,[[.713,.185,.167],[.797,.257,.224],[.852,.286,.248],[.869,.260,.222],
    [.804,.183,.161],[.765,.084,.073],[.762,.011,.011]],ceramic,18,1,false);
  a.block(p,0,y+.824,.407,.186,.043,.073,saddle);
  if(fine){
    a.round(...locate(p,0,y+.768,.653),.028,.013,polished,12);
    a.tube(locate(p,.103,y+.862,.808),locate(p,.102,y+.999,.811),.021,polished,8);
    a.tube(locate(p,.102,y+.999,.811),locate(p,.102,y+.978,.705),.023,polished,8);
    towels(a,p,0,y+.52,-.495,1);
  }
}

export function finchSales(c:Joinery,i:Item) {
  if(wash(i)) washChair(c.a,i,c.y,c.st,true);
  else station(c.a,i,c.y,c.st,true);
}

export function finchWall(c:Joinery,i:Item) {
  const {a,y,st,mill}=c, {b,depth:d,number:n}=i, w=b.width;
  const v=d*.35;
  a.block(b,0,y+1.394,v,w-.034,2.788,d*.246,walnut);
  a.block(b,0,y+.324,.018,w-.023,.605,d-.056,cocoa);
  a.block(b,0,y+.716,-.004,w-.035,.076,d-.025,st.top);
  for(const k of [-1,1]) {
    a.block(b,k*(w*.5-.153),y+1.463,v-.106,.228,2.68,.087,walnut);
    a.block(b,k*w*.215,y+.459,-.045,.301,.024,.055,polished);
  }
  if(n===1) {
    // Identity wall directly behind the aisle, two tall mirrors on each side.
    for(const k of [-1,1])mirrorStation(a,b,k*w*.335,y,v-.058,.861,false);
    const wSign=Math.min(1.725,w*.408),markY=y+2.015;
    a.block(b,0,markY,v-.098,wSign,.60,.037,st.fascia);
    mill.print.suppliedSign(finchUnit,a,b,0,markY,v-.121,.52);
    mill.print.sign(a,b,0,y+1.671,v-.104,wSign*.85,.126,'CẮT · TẠO KIỂU · GỘI',0xf8e8d5,3,.31);
  }else if(n===2||n===6){
    // Stock is towel storage for washing and styling, not skincare shelves.
    for(const k of [-1,1]){
      const x=k*w*.253;
      a.block(b,x,y+1.637,v-.035,w*.436,1.585,.055,st.backing);
      for(const [j,h] of [1.078,1.54,2.02].entries()){
        a.block(b,x,y+h-.019,-.028,w*.403,.039,d*.68,st.top);
        a.block(b,x,y+h+.313,v-.146,w*.384,.017,.041,st.lamp);
        for(const m of [-1,1])towels(a,b,x+m*w*.085,y+h,.004,j===2?2:3);
      }
    }
  }else for(const k of [-1,1]){
    const x=k*w*.242;
    mirrorStation(a,b,x,y,v-.069,w*.394,false);
    tools(a,b,x+k*w*.111,y+.755,-.088,n);
  }
}
export function finchWindow(c:Joinery,i:Item) {
  const {a,y,st,mill}=c, {b,depth:d,number:n}=i, w=b.width;
  a.block(b,0,y+.105,0,w-.063,.187,d-.042,cocoa);
  a.block(b,0,y+.303,0,w,.216,d,st.cabinetry);
  const signV=-(d/2)-.003;
  mill.print.suppliedSign(finchUnit,a,b,0,y+.306,signV,.158);
  if(n===7){
    a.block(b,-.42,y+.51,.033,1.823,.197,d*.78,saddle);
    for(const k of [-1,1])a.block(b,-.42+k*.873,y+.641,.033,.115,.219,d*.62,piping);
    a.block(b,-.42,y+.704,d*.332,1.833,.34,.107,saddle);
    towels(a,b,w*.354,y+.412,.016,3);
  }else{
    for(const k of [-1,1]){
      a.block(b,k*w*.195,y+.508,.017,1.264,.196,d*.82,st.top);
      towels(a,b,k*w*.195-.25,y+.608,.024,3);
      tools(a,b,k*w*.195+.27,y+.608,.024,n+(k>0?1:0));
    }
  }
}
export function finchTill(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  const v=-(d-.025)/2;
  a.block(b,0,y+.495,v+.003,.807,.246,.024,st.fascia);
  mill.print.suppliedSign(finchUnit,a,b,0,y+.495,v-.012,.232);
  a.block(b,-w*.37,y+1.095,-.16,.493,.17,.025,st.fascia);
  mill.print.suppliedSign(finchUnit,a,b,-w*.37,y+1.095,-.176,.145);
}
export function finchProxy(a:Atelier,i:Item,y:number,st:Scheme) {
  if(i.kind==='sales'){
    if(wash(i)) washChair(a,i,y,st,false); else station(a,i,y,st,false);
    return true;
  }
  return false;
}
