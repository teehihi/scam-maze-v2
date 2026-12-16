import { axis, Finish, glass, light, paint, steel, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import type { Scheme } from './shopStyles';

export const tamotrekUnit='L3-23';
const local=axis(0,0);
const ink=paint(0x203641,Finish.enamel,.47), petrol=paint(0x325766,Finish.enamel,.41);
const coral=paint(0xce6857,Finish.enamel,.44), ivory=paint(0xf0e5d0,Finish.stone,.59);
const deck=paint(0xb3b6ae,Finish.enamel,.72), asphalt=paint(0x666b70,Finish.stone,.82);
const pewter=steel(0xa6aeb0,.47), charcoal=paint(0x343941,Finish.enamel,.55);
const tyre=paint(0x282a2d,Finish.enamel,.84), windshield=paint(0x354853,Finish.enamel,.24,.45);
const lowIron=glass(0xbac9c9,.085), signal=light(0xff8c60,.28), lamp=light(0xffeddd,1.1);
const color=[0xc16554,0xe7ca84,0x738797,0x789c8c,0xd5cbbc,0x695a69].map(rgb=>paint(rgb,Finish.enamel,.39,.46));

export function tamotrekScheme(s:Scheme):Scheme {
  return {...s,fascia:ink,logo:0xf3e9d6,trim:pewter,lining:ivory,end:petrol,
    cabinetry:petrol,backing:ink,top:deck,lamp};
}

type Section = readonly [x:number,base:number,mid:number,roof:number,half:number,topHalf:number];
const sections:ReadonlyArray<ReadonlyArray<Section>>=[
  // City hatch, fastback and upright utility van intentionally use different cabs/wheelbases.
  [[-.245,.051,.104,.112,.102,.079],[-.194,.045,.118,.139,.123,.103],
   [-.093,.045,.134,.204,.124,.099],[.076,.045,.134,.217,.123,.098],
   [.171,.045,.126,.191,.118,.093],[.233,.050,.111,.126,.090,.067]],
  [[-.273,.041,.1,.105,.089,.070],[-.206,.039,.106,.122,.12,.096],
   [-.08,.039,.108,.177,.124,.088],[.051,.039,.112,.181,.125,.086],
   [.177,.041,.111,.132,.123,.094],[.262,.051,.108,.112,.088,.069]],
  [[-.241,.054,.113,.116,.085,.074],[-.188,.05,.133,.146,.115,.095],
   [-.108,.05,.136,.232,.121,.108],[.067,.05,.137,.248,.122,.106],
   [.196,.05,.136,.242,.121,.105],[.242,.055,.128,.209,.101,.091]],
];
function shellRow(p:Section):V3[]{
  const [x,base,mid,roof,half,top]=p;
  return [[x,base,-half*.87],[x,mid,-half],[x,roof,-top],
    [x,roof,top],[x,mid,half],[x,base,half*.87]];
}
export function tamotrekVehicle(a:Atelier,type:number,tone:number){
  const rings=sections[type%3].map(shellRow), finish=color[tone%color.length],
    wheels=[[-.155,.151],[-.177,.163],[-.151,.164]][type%3], radius=type%3===2?.052:.046;
  for(let x=0;x<rings.length-1;x++){
    const r=rings[x],s=rings[x+1];
    for(let m=0;m<6;m++){
      const next=(m+1)%6, glazing=m===1||m===3;
      const glassBand=glazing&&x===1;
      a.quad(r[m],r[next],s[next],s[m],glassBand?windshield:finish);
      // Profile window inset follows the roof and beltline, rather than a flat black block.
      if(glazing&&x>=2&&x<=3){
        const side=(m===1?-1:1), top=m===1?m+1:m, base=m===1?m:m+1;
        const p=(l:V3,h:V3,t:number,dx:number):V3=>[l[0]+dx,l[1]+(h[1]-l[1])*t,l[2]+(h[2]-l[2])*t+side*.0017];
        const w=[p(r[base],r[top],.13,.009),p(r[base],r[top],.84,.009),
          p(s[base],s[top],.84,-.009),p(s[base],s[top],.13,-.009)] as const;
        if(side<0)a.quad(w[0],w[1],w[2],w[3],windshield);
        else a.quad(w[3],w[2],w[1],w[0],windshield);
      }
    }
  }
  for(const [ring,dir] of [[rings[0],-1],[rings[rings.length-1],1]] as const) {
    const center:V3=[ring[0][0],(ring[0][1]+ring[2][1])*.5,0];
    for(let j=0;j<6;j++) {
      const next=(j+1)%6;
      if(dir<0)a.quad(ring[next],ring[j],center,center,finish);
      else a.quad(ring[j],ring[next],center,center,finish);
    }
    a.block(local,center[0]+dir*.004,.063,0,.018,.019,.159,charcoal);
    for(const k of [-1,1])a.block(local,center[0]+dir*.009,.088,k*.062,.011,.017,.039,dir<0?ivory:signal);
  }
  for(const x of wheels)for(const k of [-1,1]){
    a.tube([x,radius,k*.095],[x,radius,k*.128],radius,tyre,12);
    a.tube([x,radius,k*.126],[x,radius,k*.133],radius*.61,pewter,10);
    a.tube([x,radius,k*.132],[x,radius,k*.136],radius*.25,charcoal,8);
  }
}

function collectorBox(a:Atelier,tone:number){
  const trim=color[tone%color.length];
  a.block(local,0,.101,0,.365,.202,.184,ivory);
  a.block(local,0,.098,-.098,.314,.135,.016,ink);
  // Printed car silhouette and catalogue bars, not a real brand packaging copy.
  a.block(local,0,.089,-.108,.213,.028,.009,trim);
  a.block(local,-.016,.111,-.109,.096,.032,.009,trim);
  for(const k of [-1,1])a.tube([k*.068,.071,-.108],[k*.068,.071,-.117],.016,charcoal,8);
  a.block(local,0,.026,-.101,.308,.021,.011,tone%2?petrol:coral);
  for(let j=0;j<3+(tone%3);j++)a.block(local,.088+j*.012,.163,-.102,.005,.022,.010,pewter);
}

function modelCabinet(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const section=Math.floor(number/2), hero=section===2||section===3;
  const base=y+1.129;
  a.block(b,0,y+.102,0,w-.133,.184,d-.094,ink);
  a.block(b,0,y+.555,0,w-.118,.898,.053,petrol);
  for(const side of [-1,1]){
    a.block(b,side*(w*.5-.058),y+.630,0,.073,.904,d-.036,petrol);
    a.block(b,side*(w*.5-.058),y+.628,-d*.5+.013,.043,.89,.016,pewter);
    const face=rotated(b,0,side*d*.253,w,side>0?Math.PI:0);
    for(let row=0;row<2;row++){
      const h=y+.233+row*.445;
      a.block(face,0,h-.022,0,w-.156,.044,d*.466,deck);
      a.block(face,0,h-.016,-d*.222,w-.173,.018,.024,row===0?petrol:pewter);
      const count=row===0?6:5;
      for(let j=0;j<count;j++){
        const u=(j-(count-1)*.5)*(w-.235)/count, tone=(j+section+row+(side>0?2:0))%color.length;
        // Re-use a small palette of asset keys so all 12 cases reuse the same meshes.
        c.put('TAMOTREK carton '+tone,p=>collectorBox(p,tone),face,u,h,0,1,1,1,((j+row)%3-1)*.15);
      }
    }
    a.block(face,0,base-.074,-d*.222,w-.19,.019,.031,lamp);
    // Only aisle-visible faces of center pairs need the existing cabinet maker plate.
    if(hero&&(side>0)===(number%2===1)){
      const rail=rotated(b,0,side*(d*.5-.014),w,side>0?Math.PI:0);
      a.block(rail,0,base-.17,.022,1.05,.276,.047,ink);
      mill.print.suppliedSign(tamotrekUnit,a,rail,0,base-.17,-.004,.23);
    }
  }
  a.block(b,0,base-.022,0,w-.024,.044,d-.032,deck);
  a.block(b,0,base+.016,0,w-.224,.032,.552,asphalt);
  for(let j=0;j<7;j++)a.block(b,(j-3)*(w-.24)/7,base+.034,0,.144,.004,.019,ivory);
  for(const k of [-1,1])a.block(b,0,base+.035,k*.258,w-.229,.007,.017,coral);
  for(let j=0;j<4;j++){
    const u=(j-1.5)*(w-.28)/4, type=section%3, tone=(j*2+section+number%2)%color.length;
    const aim=number%2?-1:1;
    c.put('TAMOTREK die-cast '+type+' '+tone,p=>tamotrekVehicle(p,type,tone),
      b,u,base+.036,(j%2===0?.108:-.108)*aim,1,1,1,aim*(j%2===0?.244:-.176));
  }
  if(hero){
    // Two thin low-iron shields, entirely above the already fitted casework.
    for(const k of [-1,1])a.block(b,0,base+.179,k*.317,w-.243,.279,.011,lowIron);
    for(const k of [-1,1])a.block(b,k*(w*.5-.126),base+.179,0,.012,.279,.646,lowIron);
  }
}

function showroomDivider(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i;
  a.block(b,0,y+1.07,0,b.width,2.14,d,ink);
  for(const side of [-1,1]){
    const face=rotated(b,0,side*(d*.5-.012),b.width,side>0?Math.PI:0);
    for(const h of [.26,.35,1.91])a.block(face,0,y+h,-.006,b.width-.124,.024,.015,h===.35?coral:pewter);
    a.block(face,0,y+1.30,-.003,b.width-.208,1.04,.016,petrol);
    mill.print.suppliedSign(tamotrekUnit,a,face,0,y+1.31,-.018,.65);
    for(let j=0;j<13;j++)a.block(face,(j-6)*.229,y+.63,-.005,.008,j%3===0?.19:.105,.016,pewter);
  }
}

export function tamotrekItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==tamotrekUnit)return false;
  if(i.kind==='cabinet'){modelCabinet(c,i);return true;}
  if(i.kind==='screen'){showroomDivider(c,i);return true;}
  return false;
}
