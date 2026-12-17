import { Atelier, axis, Finish, light, locate, paint, steel } from './atelier';
import type { Joinery } from './casework';
import { folded } from './clothing';
import { windowModel } from './collection';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const denyrkUnit='L2-42';
const ink=paint(0x27282b,Finish.enamel,.56);
const linen=paint(0xdad0bf,Finish.granite,.70);
const cream=paint(0xede3d1,Finish.stone,.59);
const brick=paint(0xa34d41,Finish.enamel,.63);
const rail=steel(0x555252,.52);
const polished=steel(0xada297,.47);
const warm=light(0xffe7c8,1.32);
const tailoring=[0x302b30,0x9f6b61,0xc9b69e,0x6d696c,0x4b5259,0xe1d5bb,0x292a31];
const weave=(v:number)=>paint(v,Finish.textile,.80);
const root=axis(0,0);

export function denyrkScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:ink,logo:0xf3ead6,style:3,trim:rail,lining:linen,end:linen,
    floor:paint(0xb8ad9e,Finish.honedTile,.65),cabinetry:ink,top:cream,backing:cream,
    lamp:warm,ceiling:paint(0xf0e7d6,Finish.stone,.75),fabric:weave(0x5f5250),swatch:tailoring,
  };
}

export function denyrkCoat(a:Atelier,n:number) {
  const cloth=weave(tailoring[n%tailoring.length]),lapel=weave(tailoring[(n+2)%tailoring.length]);
  form(a,root,0,0,0,[[0,.183,.076],[.114,.181,.081],[.285,.166,.085],
    [.503,.196,.091],[.657,.221,.081],[.685,.168,.069],[.718,.091,.049]],cloth,16,.43);
  for(const k of [-1,1]){
    form(a,root,k*.195,0,0,[[.156,.047,.054,k*.076,.004],
      [.225,.057,.061,k*.065,-.008],[.418,.069,.077,k*.047,-.005],[.65,.071,.077,0,0]],cloth,12,.57);
    a.quad([0,.672,-.067],[k*.101,.679,-.069],[k*.126,.527,-.085],[k*.048,.460,-.092],lapel);
    a.beam([k*.065,.311,-.089],[k*.143,.299,-.083],.019,.011,lapel);
    a.beam([k*.045,.568,-.094],[k*.009,.283,-.091],.011,.008,rail);
    a.tube([k*.168,.655,0],[0,.759,0],.009,polished,7);
  }
  a.tube([0,.746,0],[0,.791,.013],.010,polished,7);
  for(let j=0;j<3;j++)a.oval(.025,.236+j*.103,-.091,.011,.010,.004,polished,7,4);
}

export function denyrkSkirt(a:Atelier,n:number) {
  const cloth=weave(tailoring[n%tailoring.length]),trim=weave(tailoring[(n+1)%tailoring.length]);
  form(a,root,0,0,0,[[0,.229,.099],[.047,.222,.104],[.357,.185,.087],[.517,.132,.069],
    [.593,.122,.061]],cloth,16,.57);
  for(let j=-3;j<=3;j++){
    const u=j*.052;
    a.beam([u,.036,-.109+Math.abs(j)*.004],[u*.59,.427,-.087],.012,.009,trim);
  }
  a.block(root,0,.586,-.034,.244,.035,.084,trim);
  a.block(root,0,.653,.008,.311,.025,.03,polished);
  for(const k of [-1,1])a.block(root,k*.112,.628,.008,.035,.056,.041,rail);
  a.tube([0,.653,.008],[.000,.731,-.003],.009,polished,7);
  a.tube([0,.73,-.003],[.000,.753,.029],.009,polished,7);
}

export function denyrkBag(a:Atelier,n:number) {
  const skin=paint(tailoring[(n+2)%tailoring.length],Finish.fabric,.63,.10);
  const gusset=paint(tailoring[(n+4)%tailoring.length],Finish.fabric,.66,.12);
  form(a,root,0,0,0,[[0,.143,.075],[.024,.183,.091],[.155,.179,.086],[.221,.164,.069]],skin,14,.46);
  for(const k of [-1,1]){
    arc(a,root,0,.212,k*.053,.121,.121,.013,gusset,14);
    a.block(root,k*.097,.158,-.075,.036,.101,.015,gusset);
  }
  a.block(root,0,.156,-.087,.073,.048,.011,rail);
  a.block(root,0,.156,-.095,.051,.028,.01,polished);
  a.beam([-.121,.211,-.065],[.121,.211,-.063],.008,.006,gusset);
}

function shelf(a:Atelier,b:Bay,x:number,h:number,w:number,d:number,st:Scheme) {
  a.block(b,x,h-.02,-.007,w-.067,.04,d-.102,st.top);
  a.block(b,x,h-.039,-d*.376,w-.093,.019,.028,st.trim);
  a.block(b,x,h-.055,-d*.336,w-.104,.013,.018,st.lamp);
}

function editorial(c:Joinery,b:Bay,u:number,y:number,v:number,w:number) {
  const {a,mill,st}=c;
  a.block(b,u,y,v,w,1.04,.036,st.fascia);
  for(let j=0;j<7;j++){
    const x=u+((j+.5)/7-.5)*w,h=.178+.079*((j*3+4)%5);
    a.block(b,x,y-.50+h*.5,v-.022,w/7-.026,h,.01,j%3?rail:brick);
    if(j%2===0) a.block(b,x,y-.50+h*.27,v-.029,w/7-.077,.014,.008,st.top);
  }
  mill.print.suppliedSign(denyrkUnit,a,b,u,y+.214,v-.024,Math.min(.253,w*.272));
  mill.print.sign(a,b,u,y-.045,v-.025,w*.713,.126,'CITY EDIT',0xeadaca,3,.36);
}

export function denyrkWall(c:Joinery,i:Item) {
  const {a,y,st}=c,{b,depth:d,number:n}=i,w=b.width;
  const m=(w-.045)*.5;
  a.block(b,0,y+1.382,d/2-.059,w,2.764,.094,n%2?st.lining:st.backing);
  a.block(b,0,y+.146,0,w,.27,d-.021,st.cabinetry);
  a.block(b,0,y+2.677,0,w,.24,d-.032,st.trim);
  a.block(b,0,y+2.545,-d*.358,w-.078,.021,.041,st.lamp);
  for(const k of [-1,0,1])a.block(b,k*m,y+1.42,-.008,.046,2.49,d-.062,st.trim);
  for(let j=0;j<2;j++){
    const u=(j-.5)*m;
    if((n===0 && j===1) || (n===5 && j===0)){
      editorial(c,b,u,y+1.721,d*.33-.03,m-.17);
      shelf(a,b,u,y+.83,m,d,st);
      c.put('DENYRK soft tote '+n,(kit)=>denyrkBag(kit,n),b,u,y+.83,-.085);
    }else if((n+j)%3===0){
      for(let t=0;t<3;t++){
        const h=y+.657+.523*t;
        shelf(a,b,u,h,m,d,st);
        for(let g=0;g<2;g++){
          const shade=(n+j+t+g)%6;
          c.put('DENYRK city bag '+shade,kit=>denyrkBag(kit,shade),
            b,u+(g-.5)*m*.481,h,-.037,1.02,.98,.91,g?-.12:.17);
        }
      }
    }else{
      const h=y+2.30;
      a.tube(locate(b,u-m*.472,h,.048),locate(b,u+m*.472,h,.048),.021,rail,9);
      for(let k=0;k<3;k++){
        const style=(n+j+k*2)%6, dress=k===1&&n%2!==0;
        c.put('DENYRK hanging '+(dress?'skirt ':'coat ')+style,
          (kit)=>dress?denyrkSkirt(kit,style):denyrkCoat(kit,style),b,u+(k-1)*m*.316,h-.781,.031,Math.min(.9,m*.438),1,1,k*.052);
      }
      shelf(a,b,u,y+1.334,m,d,st);
      shelf(a,b,u,y+.711,m,d,st);
      c.put('DENYRK folded wall '+n,kit=>folded(kit,n%4,true,tailoring),b,u,y+.711,-.048,.93,.91,.88);
      if(j===1)c.put('DENYRK wall coin '+n,kit=>denyrkBag(kit,n),b,u+m*.245,y+1.334,-.042,.73,.72,.78);
    }
  }
}

export function denyrkRail(c:Joinery,i:Item) {
  const {a,y,st}=c, {b,depth:d,number:n}=i,w=b.width;
  a.block(b,0,y+.064,0,w-.036,.112,d-.061,st.top);
  const barH=y+1.654, long=w-.221;
  for(const k of [-1,1]){
    const u=k*long*.5;
    a.block(b,u,y+.82,0,.052,1.504,.055,rail);
    a.block(b,u,y+.131,0,.066,.042,d-.107,rail);
  }
  a.tube(locate(b,-long*.5,barH,0),locate(b,long*.5,barH,0),.021,polished,9);
  for(let j=0;j<5;j++){
    const tone=(n+j)%6,skirt=j===1||j===3;
    c.put('DENYRK rail '+(skirt?'pleat ':'coat ')+tone,(kit)=>skirt?denyrkSkirt(kit,tone):denyrkCoat(kit,tone),
      b,((j+.5)/5-.5)*long,barH-.788,0,.69,1,1,(j-2)*.052);
  }
}
export function denyrkPlinth(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,top=y+.785;
  a.block(b,0,y+.084,0,w-.093,.145,d-.083,rail);
  a.block(b,0,y+.443,0,w-.06,.652,d-.04,st.cabinetry);
  a.block(b,0,top-.026,0,w,.052,d,st.top);
  const u=n%4===0?w*.27:-w*.25;
  a.block(b,u,top+.052,-.052,w*.39,.104,d*.67,brick);
  for(let j=0;j<2;j++){
    const tone=(j+n)%6;
    c.put('DENYRK plinth bag '+tone,kit=>denyrkBag(kit,tone),b,u+(j-.5)*w*.212,top+.104,-.089,1,1,1,j?.19:-.14);
  }
  c.put('DENYRK plinth folded '+n,kit=>folded(kit,n%4,true,tailoring),b,-u,top,-.121,.93,.94,.92);
  mill.print.suppliedSign(denyrkUnit,a,b,0,y+.421,-d/2+.011,.196);
}
export function denyrkWindow(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  a.block(b,0,y+.121,0,w-.054,.226,d-.063,st.cabinetry);
  a.block(b,0,y+.241,0,w,.024,d,st.top);
  for(const k of [-1,1])a.block(b,k*w*.362,y+.109,-d/2+.033,w*.231,.138,.018,brick);
  mill.print.suppliedSign(denyrkUnit,a,b,0,y+.127,-d/2+.012,.147);
  for(let j=0;j<2;j++){
    const look=(n===6?0:1)+j*2,body=tailoring[(look+(n===6?0:1))%tailoring.length];
    const trousers=look%2?0x7c655a:0x353438;
    c.put('DENYRK city window '+look,kit=>windowModel(kit,look,{body,trousers}),b,
      (j-.5)*w*.444,y+.253,.012,.92,.92,.92,j?-.08:.104);
  }
}
export function denyrkTill(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width,v=-(d-.025)/2;
  a.block(b,0,y+.495,v+.004,.824,.246,.024,st.fascia);
  mill.print.suppliedSign(denyrkUnit,a,b,0,y+.495,v-.011,.232);
  a.block(b,-w*.37,y+1.098,-.16,.499,.175,.025,st.fascia);
  mill.print.suppliedSign(denyrkUnit,a,b,-w*.37,y+1.098,-.176,.145);
}
