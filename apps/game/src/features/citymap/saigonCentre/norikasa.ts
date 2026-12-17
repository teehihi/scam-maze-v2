import { Atelier, Finish, axis, light, paint, steel } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const norikasaUnit='L3-19';
const ink = paint(0x1a334b,Finish.enamel,.44);
const indigo=paint(0x234760,Finish.enamel,.60);
const linen=paint(0xd5cbbb,Finish.textile,.71);
const slab=paint(0xe9dec9,Finish.honedTile,.63);
const chalk=paint(0xf6f5ea,Finish.ceramic,.23,.06);
const cobalt=paint(0x1e538d,Finish.underglaze,.27,.06);
const celadon=paint(0xb9d0bd,Finish.ceramic,.27,.05);
const gold=steel(0xc9a05d,.35);
const warm=light(0xfff1ce,1.06);
const ivoryPaper=paint(0xe6d9b9,Finish.carton,.73);
const bluePaper=paint(0x425a6f,Finish.carton,.68);
const root=axis(0,0);

export function norikasaScheme(st:Scheme): Scheme{
  return {
    ...st,fascia:ink,cabinetry:indigo,top:slab,backing:linen,lining:slab,trim:gold,
    floor:paint(0xb6afa0,Finish.honedTile,.64),lamp:warm,logo:0xfff3d6,style:1,
    swatch:[0xf4f3e6,0x204e80,0xb3ccbb,0xd5a978,0x334b59],
  };
}

// Original pottery profiles; nested inner walls give the lip and foot
// appreciable thickness without filled or floating display bowls.
function bowl(a:Atelier,x:number,y:number,z:number,s:number,tone:number){
  const glaze=tone===2?celadon:chalk;
  form(a,root,x,y,z,[[0,.038*s,.038*s],[.011*s,.043*s,.043*s],[.035*s,.066*s,.066*s],
    [.069*s,.087*s,.087*s],[.092*s,.100*s,.100*s],[.094*s,.098*s,.098*s],
    [.089*s,.094*s,.094*s],[.063*s,.081*s,.081*s],[.032*s,.057*s,.057*s],[.027*s,0,0]],
    glaze,18,1,false);
  a.round(x,y+.011*s,z,.043*s,.008*s,tone===1?cobalt:glaze,18,.043*s);
  a.tube([x,y+.091*s,z],[x,y+.094*s,z],.100*s,tone===2?gold:cobalt,18,.099*s,false);
  if(tone===1)for(let j=0;j<10;j++) {
    const t=j*Math.PI*.2;
    a.oval(x+Math.cos(t)*.087*s,y+.070*s,z+Math.sin(t)*.087*s,
      .010*s,.007*s,.006*s,j%2?cobalt:gold,7,4,t);
  }
}

function saucer(a:Atelier,x:number,y:number,z:number,s:number,tone:number){
  const glaze=tone===2?celadon:chalk;
  form(a,root,x,y,z,[[0,.064*s,.064*s],[.006*s,.116*s,.116*s],[.017*s,.137*s,.137*s],
    [.024*s,.142*s,.142*s],[.027*s,.139*s,.139*s],[.023*s,.129*s,.129*s],
    [.013*s,.102*s,.102*s],[.01*s,0,0]],glaze,20,1,false);
  a.tube([x,y+.024*s,z],[x,y+.026*s,z],.141*s,tone===1?cobalt:gold,20,.140*s,false);
}

function cup(a:Atelier,x:number,y:number,z:number,tone:number){
  const glaze=tone===2?celadon:chalk;
  form(a,root,x,y,z,[[0,.030,.030],[.005,.042,.042],[.050,.055,.055],[.085,.057,.057],[.089,.056,.056],
    [.084,.053,.053],[.050,.051,.051],[.014,.034,.034],[.010,0,0]],glaze,16,1,false);
  a.tube([x,y+.086,z],[x,y+.089,z],.057,tone===2?gold:cobalt,16,.056,false);
  for(let j=0;j<10;j++){
    const p=j*Math.PI*.2,q=(j+1)*Math.PI*.2;
    a.tube([x+.061+.025*Math.cos(p),y+.046+.028*Math.sin(p),z],
      [x+.061+.025*Math.cos(q),y+.046+.028*Math.sin(q),z],.007,glaze,6);
  }
}

function teaPot(a:Atelier,x:number,y:number,z:number,tone:number){
  const glaze=tone===2?celadon:chalk;
  form(a,root,x,y,z,[[0,.065,.061],[.013,.075,.072],[.042,.100,.094],[.089,.109,.103],[.135,.091,.088],
    [.157,.060,.062],[.165,.057,.059]],glaze,20,.74);
  a.oval(x,y+.168,z,.067,.023,.067,glaze,14,5);
  a.round(x,y+.190,z,.021,.033,gold,13,.014);
  a.tube([x,y+.157,z],[x,y+.161,z],.065,tone===2?gold:cobalt,20,.064,false);
  for(let k=0;k<12;k++){
    const p=k*Math.PI/6,q=(k+1)*Math.PI/6;
    a.tube([x-.092-.044*Math.cos(p),y+.095+.062*Math.sin(p),z],
      [x-.092-.044*Math.cos(q),y+.095+.062*Math.sin(q),z],.010,glaze,7);
  }
  a.tube([x+.092,y+.074,z],[x+.142,y+.099,z],.026,glaze,12,.020);
  a.tube([x+.142,y+.099,z],[x+.191,y+.152,z],.020,glaze,12,.013);
  a.tube([x+.191,y+.152,z],[x+.206,y+.170,z],.013,gold,12,.009,false);
}

function standPlate(a:Atelier,x:number,y:number,z:number,tone:number){
  const glaze=tone===2?celadon:chalk,detail=tone===1?gold:cobalt;
  a.block(root,x,y+.023,z,.236,.046,.232,ink);
  for(const k of [-1,1])a.beam([x+k*.095,y+.044,z-.047],[x+k*.064,y+.134,z+.021],.028,.022,gold);
  // Held almost upright on the low stand. Glazed inset and cream foot surround cobalt artwork.
  const p:[number,number,number]=[x,y+.235,z+.017],
    q:[number,number,number]=[x,y+.243,z+.037];
  a.tube(p,q,.170,detail,25,.167);
  a.tube([x,y+.232,z+.012],p,.156,glaze,25,.155);
  a.tube([x,y+.229,z+.010],[x,y+.232,z+.013],.121,glaze,24,.131);
  const petals=tone===0?12:8;
  for(let n=0;n<petals;n++){
    const t=n*Math.PI*2/petals;
    a.oval(x+.082*Math.cos(t),y+.232+.081*Math.sin(t),z+.011+.021*Math.sin(t),
      .010,.015,.004,n%3===0?gold:cobalt,8,4);
  }
  a.tube([x,y+.232,z+.006],[x,y+.233,z+.011],.037,tone?cobalt:gold,16,.038);
}

function gift(a:Atelier,x:number,y:number,z:number,tone:number){
  const paper=tone===1?bluePaper:ivoryPaper;
  a.block(root,x,y+.058,z,.350,.116,.273,paper);
  a.block(root,x,y+.126,z,.366,.035,.289,paper);
  a.block(root,x,y+.148,z,.042,.009,.293,gold);
  a.block(root,x,y+.148,z,.369,.009,.042,gold);
  for(const k of [-1,1]){
    a.block(root,x+k*.179,y+.071,z,.011,.130,.042,gold);
    a.block(root,x,y+.071,z+k*.143,.042,.130,.009,gold);
    a.oval(x+k*.043,y+.162,z+.013,.050,.015,.023,gold,10,5,k*.35);
  }
  a.oval(x,y+.168,z,.024,.017,.024,gold,9,4);
}

export function norikasaSet(a:Atelier,collection:number,variant:number){
  const tone=(collection+variant)%3;
  if(collection===1){
    teaPot(a,-.045,0,.023,tone);
    for (const k of [-1,1]){
      const x=k*.245,z=k===1?-.141:-.167;
      saucer(a,x,0,z,.63,tone);
      cup(a,x,.017,z,tone);
    }
  }else if(collection===0){
    standPlate(a,-.133,0,.027,tone);
    for(let k=0;k<3;k++)saucer(a,.192,k*.028,.004,1-(k*.132),tone);
    bowl(a,.190,.077,.005,.83,(tone+1)%3);
    bowl(a,-.306,0,-.134,.81,tone);
  }else{
    gift(a,.154,0,.019,tone);
    gift(a,-.263,0,.007,(tone+1)%3);
    saucer(a,.154,.182,-.012,.61,tone);
    cup(a,.154,.200,-.012,tone);
  }
}

export function norikasaCabinet(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width, top=y+1.10;
  a.block(b,0,y+.101,0,w-.125,.17,d-.093,ink);
  a.block(b,0,y+.607,0,w-.079,.855,.128,st.backing);
  for(const k of [-1,1]){
    const u=k*(w*.5-.051);
    a.block(b,u,y+.617,0,.069,.949,d-.061,st.cabinetry);
    a.block(b,u,y+.669,k*d*.415,.044,.834,.025,st.trim);
  }
  for(const h of [.235,.572,1.1]){
    a.block(b,0,y+h-.029,0,w-(h===1.1?.018:.086),.058,d-(h===1.1?.027:.100),st.top);
    for(const k of [-1,1])a.block(b,0,y+h-.043,k*d*.442,w-.113,.020,.029,st.trim);
  }
  for(const k of [-1,1]){
    const outside = k*(d/2-.019);
    a.block(b,0,y+.408,outside,.951,.241,.023,st.fascia);
    mill.print.suppliedSign(norikasaUnit,a,b,0,y+.411,outside+k*.014,.211,k>0);
    const trayDepth=d*.27*k;
    for(let j=0;j<2;j++){
      const u=(j-.5)*w*.43,h=j?y+.572:y+.235;
      a.block(b,u,h+.016,trayDepth,w*.315,.032,d*.353,j?linen:ink);
      const pick=j?2:n;
      c.put('NORIKASA cabinet '+pick+' '+n, kit=>norikasaSet(kit,pick,n),
        b,u,h+.032,trayDepth,.93,.88,.86,k>0?Math.PI:0);
    }
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.29,v=trayDepth*.857;
      a.block(b,u,top+.015,v,w*.242,.03,d*.371,j===1?ink:linen);
      const pick=j===1?n:(n+j+1)%3;
      const collection=(n+j)%3;
      c.put('NORIKASA tabletop '+pick+' '+collection,kit=>norikasaSet(kit,pick,collection),
        b,u,top+.03,v,1.02,1,1,k>0?Math.PI:0);
    }
  }
}
