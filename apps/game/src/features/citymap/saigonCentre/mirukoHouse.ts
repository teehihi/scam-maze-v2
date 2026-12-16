import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type Skin, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const mirukoUnit='L3-26';
const root=axis(0,0);
const chalk=paint(0xf1e5cc,Finish.stone,.55), maple=veneer(0xd8b787);
const navy=paint(0x344558,Finish.enamel,.55), dark=paint(0x2b3946,Finish.enamel,.53);
const rust=paint(0xa36c57,Finish.enamel,.58), warm=steel(0xb5a685,.55), swing=light(0xffecd3,1.18);
const thread=paint(0xd8b789,Finish.textile,.78), gum=paint(0xc5ad86,Finish.enamel,.73);
const cotton=paint(0xe9dfc3,Finish.textile,.83), welt=paint(0xb89263,Finish.textile,.71);
const uniform=[0x4b637b,0x877d72,0xa06c57,0x687f79,0xc3996a,0x738799];
const woven=(value:number)=>paint(value,Finish.textile,.83);

export function mirukoScheme(s:Scheme):Scheme{
  return {...s,fascia:navy,logo:0xf3e9d0,trim:warm,lining:chalk,end:navy,
    cabinetry:maple,backing:navy,top:chalk,lamp:swing,fabric:woven(0xd8bd94),swatch:uniform};
}

// Hanging hook, woven insert, dimensional bib pocket and two separate cuffed legs.
export function mirukoOveralls(a:Atelier,tone:number,short:boolean){
  const blue=woven(uniform[tone%uniform.length]), sockStripe=woven(tone%2?0xb46756:0x52647a);
  const bottom=short?-.475:-.674, crotch=short?-.363:-.439;
  arc(a,root,0,-.017,0,.024,.029,.0045,warm,8,-1.08,5.14);
  a.tube([.010,-.033,0],[0,-.077,0],.005,warm,6);
  for(const side of [-1,1]) {
    a.tube([0,-.074,0],[side*.179,-.103,0],.010,maple,6);
    a.tube([side*.178,-.102,0],[side*.169,-.124,0],.009,maple,6);
    const lateral=side*.201;
    form(a,root,lateral,0,.002,[[-.259,.048,.038,side*.041],[-.218,.059,.043,side*.031],
      [-.162,.058,.044,side*.009],[-.122,.044,.039,-side*.017]],cotton,12,.57);
    for(const y of [-.238,-.194,-.148]){
      a.block(root,side*(.195+Math.abs(y+.122)*.31),y,-.040,.081,.010,.010,sockStripe);
    }
  }
  form(a,root,0,0,.002,[[-.363,.128,.046],[-.278,.135,.056],[-.174,.144,.053],[-.112,.176,.038]],cotton,14,.62);
  for(const y of [-.283,-.247,-.211,-.175,-.139])
    a.block(root,0,y,-.052,.294-(y<-.18?.028:.016),.009,.012,sockStripe);
  form(a,root,0,0,-.006,[[crotch-.008,.134,.045],[-.37,.142,.051],[-.30,.137,.053],[-.243,.113,.057],
    [-.178,.098,.052]],blue,14,.59);
  // Two raised straps, contrast buttons and an original bound pocket.
  for(const side of [-1,1]){
    a.block(root,side*.091,-.157,-.058,.034,.087,.018,blue);
    a.tube([side*.095,-.193,-.065],[side*.095,-.193,-.077],.012,warm,8);
    a.block(root,side*.101,-.162,.033,.034,.084,.017,blue);
  }
  const pocket:V3[]=[[-.072,-.24,-.072],[.072,-.24,-.072],[.053,-.313,-.067],[-.053,-.313,-.067]];
  a.quad(pocket[0],pocket[1],pocket[2],pocket[3],blue);
  pill(a,pocket[0],pocket[1],.005,thread);
  for(const side of [-1,1]){
    const x=side*.078;
    form(a,root,x,0,-.001,[[bottom,.058,.051,side*.012],[bottom+.043,.062,.056,side*.011],
      [crotch-.025,.071,.056],[crotch+.019,.074,.049]],blue,12,.62);
    form(a,root,x+side*.012,0,-.001,[[bottom-.006,.063,.054],[bottom+.031,.064,.058]],cotton,12,.62);
    for(let j=1;j<5;j++){
      const y=bottom+.05+j*(crotch-bottom-.053)/5;
      a.block(root,x+side*.045,y,-.055,.007,.012,.005,thread);
    }
  }
}
function pill(a:Atelier,p:V3,q:V3,r:number,m:Skin){a.tube(p,q,r,m,6);}

export function mirukoFirstShoe(a:Atelier,tone:number){
  const upper=woven(uniform[tone%uniform.length]), strap=woven(tone%2?0x95775d:0xc3a86a);
  form(a,root,0,0,-.006,[[0,.063,.123],[.018,.069,.136],[.035,.067,.136,0,-.004]],gum,14,.52);
  form(a,root,0,0,-.021,[[.031,.064,.121],[.053,.066,.118],[.081,.058,.109],[.097,.041,.073,0,.005]],
    upper,14,.63);
  // Tall soft heel and recessed opening, distinctly different from an ankle rain boot.
  form(a,root,0,0,.043,[[.074,.054,.061],[.091,.052,.065],[.128,.047,.066],[.138,.044,.061]],
    upper,14,.79,false);
  form(a,root,0,0,.043,[[.133,.045,.06],[.142,.046,.061]],cotton,14,.79,false);
  form(a,root,0,0,.041,[[.127,.04,.053],[.135,.04,.053]],dark,14,.74);
  for(const [z,h] of [[-.047,.104],[-.01,.117]]){
    const corners:V3[]=[[-.051,h-.022,z],[-.033,h,z],[.026,h+.002,z],[.053,h-.017,z]];
    for(let j=1;j<corners.length;j++){
      const p=corners[j-1],q=corners[j];
      a.quad([p[0],p[1],p[2]-.019],[p[0],p[1],p[2]+.016],
        [q[0],q[1],q[2]+.016],[q[0],q[1],q[2]-.019],strap);
    }
    a.block(root,.053,h-.017,z,.020,.008,.035,warm);
  }
  // Round toe bumper and small outsole grip details.
  a.block(root,0,.039,-.137,.075,.013,.015,cotton);
  for(const side of [-1,1])for(let j=0;j<5;j++)
    a.block(root,side*.065,.020,-.098+j*.041,.010,.011,.016,welt);
}
function linenGift(a:Atelier,tone:number){
  const stripe=woven(uniform[tone%uniform.length]);
  form(a,root,0,0,0,[[0,.178,.124],[.026,.19,.133],[.119,.189,.133],[.136,.181,.127]],chalk,14,.32);
  a.block(root,0,.099,-.128,.355,.052,.013,stripe);
  a.block(root,0,.138,0,.078,.013,.253,stripe);
  const y=.16;
  arc(a,root,-.039,y,0,.037,.016,.006,thread,9,0,Math.PI*2);
  arc(a,root,.035,y,0,.036,.016,.006,thread,9,0,Math.PI*2);
}
function apparelRail(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,bar=y+1.418;
  a.block(b,0,y+.08,0,w-.052,.14,d-.098,navy);
  for(const side of [-1,1]){
    a.block(b,side*(w*.5-.099),y+.806,0,.071,1.357,d-.30,maple);
    a.block(b,side*(w*.5-.099),y+.163,0,.083,.039,d-.219,warm);
    const face=rotated(b,0,side*.349,w,side>0?Math.PI:0);
    a.block(face,0,y+1.547,0,w-.205,.229,.039,navy);
    a.block(face,0,y+1.423,-.014,w-.279,.016,.021,swing);
    // An underslung fixture label, not a new hanging fascia.
    mill.print.suppliedSign(mirukoUnit,a,face,0,y+1.552,-.023,.182);
    a.tube(locate(b,-w*.439,bar,side*.320),locate(b,w*.439,bar,side*.320),.016,warm,8);
    for(let j=0;j<5;j++){
      const u=(j-2)*(w-.195)/5,colour=(j+number+(side>0?1:4))%uniform.length,short=j%3===1;
      c.put('MIRUKO woven overalls '+colour+' '+short,p=>mirukoOveralls(p,colour,short),b,u,bar,side*.320,
        1,1,1,(side>0?Math.PI:0)+(j%2?-.083:.083));
    }
  }
}
function shoeTable(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,base=y+.742;
  a.block(b,0,y+.111,0,w-.07,.169,d-.059,dark);
  a.block(b,0,y+.430,0,w-.055,.614,d-.069,maple);
  a.block(b,0,base-.028,0,w-.029,.056,d-.039,chalk);
  for(const side of [-1,1]){
    const face=rotated(b,0,side*(d*.5-.032),w,side>0?Math.PI:0);
    a.block(face,0,y+.427,-.009,w-.513,.383,.033,side>0?rust:navy);
    mill.print.suppliedSign(mirukoUnit,a,face,0,y+.431,-.028,.30);
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.272,v=side*.319,h=.035+j*.022;
      a.block(b,u,base+h*.5,v,.714,h,.422,j===1?navy:j===2?rust:maple);
      const tone=(j+(side>0?3:0))%uniform.length;
      if(j===1)
        c.put('MIRUKO linen gift '+tone,p=>linenGift(p,tone),b,u,base+h,v,1,1,1,side<0?-.1:Math.PI+.1);
      else for(const direction of [-1,1])
        c.put('MIRUKO first shoe '+tone,p=>mirukoFirstShoe(p,tone),b,u+direction*.113,base+h,v,1,1,1,
          (side<0?-.088:Math.PI+.088)+direction*.109);
    }
  }
}
export function mirukoItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==mirukoUnit)return false;
  if(i.kind==='rail'){apparelRail(c,i);return true;}
  if(i.kind==='plinth'){shoeTable(c,i);return true;}
  return false;
}
