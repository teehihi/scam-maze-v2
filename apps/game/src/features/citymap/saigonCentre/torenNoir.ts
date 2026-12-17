import { Atelier, Finish, axis, glass, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const torenNoirUnit='L1-36';
const ebony=veneer(0x503728);
const darkWood=veneer(0x382922);
const neck=steel(0xbc9c78,.40);
const gunmetal=steel(0x4a4846,.48);
const ash=paint(0x827c77,Finish.marble,.54);
const brownGrey=paint(0x5b524c,Finish.honedTile,.65);
const velvet=paint(0x5e443c,Finish.textile,.8);
const ivory=paint(0xe2cfac,Finish.carton,.67);
const onyx=paint(0x272526,Finish.enamel,.445,.09);
const smoke=glass(0xa0a4ab,.29);
const saffron=glass(0xcc8e60,.25);
const oxblood=glass(0x915b58,.31);
const glow=light(0xffe1b8,1.02);
const floorLight=light(0xffd8aa,.61);
const tones=[0x604833,0x544e54,0x704242];
const root=axis(0,0);

export function torenNoirScheme(st:Scheme): Scheme{
  return {
    ...st,fascia:darkWood,trim:neck,lining:ash,backing:onyx,end:ebony,
    floor:brownGrey,cabinetry:ebony,top:ash,lamp:glow,glazing:smoke,
    fabric:velvet,ceiling:brownGrey,swatch:tones,logo:0xffead1,style:1,
  };
}

/** Original stepped colonnade-shaped fragrance bottles; the offset neck,
 * layered rectangular shoulder and three inset facets are not a real mold. */
export function torenBottle(a:Atelier,style:number,hero=false){
  const s=hero?1.25:1;
  const g=[saffron,smoke,oxblood][style];
  const inner=paint(tones[style],Finish.enamel,.55,.04);
  const r=(style===1?.052:style===2?.063:.058)*s;
  const d=(style===2?.039:.045)*s;
  const h=(style===0?.174:style===1?.194:.161)*s;
  const n=style===1?.011*s:-.007*s;
  form(a,root,0,0,0,[[0,r*.81,d*.78],[.013*s,r*.975,d*.935],[.030*s,r,d],
    [h*.698,r*.946,d*.945],[h*.734,r*.812,d*.824],[h*.854,r*.806,d*.823],
    [h*.885,r*.641,d*.711,n*.35],[h,r*.570,d*.65,n]],g,16,.46);
  form(a,root,0,.016*s,0,[[0,r*.704,d*.718],[.018*s,r*.739,d*.741],
    [h*.515,r*.685,d*.704],[h*.556,r*.639,d*.686]],inner,14,.45);
  a.block(root,n,h+.012*s,0,r*.92,.021*s,d*.94,neck);
  form(a,root,n,h+.023*s,0,[[0,r*.585,d*.636],[.012*s,r*.59,d*.648],
    [.034*s,r*.589,d*.645],[.040*s,r*.48,d*.560]],style===2?ebony:onyx,16,.39);
  a.block(root,n,h+.051*s,-d*.615,r*.891,.008*s,.005,neck);
  a.block(root,0,h*.436,-d,r*.922,h*.441,.005,ivory);
  a.block(root,-.004*s,h*.497,-d-.003,r*.611,.005*s,.002,onyx);
  a.block(root,-.004*s,h*.392,-d-.003,r*.466,.003*s,.002,neck);
  for(const k of [-1,1]){
    const x=k*r*.68;
    a.block(root,x,h*.376,-d*.924,.005*s,h*.51,.005,style===1?gunmetal:neck);
    a.block(root,x,h*.622,-d*.848,.004*s,h*.074,.004,ivory);
  }
}

export function torenPanel(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  // The center display retains its original 0.18 m shallow fitted blocker.
  a.block(b,0,y+1.112,0,w-.025,2.224,d-.032,st.cabinetry);
  for(const k of [-1,1]){
    const v=k*(d*.5-.024),u=-k*w*.154;
    a.block(b,0,y+1.209,v,w-.100,1.876,.014,onyx);
    a.block(b,u,y+1.396,v+k*.009,w*.544,1.019,.011,st.backing);
    // Stepped wood-and-marble relief evokes the flacon outlines below.
    for(let j=0;j<4;j++){
      const x=k*w*(.111+j*.072),rise=.289+j*.143;
      a.block(b,x,y+.986+rise*.5,v+k*.010,w*.059,rise,.015,j%2?ebony:ash);
      a.block(b,x,y+.986+rise,v+k*.019,w*.047,.019,.006,neck);
    }
    for(const j of [-1,1]){
      a.block(b,j*(w*.5-.072),y+1.107,v+k*.011,.026,2.185,.018,st.trim);
      a.block(b,0,y+1.213+j*.878,v+k*.008,w-.136,.016,.013,neck);
    }
    mill.print.suppliedSign(torenNoirUnit,a,b,u,y+1.664,v+k*.017,.383,k>0);
    mill.print.sign(a,b,u,y+1.278,v+k*.017,1.434,.118,'PARFUMS DE NUIT',0xf5dfc0,1,.58,k>0);
    a.block(b,u,y+1.092,v+k*.017,.995,.009,.008,floorLight);
  }
}

export function torenCounter(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,top=y+.963;
  const x=w*.5,z=d*.5;
  form(a,b,0,y,0,[[0,x-.050,z-.053],[.108,x-.050,z-.053]],onyx,20,.21);
  form(a,b,0,y,0,[[.109,x-.034,z-.035],[.139,x-.034,z-.035]],gunmetal,20,.21);
  form(a,b,0,y,0,[[.139,x-.033,z-.029],[.855,x-.033,z-.029]],ebony,22,.17);
  form(a,b,0,y,0,[[.855,x-.022,z-.025],[.887,x-.022,z-.025]],neck,20,.20);
  form(a,b,0,y,0,[[.887,x-.019,z-.020],[.912,x,z],[.955,x,z],[.963,x-.007,z-.007]],st.top,22,.24);
  for(const k of [-1,1]){
    const f=rotated(b,0,0,w,k<0?Math.PI:0),v=-z+.020;
    a.block(f,0,y+.495,v+.004,1.255,.350,.023,st.fascia);
    mill.print.suppliedSign(torenNoirUnit,a,f,0,y+.504,v-.011,.317);
    a.block(f,0,y+.819,v+.018,w-.146,.016,.022,st.lamp);
    for(const j of [-1,1]){
      a.block(f,j*w*.365,y+.512,v+.011,.029,.281,.026,neck);
      a.block(f,j*w*.352,y+.486,v+.011,.012,.212,.020,onyx);
    }
  }
  // Two scent trays across the aisle, plus the existing display riser location.
  const step=(w-.169)/4;
  for(let j=0;j<4;j++){
    const u=(j-1.5)*step;
    a.block(b,u,top+.017,-.195,step-.094,.034,.433,st.fascia);
    a.block(b,u,top+.036,-.191,step-.117,.009,.394,velvet);
    a.block(b,u,top+.042,-.394,step-.131,.016,.019,neck);
    for(const k of [-1,1]){
      const style=(n+j*2+k+3)%3;
      c.put('TOREN NOIR flacon '+style,kit=>torenBottle(kit,style),b,u+k*step*.196,
        top+.0405,-.210+k*.030,.92,1.0,1.0,k*.156);
      // Resting blotters are flat paper ribbons, not sharpened or floating props.
      const f=u+k*step*.17;
      a.beam(locate(b,f,top+.044,-.327),locate(b,f+k*.029,top+.044,-.363),.008,.012,ivory);
    }
    const h=j%2?.166:.134,v=.211;
    a.block(b,u,top+h*.5,v,step-.107,h,.336,onyx);
    a.block(b,u,top+h+.008,v,step-.114,.016,.304,j%2?ash:ebony);
    for(const k of [-1,1]){
      const style=(n+j+k+3)%3,hero=j%2!==0 && k===1;
      c.put('TOREN NOIR '+(hero?'large ':'flacon ')+style,kit=>torenBottle(kit,style,hero),b,
        u+k*step*.22,top+h+.016,v,1,1,.93,k*.092);
      if(j===1)mill.print.suppliedSign(torenNoirUnit,a,b,u,top+h*.51,v+k*.171,.109,k>0);
    }
  }
}
