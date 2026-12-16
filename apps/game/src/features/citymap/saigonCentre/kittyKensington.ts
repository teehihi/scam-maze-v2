import { type Atelier, axis, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import { panel, type Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const kittyUnit='B1-05';
const grain=veneer(0xc4a37e);
const cream=paint(0xf0e5cf,Finish.enamel,.51);
const ivory=paint(0xf7ead6,Finish.honedTile,.63);
const sage=paint(0xb8c0ad,Finish.enamel,.55);
const eucalyptus=paint(0x657d70,Finish.slats,.56);
const blushed=paint(0xca9290,Finish.enamel,.62);
const mattePink=paint(0xe5c7be,Finish.stone,.66);
const navy=paint(0x263a4b,Finish.enamel,.51);
const brass=steel(0xb69456,.44);
const soft=light(0xffedca,1.31);
const greenLeaf=paint(0x6a886e,Finish.textile,.79);
const darkLeaf=paint(0x395b4c,Finish.textile,.77);
const pollen=paint(0xe9be75,Finish.textile,.74);
const ink=paint(0xb65f69,Finish.textile,.77);
const body=[0xe9d9b9,0x8eaaa0,0xc88e90,0x3b5062,0xe6c1a7,0x7c8c71];
const blossoms=[0xbb6471,0xe2a0a2,0xeedac6,0xe8b2a8,0xd38082,0xf1c0b3];

export function kittyScheme(s:Scheme):Scheme {
  return {...s,fascia:cream,logo:0x263a4b,trim:brass,lining:ivory,end:mattePink,
    floor:paint(0xdfd2bb,Finish.honedTile,.56),ceiling:ivory,cabinetry:eucalyptus,top:grain,backing:ivory,lamp:soft};
}

// Hand-dotted flowers are original low-relief geometry, not a real print
// or decal. The shallow marks follow the sewn outer fabric panel.
function bouquet(a:Atelier,b:Bay,u:number,y:number,v:number,r:number,tone:number) {
  const petal=paint(blossoms[tone%blossoms.length],Finish.textile,.76);
  for(let i=0;i<5;i++) {
    const ang=i*Math.PI*2/5;
    a.oval(...locate(b,u+Math.cos(ang)*r*.63,y+Math.sin(ang)*r*.63,v),
      r*.48,r*.52,.0025,petal,6,4);
  }
  a.oval(...locate(b,u,y,v-.002),r*.37,r*.37,.003,pollen,7,4);
  for(const sign of [-1,1]){
    const x=u+sign*r*.90, yy=y-r*.85;
    a.beam(locate(b,u,y-r*.1,v),locate(b,x,yy,v),.004,.004,darkLeaf);
    a.oval(...locate(b,x,yy,v-.001),r*.42,r*.24,.003,greenLeaf,7,4);
  }
}

function kittyBag(a:Atelier,style:number,kind:number) {
  const b=axis(0,0), canvas=paint(body[style],Finish.textile,.75);
  const straps=style%3===0?navy:style%2===0?blushed:eucalyptus;
  const satchel=kind===1,pouch=kind===2;
  const h=satchel?.247:pouch?.143:.307,w=satchel?.172:pouch?.139:.179;
  const d=satchel?.084:pouch?.051:.087;
  form(a,b,0,0,0,[
    [0,w*.82,d*.71],[.017,w,d*.89],[h*.42,w,d],[h*.86,w*1.04,d],[h,w*.95,d*.82],
  ],canvas,12,.40);
  const front=-d-.005;
  a.block(b,0,h*.54,front,w*1.64,h*.72,.013,canvas);
  for(const q of [-1,1])
    a.block(b,q*w*.822,h*.502,front-.006,.006,h*.680,.004,straps);
  a.block(b,0,pouch?h*.85:satchel?h*.70:h*.897,front-.010,w*1.64,.010,.005,straps);
  if(!pouch) {
    for(const q of [-1,1]){
      const v=q*d*.71;
      arc(a,b,0,h-.005,v,w*.58,satchel?.086:.145,.010,straps,11);
      for(const k of [-1,1]) a.block(b,k*w*.55,h-.006,v,.027,.077,.017,straps);
    }
    if(satchel){
      a.block(b,0,h*.66,front-.014,.074,.055,.011,straps);
      a.block(b,0,h*.605,front-.020,.063,.008,.007,brass);
    }
  } else {
    a.block(b,w*.646,h*.923,front-.005,.071,.008,.021,brass);
  }
  const yy=pouch?h*.59:h*.45;
  bouquet(a,b,-w*.438,yy,front-.010,pouch?.030:.039,style+1);
  bouquet(a,b,w*.426,yy+(pouch?-.018:.025),front-.010,pouch?.027:.036,style);
  if(!pouch && style%2===0) bouquet(a,b,0,yy-.071,front-.009,.027,style+3);
}

function heritageRow(a:Atelier,tone:number,typ:number) {
  // Two distinct silhouettes, alternate the wide floral tote with the
  // narrow satchel or the zip case rather than filling a shelf with clones.
  const left=axis(-.246,.012,-.095), right=axis(.235,-.010,.09);
  // Keep exact original meshes captured as one cached display kit.
  const place=(at:Bay,style:number,k:number) => {
    const skin=paint(body[style],Finish.textile,.76);
    const w=k===2?.135:.170, h=k===2?.15:.275, d=k===2?.06:.088;
    form(a,at,0,0,0,[[0,w*.82,d*.71],[.013,w,d*.9],[h*.88,w,d],[h,w*.92,d*.81]],skin,12,.44);
    a.block(at,0,h*.51,-d-.004,w*1.60,h*.74,.009,skin);
    if(k!==2) for(const v of [-d*.58,d*.58]) arc(a,at,0,h-.010,v,w*.54,k===0?.113:.072,.008,navy,10);
    if(k===1) a.block(at,0,h*.71,-d-.012,.060,.043,.014,brass);
    if(k===2) a.block(at,0,h*.88,-d-.011,w*1.6,.009,.008,navy);
    bouquet(a,at,-w*.376,h*.47,-d-.011,k===2?.027:.039,style);
    bouquet(a,at,w*.398,h*.56,-d-.011,k===2?.028:.033,style+2);
  };
  place(left,tone,typ);
  place(right,(tone+2)%body.length,(typ+1)%3);
}

function bags(c:Joinery,b:Bay,u:number,y:number,v:number,n:number,typ:number,w:number) {
  const tone=n%body.length;
  c.put(`KITTY KENSINGTON floral shelf ${tone}/${typ}`,a=>heritageRow(a,tone,typ),b,u,y,v,Math.min(w,1),1,.91);
}

function decorativeEdge(a:Atelier,b:Bay,x:number,y:number,v:number,w:number) {
  a.block(b,x,y,v,w,.025,.027,brass);
  for(let j=-3;j<=3;j++) {
    const xx=x+j*w*.102;
    a.block(b,xx,y-.044,v,.012,.017,.018,j%2?ink:greenLeaf);
  }
}

/** The original six wall fitted envelopes keep their back/end and island
 * clearances. Three previous portrait slots become signature floral displays. */
export function kittyWall(c:Joinery,item:Item) {
  const {a,y,s,soffit,mill}=c,{b,depth:d,number}=item,w=b.width;
  const h=Math.min(3.014,soffit-y-.55),n=Math.max(1,Math.round(w/1.58)),pitch=w/n;
  const back=d*.5-.084;
  a.block(b,0,y+h*.5,d*.5-.034,w,h,.067,ivory);
  a.block(b,0,y+.194,.028,w,.351,d-.053,eucalyptus);
  a.block(b,0,y+.373,0,w,.039,d-.018,grain);
  a.block(b,0,y+h-.076,0,w,.142,d-.035,cream);
  a.block(b,0,y+h-.165,-d*.329,w-.073,.022,.043,soft);
  for(let col=0;col<n;col++){
    const x=(col-(n-1)*.5)*pitch, p=panel(b,x,0,pitch-.084);
    const render=(number+col+s.variant)%5===1;
    const frame=number===0||number===4?sage:mattePink;
    a.block(p,0,y+h*.504,back-.012,p.width,h-.535,.024,frame);
    for(const side of [-1,1]) a.block(p,side*(p.width*.464),y+h*.485,back-.048,.024,h-.578,.032,brass);
    const top=y+h-.411,v=back-.062;
    a.block(p,0,top,v,p.width-.123,.303,.029,render?cream:ivory);
    if(render) mill.print.suppliedSign(kittyUnit,a,p,0,top,v-.018,Math.min(.234,(p.width-.171)/3));
    else mill.print.sign(a,p,0,top,v-.018,p.width-.189,.096,['TÚI VẢI','PHỤ KIỆN','TÚI ĐEO CHÉO'][(number+col)%3],0x324b43,1,.14);
    if(render){
      const yy=y+.968;
      const ar=p.width*.494;
      for (const side of [-1,1]) a.block(p,side*(ar-.069),yy+.414,back-.070,.023,1.009,.027,brass);
      arc(a,p,0,yy+.918,back-.072,ar-.069,.337,.014,brass,18);
      a.block(p,0,yy-.037,-.026,p.width-.104,.074,d-.19,grain);
      decorativeEdge(a,p,0,yy-.06,-d*.306,p.width-.155);
      c.put(`KITTY KENSINGTON floral hero ${number}`,kit=>kittyBag(kit,number%body.length,number%2),p,0,yy,-.045,1.32,1.31,1.12);
      bags(c,p,0,y+.413,-.043,number+col,(number+col)%3,p.width-.244);
    } else {
      for(let k=0;k<3;k++) {
        const yy=y+.494+k*.637;
        a.block(p,0,yy-.029,-.013,p.width-.115,.063,d-.167,grain);
        decorativeEdge(a,p,0,yy-.055,-d*.297,p.width-.164);
        bags(c,p,0,yy+.004,-.023,number+col+k,(number+col+k)%3,p.width-.135);
      }
    }
  }
}

export function kittyPlinth(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const h=.782, face=-(d-.067)*.5-.006;
  a.block(b,0,y+.080,0,w-.107,.133,d-.079,navy);
  a.block(b,0,y+.415,0,w-.041,.643,d-.067,eucalyptus);
  a.block(b,0,y+h-.029,0,w,.059,d,grain);
  a.block(b,0,y+.393,face,w*.733,.258,.022,ivory);
  mill.print.suppliedSign(kittyUnit,a,b,0,y+.393,face-.015,Math.min(.177,w*.184));
  for(const side of [-1,1]) {
    const u=side*w*.238, lift=side<0?.137:.074;
    a.block(b,u,y+h+lift*.5,-.035,.366,lift,.300,side<0?blushed:cream);
    c.put(`KITTY KENSINGTON window ${number}/${side}`,kit=>kittyBag(kit,(number+(side>0?1:3))%body.length,side>0?1:0),
      b,u,y+h+lift,-.037, .89,.92,.86, side*.19);
  }
}

export function kittyCheckout(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  const v=-(d-.025)*.5;
  a.block(b,0,y+.520,v-.003,w*.81,.366,.021,ivory);
  mill.print.suppliedSign(kittyUnit,a,b,0,y+.520,v-.018,Math.min(.275,w*.186));
  const u=-w*.37;
  a.block(b,u,y+1.091,-.159,.377,.162,.027,cream);
  mill.print.suppliedSign(kittyUnit,a,b,u,y+1.091,-.178,.111);
}
