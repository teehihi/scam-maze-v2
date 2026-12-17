import { Atelier, axis, black, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const koluverraUnit='L3-06';
const forest=paint(0x20352e,Finish.enamel,.68);
const charcoal=paint(0x343a39,Finish.enamel,.68);
const clay=paint(0xbb6445,Finish.enamel,.62);
const wool=(c:number)=>paint(c,Finish.textile,.83);
const maple=veneer(0xb18b67);
const frame=steel(0x484c4a,.49);
const wrap=paint(0xc6bda5,Finish.stone,.67);
const cooler=light(0xffefd5,1.39);
const seam=paint(0x666660,Finish.textile,.82);
const origin=axis(0,0);
const fabric=[0x817e63,0x9e553c,0x3f5c50,0x4a5557,0xb6a78d,0x4c5d6c].map(wool);
const cutline=[0xb1a28a,0xc97a57,0x657a69,0x6e7776,0xd1bda1,0x72899a].map(wool);

export function koluverraScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:forest,logo:0xffead0,style:3,trim:frame,lining:wrap,end:charcoal,
    floor:paint(0xb7ae99,Finish.granite,.66),cabinetry:charcoal,top:maple,
    backing:paint(0x49504b,Finish.slats,.63),lamp:cooler,ceiling:paint(0xd3cbb9,Finish.stone,.73),fabric:wool(0x52665a),
  };
}

/** Shell clothes look like technical garments without relying on lettering.
 * Hanger, waterproof zip line, separate cuffs and sculpted hood are not
 * merely coloured copies of the running shoe racks. */
export function koluverraShell(a:Atelier,n:number) {
  const f=fabric[n%fabric.length],c=cutline[n%cutline.length];
  form(a,origin,0,0,0,[[0,.167,.068],[.039,.19,.078],[.271,.193,.088],
    [.478,.217,.092],[.561,.207,.084],[.596,.125,.064],[.614,.092,.052]],f,14,.48);
  for(const k of [-1,1]){
    form(a,origin,k*.19,0,0,[[.014,.061,.069,k*.084,.011],[.072,.065,.077,k*.082,.014],
      [.271,.079,.083,k*.06,-.01],[.455,.090,.086,k*.024,0],[.551,.082,.077,0,.007]],f,12,.5);
    a.block(origin,k*.274,.045,-.052,.108,.039,.031,c);
    a.beam([k*.072,.171,-.081],[k*.143,.123,-.082],.017,.012,c);
    a.beam([k*.12,.498,-.084],[k*.238,.46,-.078],.012,.013,seam);
  }
  a.block(origin,0,.307,-.085,.016,.56,.015,seam);
  a.block(origin,.004,.504,-.103,.023,.043,.014,frame);
  a.block(origin,-.115,.368,-.090,.083,.018,.009,c);
  if(n%3!==0) {
    form(a,origin,0,.585,.028,[[0,.092,.066],[.043,.122,.085],
      [.114,.121,.077,0,.023],[.151,.083,.058,0,.034]],c,14,.55);
    a.face(origin,0,.655,-.047,.132,.102,darkMouth);
  }else{
    a.block(origin,0,.625,.011,.182,.071,.09,c);
    for(let j=0;j<4;j++) a.block(origin,0,.123+j*.068,-.083,.30,.009,.008,c);
  }
  for(const k of [-1,1])a.tube([k*.177,.545,.003],[0,.713,0],.01,frame,7);
  a.tube([0,.697,0],[0,.759,-.007],.009,frame,7);
  a.tube([0,.759,-.007],[0,.767,.027],.008,frame,7);
}
const darkMouth=paint(0x272c2c,Finish.fabric,.82);

export function koluverraTrailBoot(a:Atelier,n:number) {
  const body=fabric[(n+2)%fabric.length],panel=cutline[(n+3)%cutline.length];
  const sole=[
    [-.083,-.179], [.043,-.181], [.083,-.151], [.083,.065], [.065,.126],
    [.046,.151], [-.044,.151], [-.067,.125], [-.075,.049],
  ] as [number,number][];
  a.plane(sole,.013,black);
  a.plane(sole,.044,wrap);
  for(let j=0;j<sole.length;j++){
    const [x,z]=sole[j],[u,v]=sole[(j+1)%sole.length];
    a.quad([x,.009,z],[u,.009,v],[u,.045,v],[x,.045,z],j%3?wrap:charcoal);
  }
  for(let j=0;j<5;j++)for(const k of [-1,1])
    a.box(k*.046,.013,-.133+j*.06,.049,.025,.044,black);
  form(a,origin,0,.04,0,[[0,.075,.146],[.039,.070,.140],
    [.064,.065,.113,0,.037],[.107,.054,.083,0,.058],[.156,.048,.066,0,.076]],body,14,.57);
  for(const k of [-1,1]){
    a.beam([k*.059,.092,-.038],[k*.059,.118,.056],.020,.008,panel);
    a.beam([k*.075,.059,-.114],[k*.043,.088,-.071],.011,.011,charcoal);
  }
  a.round(0,.191,.079,.043,.016,charcoal,12);
  for(let j=0;j<4;j++) {
    const v=-.059+.026*j,h=.081+.020*j;
    a.beam([-.029,h,v],[.028,h+.008,v+.011],.009,.007,panel);
  }
}

export function koluverraPack(a:Atelier,n:number) {
  const t=fabric[n%fabric.length],c=cutline[n%cutline.length];
  form(a,origin,0,0,0,[[0,.113,.091],[.028,.144,.123],[.229,.144,.123],
    [.324,.123,.104],[.348,.100,.083]],t,12,.39);
  form(a,origin,0,.052,-.087,[[0,.103,.045],[.026,.113,.058],[.159,.113,.065],[.179,.095,.047]],
    c,12,.5);
  a.box(0,.203,-.144,.187,.012,.008,frame);
  a.box(.059,.204,-.152,.028,.019,.009,clay);
  for(const k of [-1,1]){
    a.beam([k*.117,.07,.041],[k*.109,.308,.068],.034,.026,charcoal);
    a.box(k*.136,.113,-.058,.033,.013,.082,frame);
  }
  a.tube([-.051,.328,.02],[-.041,.376,.028],.009,charcoal,8);
  a.tube([-.041,.376,.028],[.042,.376,.028],.009,charcoal,8);
  a.tube([.042,.376,.028],[.055,.336,.023],.009,charcoal,8);
}
function foldedTrail(a:Atelier,n:number) {
  for(let j=0;j<3;j++){
    const t=fabric[(n+j)%fabric.length],dy=j*.051;
    form(a,origin,.014*(j%2),dy,0,[[0,.139,.123],[.012,.149,.135],[.046,.148,.136],[.053,.126,.117]],t,12,.4);
    a.box(.022,dy+.027,-.136,.209,.008,.005,seam);
  }
  a.box(.062,.144,-.141,.055,.034,.007,wrap);
}

function shelf(a:Atelier,b:Bay,x:number,h:number,span:number,d:number,st:Scheme) {
  a.block(b,x,h-.020,-.006,span-.041,.04,d-.087,st.top);
  a.block(b,x,h-.028,-d/2+.061,span-.067,.017,.029,frame);
  a.block(b,x,h-.050,-d/2+.078,span-.085,.011,.022,st.lamp);
}

export function koluverraWall(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const cells=2, step=(w-.055)/cells;
  a.block(b,0,y+1.392,d/2-.059,w,2.784,.092,n<3?maple:st.backing);
  a.block(b,0,y+.198,0,w,.39,d,st.cabinetry);
  a.block(b,0,y+2.677,0,w,.263,d,st.fascia);
  a.block(b,0,y+2.532,-d/2+.065,w-.067,.019,.041,st.lamp);
  const title=['ÁO KHOÁC NGOÀI TRỜI','GIÀY ĐỊA HÌNH','TRANG BỊ ĐƯỜNG DÀI','VƯỢT MƯA','BA LÔ & PHỤ KIỆN'][n%5];
  if(n===1) mill.print.suppliedSign(koluverraUnit,a,b,0,y+2.679,-d/2-.004,.237);
  else mill.print.sign(a,b,0,y+2.677,-d/2-.004,w*.73,.181,title,0xf2dfc2,3,.46);
  for(let j=0;j<=cells;j++)a.block(b,(j-cells*.5)*step,y+1.46,0,.039,2.179,d-.038,frame);
  for(let j=0;j<cells;j++){
    const u=(j-.5)*step, v=-.020, type=n===0?0:n===1?1:n===4?2:(n+j)%3;
    if(type===0){
      const h=y+2.355;
      a.tube(locate(b,u-step*.47,h,.026),locate(b,u+step*.47,h,.026),.019,frame,8);
      for(let m=0;m<3;m++){
        const color=(n+j+m*2)%fabric.length;
        c.put('KOLUVERRA technical shell '+color,(kit)=>koluverraShell(kit,color),
          b,u+(m-1)*step*.318,h-.758,v,Math.min(.89,step*.451),1,.93,(m-1)*.063);
      }
      shelf(a,b,u,y+1.399,step,d,st);
      shelf(a,b,u,y+.796,step,d,st);
      for(const k of [-1,1]){
        const tone=(n+j+k+2)%6;
        c.put('KOLUVERRA folded '+tone,(kit)=>foldedTrail(kit,tone),b,u+k*step*.234,y+.796,-.037);
        if (k === ((j+n)%2?1:-1)) c.put('KOLUVERRA folded '+tone,(kit)=>foldedTrail(kit,tone),b,u+k*step*.219,y+1.399,-.018);
      }
    }else if(type===1){
      for(let tier=0;tier<4;tier++){
        const h=y+.699+tier*.482;
        shelf(a,b,u,h,step,d,st);
        for(let k=0;k<3;k++){
          const tone=(n+j+tier+k)%6, x=u+(k-1)*step*.319;
          c.put('KOLUVERRA boot '+tone,(kit)=>koluverraTrailBoot(kit,tone),b,x,h,-.057,1,1,1,(k-1)*.217);
          a.block(b,x+.104,h+.020,-d*.375,.107,.036,.009,wrap);
        }
      }
    }else{
      for(let row=0;row<3;row++){
        const h=y+.647+row*.652;
        shelf(a,b,u,h,step,d,st);
        for(let k=0;k<3;k++){
          const tone=(n+j+row+k*2)%6,x=u+(k-1)*step*.292;
          c.put('KOLUVERRA backpack '+tone,(kit)=>koluverraPack(kit,tone),b,x,h,-.031);
          a.block(b,x+.081,h+.023,-d*.371,.131,.038,.009,wrap);
        }
      }
      a.block(b,u,y+2.346,-d*.185,step-.159,.014,.032,clay);
    }
  }
}

export function koluverraDisplay(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  // The original short sales display is not a functional checkout.
  a.block(b,0,y+.082,0,w-.086,.117,d-.033,frame);
  a.block(b,0,y+.465,0,w-.062,.824,d-.075,st.cabinetry);
  a.block(b,0,y+.899,0,w,.062,d,st.top);
  for(const sign of [-1,1]){
    const face=rotated(b,0,0,w,sign<0?Math.PI:0);
    a.block(face,0,y+.481,-d/2+.028,w*.796,.468,.018,st.fascia);
    mill.print.suppliedSign(koluverraUnit,a,face,0,y+.490,-d/2+.016,.292);
  }
  c.put('KOLUVERRA folded 4',(kit)=>foldedTrail(kit,4),b,-.445,y+.93,-.065);
  c.put('KOLUVERRA pack 2',(kit)=>koluverraPack(kit,2),b,-.03,y+.93,.046);
  c.put('KOLUVERRA boot 3',(kit)=>koluverraTrailBoot(kit,3),b,.373,y+.93,-.084,1,1,1,.36);
}
