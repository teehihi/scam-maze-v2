import { axis, Finish, glass, light, paint, steel, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const kapsumiUnit='L3-12';
const root=axis(0,0);
const plum=paint(0x4e4056,Finish.enamel,.56), ink=paint(0x2f2737,Finish.enamel,.61);
const linen=paint(0xe9ddc7,Finish.stone,.64), soft=paint(0xe3d5bd,Finish.enamel,.55);
const mauve=paint(0x83687d,Finish.enamel,.59), warm=steel(0xc2b29b,.48);
const trim=paint(0xbaa990,Finish.enamel,.54), led=light(0xffefdd,1.1);
const colors=[0xce8873,0x798fae,0xd4ae66,0xa389ac,0x6f9e96,0xc5beb0];
const shades=colors.map(n=>paint(n,Finish.enamel,.44));
const halfShell=colors.map(n=>glass(n,.285));
const glazing=glass(0xbdcdd0,.11);

export function kapsumiScheme(s:Scheme):Scheme{
  return {...s,fascia:plum,logo:0xf3e9d4,trim:warm,lining:linen,end:linen,
    cabinetry:mauve,top:soft,backing:plum,lamp:led,swatch:colors};
}

/** The two molded halves, small seam lip, and clear upper shell are separate.
 * The same model set serves sealed machine samples and opened table samples. */
export function kapsumiCapsule(a:Atelier,tone:number,open=false){
  const k=tone%colors.length,shell=shades[k],clear=halfShell[k];
  form(a,root,0,0,0,[[0,.018,.018],[.008,.042,.043],[.029,.061,.06],[.057,.065,.065]],
    shell,12,.88);
  form(a,root,0,0,0,[[.051,.064,.063],[.061,.067,.066],[.067,.061,.061]],trim,12,.90);
  form(a,root,open?.104:0,0,0,[[open?.004:.061,.063,.063],[open?.025:.079,.061,.061],
    [open?.044:.103,.052,.051],[open?.066:.123,.024,.024]],clear,12,.90);
  if(!open){ // A faint colorful insert remains readable through the translucent half.
    a.oval(-.013,.077,-.010,.026,.021,.015,shell,7,4);
    for(const k of [-1,1])a.block(root,k*.024,.063,-.05,.016,.007,.012,soft);
  }
}

export function kapsumiSample(a:Atelier,kind:number,tone:number){
  const m=shades[tone%colors.length];
  a.block(root,0,.009,0,.192,.018,.163,soft);
  if(kind===0){
    // A cloud with a low, asymmetrical silhouette, not a character likeness.
    for(const [x,h,r] of [[-.065,.069,.041],[-.012,.083,.056],[.045,.076,.048],[.070,.061,.027]])
      a.oval(x,h,0,r,r*.89,.046,m,9,6);
    a.block(root,0,.043,-.005,.161,.038,.075,m);
  } else if(kind===1){
    // A split pebble with a small moon-shaped fin, modeled as a sculptural specimen.
    a.oval(0,.073,0,.057,.061,.047,m,11,6);
    a.oval(.033,.103,-.006,.028,.039,.033,m,9,5);
    arc(a,root,-.014,.092,-.041,.047,.044,.006,soft,9,Math.PI*.31,Math.PI*1.06);
  } else {
    a.oval(0,.070,0,.058,.052,.041,m,10,6);
    a.tube([0,.085,0],[.014,.148,0],.009,m,7);
    a.oval(-.015,.13,.004,.035,.013,.027,m,8,5);
    a.oval(.032,.147,.003,.029,.012,.023,m,8,5);
  }
}
function wallMachine(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+1.410,d*.355,w-.028,2.78,d*.22,plum);
  a.block(b,0,y+.165,0,w-.027,.306,d-.044,ink);
  a.block(b,0,y+2.669,.019,w-.029,.263,d-.056,plum);
  a.block(b,0,y+2.525,-d*.419,w-.181,.020,.044,led);
  mill.print.suppliedSign(kapsumiUnit,a,b,0,y+2.675,-d*.5+.004,.206);
  const n=Math.round(w/.85),step=(w-.141)/n,front=-d*.40;
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*step,k=(i+number)%colors.length;
    const accent=shades[k];
    a.block(b,x,y+1.436,d*.294,step-.034,2.168,.039,mauve);
    for(let tier=0;tier<2;tier++){
      const h=y+.416+tier*1.022;
      // Broad brushed enamel, high windows, matching fixed display knob.
      a.block(b,x,h+.797,front+.014,step-.117,.124,.037,accent);
      a.block(b,x,h+.54,d*.229,step-.171,.577,.048,ink);
      a.block(b,x,h+.176,.012,step-.168,.223,d*.59,plum);
      a.block(b,x,h+.207,front+.006,.26,.084,.025,ink);
      a.block(b,x,h+.218,front-.031,.123,.059,.027,trim);
      a.block(b,x+.023,h+.219,front-.046,.066,.031,.015,accent);
      a.block(b,x,h+.074,front+.011,.262,.048,.037,soft);
      a.block(b,x,h+.348,front+.033,step-.189,.027,.049,led);
      for(const side of [-1,1])
        a.block(b,x+side*(step*.5-.071),h+.538,front+.01,.049,.426,.04,soft);
      for(let j=0;j<3;j++){
        const kind=(k+j+tier)%colors.length;
        c.put('KAPSUMI capsule '+kind,p=>kapsumiCapsule(p,kind),b,x+(j-1)*.141,h+.378,
          front+.136+(j%2)*.095,1.12,1.12,1.12,0);
        if(j<2)c.put('KAPSUMI wall sample '+j+' '+kind,p=>kapsumiSample(p,j,kind),
          b,x+(j-.5)*.181,h+.535,front+.161,.76,.76,.76,0);
      }
      a.block(b,x,h+.55,front+.014,step-.195,.397,.013,glazing);
      a.block(b,x,h+.934,front+.022,step-.154,.028,.027,trim);
    }
  }
}
function sampleCabinet(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,top=y+1.018;
  a.block(b,0,y+.135,0,w-.08,.249,d-.076,ink);
  a.block(b,0,y+.613,0,w-.04,.747,d-.055,mauve);
  a.block(b,0,top-.027,0,w-.037,.054,d-.053,soft);
  for(const side of [-1,1]){
    const face=rotated(b,0,side*(d*.5-.023),w,side>0?Math.PI:0);
    a.block(face,0,y+.564,-.009,w-.249,.301,.025,plum);
    mill.print.suppliedSign(kapsumiUnit,a,face,0,y+.567,-.025,.212);
    for(let j=0;j<3;j++){
      const u=(j-1)*(w-.23)/3,v=side*.236,tone=(number+j+(side>0?2:0))%colors.length;
      a.block(b,u,top+.039,v,.452,.075,.326,shades[tone]);
      c.put('KAPSUMI exhibit '+j+' '+tone,p=>kapsumiSample(p,j,tone),b,u-.072,top+.078,v,.94,.94,.94,
        side>0?Math.PI:0);
      const spin=side<0?.2:Math.PI-.2;
      c.put('KAPSUMI open shell '+tone,p=>kapsumiCapsule(p,tone,true),b,u+.104,top+.078,v+.053*side,
        .77,.77,.77,spin);
    }
  }
}
function giftCounter(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,top=y+1.043;
  a.block(b,0,y+.494,0,w-.053,.965,d-.039,plum);
  a.block(b,0,top-.035,0,w-.036,.071,d-.023,soft);
  a.block(b,0,y+.576,-d*.48,w-.223,.392,.029,ink);
  mill.print.suppliedSign(kapsumiUnit,a,b,0,y+.581,-d*.5-.004,.274);
  // Gift insert menu and a passive standing display; no purchase UI or mechanism.
  a.block(b,-w*.25,top+.132,.068,.447,.256,.093,plum);
  mill.print.suppliedSign(kapsumiUnit,a,b,-w*.25,top+.138,.016,.095);
  for(let j=0;j<3;j++)c.put('KAPSUMI gift capsule '+j,p=>kapsumiCapsule(p,j),
    b,w*.063+j*.166,top+.004,-.075,.81,.81,.81,0);
}

export function kapsumiItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==kapsumiUnit)return false;
  if(i.kind==='wall'){wallMachine(c,i);return true;}
  if(i.kind==='cabinet'){sampleCabinet(c,i);return true;}
  if(i.kind==='cash'){giftCounter(c,i);return true;}
  return false;
}
