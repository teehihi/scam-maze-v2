import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const loomfiveUnit='B1-20';
const root=axis(0,0);
const moss=paint(0x314739,Finish.enamel,.62);
const spruce=paint(0x5e7666,Finish.enamel,.60);
const limewash=paint(0xe8dec7,Finish.honedTile,.74);
const canvas=paint(0xdacfb5,Finish.textile,.85);
const pine=veneer(0xb29867);
const metal=steel(0x968a70,.65);
const lamp=light(0xf3eddb,1.31);
const colors=[0x9a9875,0xbf947f,0x536966,0xcab697,0x6a7365,0x765d5a];
const hems=[0xcfbd85,0xd2a89b,0x839c8d,0xdbcaad,0xab9c75,0xad8981];

export function loomfiveScheme(s:Scheme):Scheme{
  return {...s,fascia:moss,trim:metal,lining:limewash,end:pine,backing:spruce,
    floor:limewash,cabinetry:moss,top:pine,lamp,ceiling:limewash,style:3,logo:0xf5efdd,fabric:canvas,swatch:colors};
}

// Textile day bags use different volumes and seam systems: twin loop tote,
// padded crescent and gathered canvas bucket. No branded product geometry,
// exterior illustration or hardware is copied from the reference maker.
export function loomfiveBag(a:Atelier,kind:number,tone:number){
  const body=paint(colors[tone%colors.length],Finish.textile,.86);
  const seam=paint(hems[tone%hems.length],Finish.textile,.76);
  const pocket=paint(colors[(tone+3)%colors.length],Finish.fabric,.74);
  const r=[.187,.185,.131][kind],d=[.078,.067,.082][kind],h=[.202,.150,.227][kind];
  if(kind===2){
    form(a,root,0,0,0,[[0,r*.68,d*.68],[.016,r*.92,d*.93],
      [h*.48,r,d],[h*.82,r*.89,d*.79],[h*.91,r*.74,d*.68],[h,r*.80,d*.66]],body,20,.86);
    a.round(0,h*.978,0,d*.62,.008,moss,14,.016);
    for(let j=0;j<12;j++) {
      const p=j*Math.PI/6;
      const [x,z]=[Math.cos(p)*r,Math.sin(p)*d];
      a.tube([x*.97,h*.44,z*.98],[x*.74,h*.912,z*.69],.0037,seam,6);
      a.tube([x*.74,h*.912,z*.69],[x*.80,h*.997,z*.66],.0037,seam,6);
    }
    for(const k of [-1,1]){
      a.tube([k*r*.202,h*.894,-d*.73],[k*r*.36,h*.613,-d*.88],.006,seam,7);
      a.tube([k*r*.36,h*.613,-d*.88],[k*r*.30,h*.548,-d*.96],.006,seam,7);
    }
  }else{
    form(a,root,0,0,0,[[0,r*(kind===1?.63:.77),d*.75],[.021,r*.91,d*.95],
      [h*.42,r,d],[h*.83,r*.962,d*.91],[h,r*.885,d*.78]],body,18,kind===1?.74:.41);
    if(kind===0){
      a.block(root,0,h*.503,-d*.928,r*1.32,h*.53,.019,pocket);
      a.block(root,0,h*.754,-d*1.04,r*1.34,.011,.012,seam);
      for(const k of [-1,1]){
        a.block(root,k*r*.602,h*.56,-d*1.034,.018,h*.72,.009,seam);
        for(let j=0;j<4;j++) a.box(k*r*.60,h*.419+j*.012,-d*1.097,.009,.004,.002,canvas);
      }
    }else{
      for(let j=-3;j<=3;j++){
        const u=j*r*.237;
        const f=Math.sqrt(1-(u/r)**2);
        a.tube([u,.047,-d*.934*f],[u*.96,h*.644,-d*1.025*f],.0032,seam,6);
        a.tube([u*.96,h*.644,-d*1.025*f],[u*.89,h*.876,-d*.899*f],.0032,seam,6);
      }
      a.block(root,0,h*.905,-d*.788,r*1.16,.008,.011,metal);
      a.block(root,r*.48,h*.892,-d*.901,.025,.008,.021,pocket);
    }
  }
  const hz=kind===0?.102:kind===1?.157:.122;
  const spread=r*(kind===0?.61:kind===1?.905:.78);
  for(const plane of (kind===0?[-d*.47,d*.47]:[d*.18])){
    const pt=(j:number):[number,number,number]=>{
      const t=j*Math.PI/14;
      return [Math.cos(t)*spread,h*.89+Math.sin(t)*hz,plane+Math.sin(t)*.016];
    };
    for(let j=0;j<14;j++) a.beam(pt(j),pt(j+1),kind===1?.028:.020,.011,kind===0?seam:body);
    for(const k of [-1,1])a.block(root,k*spread,h*.83,plane,.034,.041,.014,seam);
  }
  a.block(root,kind===1?r*.42:0,.058,-d*.995,.044,.017,.005,canvas);
}

export function loomfiveCabinet(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const top=1.255, count=Math.max(3,Math.floor((w-.12)/.73)), pitch=(w-.14)/count;
  a.block(b,0,y+.121,0,w-.061,.197,d-.062,moss);
  a.block(b,0,y+.614,0,w-.039,1.228,.062,spruce);
  for(const k of [-1,1]) {
    a.block(b,k*(w/2-.034),y+top*.5,0,.064,top,d,pine);
    const face=rotated(b,0,k*d*.248,w,k>0?Math.PI:0);
    for(let j=0;j<3;j++){
      const h=y+.235+j*.333;
      a.block(face,0,h-.020,0,w-.111,.040,d*.456,pine);
      a.block(face,0,h-.044,-d*.214,w-.137,.013,.025,moss);
      if(j>0)a.block(face,0,h-.038,-d*.218,w-.162,.010,.009,lamp);
      for(let q=0;q<count;q++){
        const u=(q-(count-1)*.5)*pitch;
        const kind=(j+q+n+(k===1?1:0))%3,tone=(j*2+q+n+k+colors.length)%colors.length;
        const scale=kind===1?1.04:kind===2?.866:.94;
        a.block(face,u,h+.009,0,pitch*.90,.018,d*.365,canvas);
        const turn=((q+j+n)%3-1)*.21;
        c.put('LOOMFIVE textile '+kind+' '+tone,kit=>loomfiveBag(kit,kind,tone),face,u,h+.018,0,
          scale,scale,scale,turn);
      }
    }
    const h=y+1.203, z=-d*.236;
    a.block(face,0,h,z+.014,1.98,.102,.023,moss);
    mill.print.suppliedSign(loomfiveUnit,a,face,0,h,z,.096);
  }
  a.block(b,0,y+top,0,w,.055,d,pine);
}
