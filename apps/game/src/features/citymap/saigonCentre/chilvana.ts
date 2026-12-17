import { Atelier, Finish, axis, light, locate, paint, steel } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const chilvanaUnit = 'B1-04';
const emerald = paint(0x07544c, Finish.enamel, .36);
const velvet = paint(0x164941, Finish.textile, .72);
const rust = paint(0x9d6136, Finish.ceramic, .41);
const champagne = paint(0xdfb68a, Finish.stone, .42);
const marble = paint(0xefe2cd, Finish.honedTile, .64);
const brass = steel(0xc89d61, .41);
const opal = light(0xffdeb6, 1.28);
const palette = [0xb47831, 0x862553, 0xae5943, 0x512848, 0xf0cbb0, 0x275c51, 0x78414d];
const seams = [0xe7c08c, 0xc67b8c, 0xe1a26c, 0xa176a0, 0xdca06a, 0x92c7a0, 0xbe716c];
const origin = axis(0, 0);

export function chilvanaScheme(st: Scheme): Scheme {
  return {
    ...st, fascia: emerald, lining: paint(0xd8ad85, Finish.stone, .54), end: velvet, trim: brass,
    backing: paint(0x2d6154, Finish.textile, .78), floor: marble, cabinetry: velvet, top: champagne,
    ceiling: paint(0xe1bf9f, Finish.stone, .71), lamp: opal, fabric: velvet, swatch: palette,
    logo: 0xffe6bf, style: 1,
  };
}

// Contemporary occasion silhouettes, not wool workwear: bias-shaped body,
// uneven/dropped drape, and curved tonal piping on semi-lustrous mesh fabric.
export function chilvanaDress(a: Atelier, look: number, tone: number, hanger=true) {
  const cloth = paint(palette[tone], Finish.textile, .39, .06);
  const piping = paint(seams[tone], Finish.fabric, .48, .09);
  const flare = look===0;
  const mantle = look===1;
  form(a, origin, 0, 0, 0,
    flare ? [[0,.272,.10,.018,-.024],[.126,.282,.103,.015,-.018],[.309,.202,.091,.003,-.014],
      [.548,.144,.075],[.681,.125,.080],[.866,.168,.085],[.988,.157,.076],[1.068,.083,.043]]
      : mantle ? [[.058,.217,.084,-.041,-.014],[.16,.224,.091,-.035,-.018],[.455,.175,.087,-.023,-.018],
        [.599,.123,.076],[.715,.139,.076],[.893,.182,.09],[.988,.180,.081],[1.07,.09,.046]]
      : [[.006,.208,.101,.019,.012],[.179,.208,.101,.025,.013],[.38,.195,.091,.018,.006],[.565,.133,.078,.009,.005],
        [.689,.115,.071],[.885,.181,.087],[.946,.195,.072],[1.049,.081,.049,.009]],
    cloth,18,.62);
  if (mantle) {
    for (const k of [-1,1]) {
      const cuffY = k>0?.722:.683;
      form(a, origin, k*.142, 0, -.002,
        [[cuffY,.060,.044,k*.071],[.798,.096,.054,k*.037],[.937,.109,.071,k*.022],[.992,.070,.063]],cloth,12,.52);
      a.beam([k*.184,cuffY+.016,-.027],[k*.247,cuffY+.024,-.024],.012,.009,piping);
    }
  } else if (!flare){
    // Structured off-shoulder folded panel, attached to the bodice.
    a.quad([-.202,.931,-.035],[-.166,.843,-.091],[.096,.870,-.091],[.166,.989,-.043],piping);
    a.tube([-.202,.931,-.035],[.166,.989,-.043],.012,cloth,8);
  }
  const diagonal = flare
    ? [[-.155,.871,-.063],[-.109,.742,-.080],[-.024,.644,-.081],[.051,.54,-.085],[.081,.44,-.089]] as const
    : [[-.162,.431,-.078],[-.117,.487,-.087],[-.036,.523,-.082],[.043,.561,-.080],[.106,.603,-.070]] as const;
  for(let j=1;j<diagonal.length;j++){
    const p=diagonal[j-1],q=diagonal[j];
    a.tube([...p],[...q],.008,piping,7);
  }
  // Four short glint stitches are part of the cloth, not free-floating jewelry.
  for(let j=0;j<=3;j++){
    a.oval(.027+j*.024,flare?.674-.021*j:.543+.019*j,-.086,.007,.009,.004,piping,7,4);
  }
  if(hanger){
    for(const k of [-1,1])a.tube([k*.153,1.013,.014],[0,1.123,.012],.008,brass,7);
    a.tube([0,1.123,.012],[0,1.167,.025],.008,brass,7);
    a.tube([0,1.167,.025],[0,1.181,.048],.008,brass,7);
  }
}

function chilvanaClutch(a: Atelier,tone: number) {
  const shell=paint(palette[tone],Finish.fabric,.50,.12);
  form(a,origin,0,0,0,[[0,.102,.035],[.011,.151,.048],[.106,.153,.050],[.134,.132,.046]],shell,14,.56);
  a.block(origin,0,.094,-.047,.251,.038,.018,paint(seams[tone],Finish.fabric,.49));
  a.block(origin,0,.066,-.060,.032,.020,.013,brass);
}

function chilvanaWall(c: Joinery,i: Item) {
  const {a,y,st,mill}=c, {b,depth:d,number:n}=i,w=b.width;
  a.block(b,0,y+1.34,d/2-.053,w,2.65,.092,st.backing);
  a.block(b,0,y+.136,0,w-.038,.266,d-.037,st.cabinetry);
  a.block(b,0,y+2.632,0,w-.022,.245,d-.028,st.fascia);
  a.block(b,0,y+2.505,-d*.354,w-.069,.020,.035,st.lamp);
  const division=(w-.07)*.5;
  for(const k of [-1,0,1]){
    a.block(b,k*division,y+1.34,.012,.056,2.29,d-.079,st.fascia);
    a.block(b,k*division,y+1.34,-d*.441,.021,2.29,.022,st.trim);
  }
  for(let j=0;j<2;j++){
    const x=(j-.5)*division;
    if((n===1 && j===0) || (n===5 && j===1)){
      const v=.083;
      // Original marque and raised enamel petals replace the generic backdrop.
      a.block(b,x,y+1.764,v,division-.14,1.32,.038,emerald);
      for(let k=0;k<5;k++){
        const u=x+(k-2)*division*.13;
        a.oval(...locate(b,u,y+1.55+Math.abs(k-2)*.047,v-.023),
          .065,.142,.013,k%2?rust:champagne,10,5,(k-2)*.09);
      }
      mill.print.suppliedSign(chilvanaUnit,a,b,x,y+2.024,v-.021,Math.min(.248,(division-.178)/3));
      mill.print.sign(a,b,x,y+1.813,v-.022,division-.218,.098,'AFTER DUSK',0xffd7ac,1,.41);
      a.block(b,x,y+.742,0,division-.12,.032,d-.12,st.top);
      for(const k of [-1,1])c.put('CHILVANA minaudière '+(n%7),kit=>chilvanaClutch(kit,n%7),
        b,x+k*division*.18,y+.758,-.044,.91,.9,.9,k*.12);
    }else{
      const h=y+2.369;
      a.tube(locate(b,x-division*.426,h,.036),locate(b,x+division*.426,h,.036),.019,brass,10);
      const num=division < 1.5 ? 2 : 3;
      for(let k=0;k<num;k++){
        const look=(n*2+j+k)%3,tone=(n+j*2+k*2)%palette.length;
        const u=x+(k-(num-1)/2)*division*(num===2?.414:.272);
        c.put('CHILVANA silk '+look+' '+tone,kit=>chilvanaDress(kit,look,tone),
          b,u,h-1.175,.019,.76,.995,.90,(k-(num-1)/2)*.12);
      }
      a.block(b,x,y+.719,0,division-.13,.034,d-.098,st.top);
      c.put('CHILVANA minaudière '+((n+j)%7),kit=>chilvanaClutch(kit,(n+j)%7),
        b,x+.07,y+.736,-.069,.88,.9,.91,.12);
    }
  }
}

function chilvanaRail(c: Joinery,i: Item) {
  const {a,y,st}=c, {b,depth:d}=i,w=b.width;
  const h=y+1.602;
  a.block(b,0,y+.066,0,w-.077,.122,d-.078,st.top);
  const u=w*.441;
  for(const k of [-1,1]){
    a.block(b,k*u,y+.84,0,.042,1.486,.041,st.trim);
    a.block(b,k*u,y+.160,0,.065,.028,d-.119,st.trim);
  }
  a.tube(locate(b,-u,h,0),locate(b,u,h,0),.019,brass,10);
  for(let j=0;j<4;j++){
    const look=(j+2)%3,tone=(j*2+1)%palette.length;
    c.put('CHILVANA silk '+look+' '+tone,kit=>chilvanaDress(kit,look,tone),
      b,((j+.5)/4-.5)*u*2,h-1.175,-.02,.81,.995,.96,(j-1.5)*.115);
  }
}

function chilvanaPlinth(c: Joinery,i: Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const top=y+.246;
  a.block(b,0,y+.107,0,w-.071,.207,d-.061,st.fascia);
  a.block(b,0,top-.023,0,w-.016,.046,d-.019,st.top);
  a.block(b,0,y+.175,-d*.446,w-.095,.018,.014,st.trim);
  mill.print.suppliedSign(chilvanaUnit,a,b,0,y+.101,-d*.5+.023,.139);
  const look=n%3,tone=n%2?0:1;
  const u=-w*.12;
  // A weighted dress-form base and a visible neck cap. All merch remains on
  // the existing podium, behind the glazing and outside the travel lanes.
  const p=locate(b,u,top,0);
  a.round(p[0],top+.022,p[2],.167,.044,brass,20,.145);
  a.tube([p[0],top+.041,p[2]],[p[0],top+1.158,p[2]],.021,brass,9);
  a.round(p[0],top+1.445,p[2]-.019,.057,.115,champagne,12,.046);
  c.put('CHILVANA dress form '+look+' '+tone,kit=>chilvanaDress(kit,look,tone,false),
    b,u,top+.347,0,1.16,1.0,1.0,n%2?.12:-.16);
  const u2=w*.295;
  a.block(b,u2,top+.181,.038,.398,.358,.385,st.cabinetry);
  a.block(b,u2,top+.372,.038,.411,.025,.416,st.top);
  c.put('CHILVANA minaudière '+((n+4)%7),kit=>chilvanaClutch(kit,(n+4)%7),
    b,u2,top+.3845,.029,1.0,1.0,1.0,.19);
}

export function chilvanaTill(c: Joinery,i: Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,v=-d/2+.013;
  a.block(b,0,y+.513,v+.012,.939,.307,.026,st.fascia);
  mill.print.suppliedSign(chilvanaUnit,a,b,0,y+.519,v-.003,.258);
  a.block(b,0,y+.389,v-.004,.895,.012,.012,st.trim);
  // Ticket wallet stays to the left of the original checkout terminal.
  a.block(b,-.512,y+1.026,-.093,.352,.032,.165,rust);
  a.block(b,-.512,y+1.048,-.093,.245,.018,.130,marble);
  a.block(b,-.512,y+1.060,-.091,.173,.006,.020,emerald);
}

export function chilvanaItem(c: Joinery,i: Item) {
  if(c.s.id!==chilvanaUnit)return false;
  if(i.kind==='wall')chilvanaWall(c,i);
  else if(i.kind==='rail')chilvanaRail(c,i);
  else if(i.kind==='plinth')chilvanaPlinth(c,i);
  else return false;
  return true;
}
