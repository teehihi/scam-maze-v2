import { axis, Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const clovettaUnit='L2-23';
const root=axis(0,0);
const madder=paint(0x74494e,Finish.enamel,.58), dusky=paint(0xaa7870,Finish.enamel,.59);
const cream=paint(0xe6dac6,Finish.stone,.59), ivory=paint(0xece1cc,Finish.enamel,.64);
const fawn=veneer(0xc5a488), nickel=steel(0xb2a79a,.51), lamp=light(0xffe9d4,1.07);
const shades=[0xb17d77,0xbe9a82,0x8c7b89,0x878c77,0xddcbad,0x704a56,0xad7e63,0xa09885];
const cloth=shades.map(rgb=>paint(rgb,Finish.textile,.78));
const narrow=paint(0xe1cab1,Finish.textile,.79);
const skin=paint(0xcaad9b,Finish.stone,.65);

export function clovettaScheme(s:Scheme):Scheme{
  return {...s,fascia:madder,logo:0xf4e6ce,trim:nickel,lining:cream,end:dusky,
    cabinetry:fawn,top:cream,backing:dusky,lamp,fabric:narrow,swatch:shades};
}

// A wrapped fold follows the surface of real fabric volume from shoulder to
// waist. The complementary silhouettes use separate drape and skirt profiles.
export function clovettaWrap(a:Atelier,tone:number,dress:boolean,hook:boolean){
  const fabric=cloth[tone%cloth.length],accent=cloth[(tone+3)%cloth.length];
  if(hook){
    arc(a,root,0,-.013,0,.025,.031,.006,nickel,10,-.87,4.85);
    a.tube([.009,-.042,0],[0,-.093,0],.005,nickel,7);
    for(const k of [-1,1])a.tube([0,-.091,0],[k*.198,-.134,0],.015,fawn,8);
  }
  form(a,root,0,0,0,[[-.604,.142,.059],[-.555,.128,.064],[-.461,.138,.068],[-.341,.168,.085],
    [-.234,.189,.076],[-.154,.195,.056],[-.124,.151,.041]],fabric,16,.62);
  const panels=[
    {left:-.115,y:-.142,right:-.071,depth:-.052},
    {left:-.113,y:-.224,right:-.064,depth:-.074},
    {left:-.045,y:-.311,right:-.006,depth:-.088},
    {left:.033,y:-.409,right:.070,depth:-.073},
    {left:.091,y:-.497,right:.127,depth:-.052},
  ];
  for(let k=1;k<panels.length;k++){
    const p=panels[k-1],q=panels[k];
    a.quad([p.left,p.y,p.depth],[p.right,p.y,p.depth],[q.right,q.y,q.depth],
      [q.left,q.y,q.depth],accent);
    a.tube([p.left,p.y,p.depth-.002],[q.left,q.y,q.depth-.002],.0036,narrow,6);
  }
  for(const k of [-1,1]){
    const lower=dress?-.262:-.410,end=dress?.031:.071,span=-.154-lower;
    form(a,root,k*.181,0,0,[[lower,.052,.043,k*end],[lower+span*.34,.049,.048,k*end*.85],
      [lower+span*.76,.065,.058,k*end*.6],[-.154,.065,.055,k*.019]],fabric,14,.69);
    const lx=k*(.181+end);
    form(a,root,lx,0,0,[[lower-.014,.049,.045],[lower+.014,.053,.045]],accent,12,.67);
  }
  if(!dress){
    form(a,root,0,0,0,[[-.614,.145,.059],[-.588,.145,.061]],accent,14,.62);
    return;
  }
  // Independently draped, asymmetrical midi skirt rather than a copied runway.
  const n=30;
  const hem=(j:number,base:boolean)=>{
    const t=j*Math.PI*2/n,ripple=j%3===0?1.035:j%3===1?.972:1;
    return [Math.cos(t)*(base?.141:.251)*ripple,base?-.529:-1.054+Math.cos(t)*.073,
      Math.sin(t)*(base?.068:.129)*ripple] as [number,number,number];
  };
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    a.quad(hem(k,false),hem(j,false),hem(j,true),hem(k,true),j%7===0?accent:fabric);
  }
  form(a,root,0,0,0,[[-.55,.143,.071],[-.512,.141,.069]],accent,16,.59);
  a.tube([.095,-.531,-.065],[.122,-.647,-.088],.012,accent,7);
  a.tube([.099,-.528,-.066],[.075,-.639,-.090],.011,accent,7);
}

function wrappedBoard(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const crown=Math.min(c.soffit-y-.61,2.866);
  a.block(b,0,y+crown*.5,d*.403,w-.03,crown,.066,ivory);
  a.block(b,0,y+.235,.015,w-.034,.436,d-.054,fawn);
  a.block(b,0,y+.451,-.007,w-.040,.047,d-.052,cream);
  a.block(b,0,y+crown-.089,.016,w-.032,.166,d-.059,madder);
  a.block(b,0,y+crown-.184,-d*.372,w-.122,.018,.036,lamp);
  mill.print.suppliedSign(clovettaUnit,a,b,0,y+crown-.088,-d*.5+.012,.144);
  const parts=2,pitch=(w-.069)/parts;
  for(let k=0;k<=parts;k++)a.block(b,(k-parts*.5)*pitch,y+crown*.52,0,.047,crown-.41,d-.043,fawn);
  for(let bay=0;bay<parts;bay++){
    const u=(bay-.5)*pitch,feature=number%3===0&&bay===0;
    if(feature){
      // Existing décor slot, composed with the approved raw ratio and original color fields.
      a.block(b,u,y+1.646,d*.123,pitch-.139,2.150,.031,dusky);
      for(const k of [-1,1])a.face(b,u+k*(pitch*.5-.141),y+1.67,d*.097,.016,1.92,cream);
      a.face(b,u,y+1.308,d*.098,pitch*.65,.011,cream);
      mill.print.suppliedSign(clovettaUnit,a,b,u,y+2.031,d*.096,Math.min(.286,(pitch-.225)/3));
      c.put('CLOVETTA wall wrap '+number,p=>clovettaWrap(p,number+2,true,true),
        b,u,y+1.475,d*.062,.80,.80,.79,0);
      a.tube(locate(b,u-.44,y+1.474,d*.062),locate(b,u+.44,y+1.474,d*.062),.016,nickel,8);
      continue;
    }
    const rod=y+1.855-(number%3)*.058;
    a.tube(locate(b,u-pitch*.447,rod,-.031),locate(b,u+pitch*.447,rod,-.031),.016,nickel,8);
    for(let j=0;j<3;j++){
      const tone=(j+bay*2+number)%shades.length, dress=(j+number+bay)%3!==0;
      c.put('CLOVETTA rail wrap '+tone+' '+dress,p=>clovettaWrap(p,tone,dress,true),
        b,u+(j-1)*pitch*.278,rod,-.034,.91,.95,.80,(j-1)*.185);
    }
  }
}
function windowDrape(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.183,0,w-.038,.357,d-.035,fawn);
  a.block(b,0,y+.366,0,w-.034,.049,d-.041,cream);
  const u=number%2?.162:-.158,base=y+.394,dress=number%2===0;
  // Small sculptural cloth form with a visible neck and counterweighted support.
  a.block(b,u,base+.027,0,.421,.054,.292,madder);
  a.block(b,u,base+.491,0,.061,.928,.063,nickel);
  a.block(b,u,base+1.094,.024,.291,.442,.198,skin);
  const [x, ,z]=locate(b,u,base+1.352,.027);
  a.oval(x,base+1.349,z,.068,.107,.071,skin,12,8);
  c.put('CLOVETTA window drape '+number,p=>clovettaWrap(p,number-3,dress,false),
    b,u,base+1.373,-.014,1,1,1,number%2?.14:-.14);
  a.block(b,-u*.50,y+.228,-d*.5+.026,.819,.243,.024,madder);
  mill.print.suppliedSign(clovettaUnit,a,b,-u*.50,y+.229,-d*.5+.011,.200);
}
function linenTray(a:Atelier,tone:number){
  const m=cloth[tone%cloth.length],wrap=cloth[(tone+4)%cloth.length];
  for(let row=0;row<2;row++){
    form(a,root,row*.029,row*.062,row*.018,[[0,.158,.106],[.031,.173,.118],[.062,.160,.107]],
      row?wrap:m,14,.39);
  }
  a.block(root,0,.079,-.107,.242,.030,.014,narrow);
}
function wrapPlinth(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,top=y+.809;
  a.block(b,0,y+.389,0,w-.038,.765,d-.047,fawn);
  a.block(b,0,top-.026,0,w-.025,.054,d-.041,cream);
  for(const k of [-1,1]){
    a.block(b,0,y+.432,k*(d*.5-.019),.974,.284,.029,madder);
    mill.print.suppliedSign(clovettaUnit,a,b,0,y+.434,k*(d*.5+.003),.259,k>0);
    for(let j=0;j<3;j++){
      const tone=(number+j+(k>0?3:1))%shades.length,u=(j-1)*w*.276,v=k*.260;
      a.block(b,u,top+.025+j*.018,v,.425,.048+j*.036,.335,j===1?dusky:ivory);
      c.put('CLOVETTA folded wrap '+tone,p=>linenTray(p,tone),b,u,top+.05+j*.036,v,
        1,1,1,(k>0?Math.PI:0)+(j-1)*.13);
    }
  }
}
function openRail(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,rod=y+1.557;
  a.block(b,0,y+.078,0,w-.03,.145,d-.073,madder);
  for(const k of [-1,1])a.block(b,k*(w*.5-.078),y+.855,0,.061,1.54,d-.188,fawn);
  a.tube(locate(b,-w*.429,rod,0),locate(b,w*.429,rod,0),.019,nickel,8);
  a.block(b,0,y+1.664,0,w-.232,.158,.086,dusky);
  for(const k of [-1,1])mill.print.suppliedSign(clovettaUnit,a,b,0,y+1.664,k*.047,.135,k>0);
  for(let j=0;j<3;j++){
    const tone=(number+j*2)%shades.length,dress=j!==1;
    c.put('CLOVETTA floor wrap '+tone+' '+dress,p=>clovettaWrap(p,tone,dress,true),
      b,(j-1)*w*.276,rod,0,.88,.92,.90,(j-1)*.176);
  }
}
function brandedTill(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,top=y+1.043;
  a.block(b,0,y+.498,0,w-.044,.978,d-.042,dusky);
  a.block(b,0,top-.027,0,w-.023,.055,d-.018,cream);
  a.block(b,0,y+.546,-d*.5+.018,1.064,.303,.029,madder);
  mill.print.suppliedSign(clovettaUnit,a,b,0,y+.549,-d*.5-.003,.275);
  a.block(b,-w*.258,top+.109,.071,.314,.193,.067,madder);
  a.block(b,-w*.258,top+.112,.033,.270,.148,.009,ivory);
  a.block(b,w*.184,top+.047,.045,.366,.088,.244,fawn);
  mill.print.suppliedSign(clovettaUnit,a,b,w*.184,top+.052,-.081,.078);
}

export function clovettaItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==clovettaUnit)return false;
  if(i.kind==='wall'){wrappedBoard(c,i);return true;}
  if(i.kind==='mannequin'){windowDrape(c,i);return true;}
  if(i.kind==='plinth'){wrapPlinth(c,i);return true;}
  if(i.kind==='rail'){openRail(c,i);return true;}
  if(i.kind==='cash'){brandedTill(c,i);return true;}
  return false;
}
