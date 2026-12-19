import { mallCampaign } from './campaignArtwork';
import * as T from 'three';
import { Atelier, axis, black, brass, Finish, glass, light, locate, nickel, paint, place, steel, yawOf, type Skin } from './atelier';
import { panel, point, side } from './geometry';
import type { CentreMotion } from './motion';
import { LIFTS, BANK_HALF, CAB_DEPTH, COMB, GROUND, LANE, LEVELS, LINE_SPEED, nearestDeck, type Deck, type Flight } from './plan';
import { liftIndex } from './concourse';
import { landing, returnWheel, sidePanel, stepEdges, undercarriage } from './l1/escalators';
import { liftLobby } from './l1/lifts';
import { balustrade } from './structure';
import type { Mill } from './studio';

const skirting=steel(0x6e7476,.29);
const clean=steel(0xd0c9b9,.34);
const blackRubber=(direction:number)=>paint(0x191819,Finish.handrail,.32,direction>0?1:0);
const yellow=paint(0xffc72e,Finish.enamel,.51,.1,.18);
const led=light(0xf3f8ff,2.75);

export function truss(a:Atelier,f:Flight,mill:Mill) {
  const {bank,half,length,deck}=f;
  const stops=[0,COMB,length-COMB,length];
  const at=(s:number,dy:number,v:number)=>{
    const [u,h]=f.at(s);
    return locate(bank,u,h+dy,v);
  };
  const incline=(v:number,dy:number,w:number,h:number,skin:Skin)=>{
    for(let j=1;j<stops.length;j++)a.beam(at(stops[j-1],dy,v),at(stops[j],dy,v),w,h,skin,stops[j-1]);
  };
  incline(0,-.496,2*BANK_HALF,.571,skirting);
  incline(0,-.804,2*BANK_HALF-.28,.068,clean);
  const frosted=deck===GROUND
    ? paint(0x94b6b4,Finish.railGlass,.139,.08,.253)
    : glass(0x93afb3,.46);
  if(deck===GROUND)undercarriage(a,f);
  for(const s of [-1,1]) {
    const v=s*LANE;
    incline(v,-.217,1.25,.19,0x333439);
    incline(v,-.857,.075,.048,light(0xffefd0,1.31));
    for(const sign of [-1,1]){
      const z=v+sign*.654;
      incline(z,-.073,.18,.387,skirting);
      incline(z,.146,.174,.063,nickel);
      incline(z-sign*.055,.189,.022,.032,led);
      incline(z,1.022,.068,.05,nickel);
      incline(z,1.074,.105,.072,blackRubber(-s));
      for(let j=1;j<stops.length;j++){
        const l=stops[j-1],r=stops[j],n=Math.ceil((r-l)/1.94),gap=(r-l)/n;
        for(let k=0;k<n;k++){
          const a0=l+k*gap,a1=a0+gap-.008;
          a.quad(at(a0,.16,z),at(a1,.16,z),at(a1,1.024,z),at(a0,1.024,z),frosted);
          a.beam(at(a0,.175,z),at(a0,1.03,z),.015,.023,nickel);
          if(k===0&&j!==2){
            const [x,h]=f.at(a0+gap*.45);
            for(let m=0;m<3;m++){
              const [px,pz]=point(bank,x+(m-1)*.126,z);
              a.oval(px,h+.766,pz,.049,.049,.012,m===1?0x657595:0x984138,8,4,yawOf(bank));
            }
          }
        }
      }
      if(deck===GROUND)sidePanel(a,f,s,sign,z);
      // Rounded return with a glass cheek and a black running surface.
      for(const end of [-1,1]) {
        const pos=end<0?0:length;
        const l1=(end<0?deck.y:deck.nextY)===GROUND.y;
        if(l1)returnWheel(a,f,end,z,frosted);
        else {
          const arc=(j:number)=>at(pos+end*.431*Math.sin(j*Math.PI/12),.63+.443*Math.cos(j*Math.PI/12),z);
          const centre=at(pos,.63,z);
          for(let j=0;j<12;j++){
            a.tube(arc(j),arc(j+1),.05,0x222124,6,.05,false);
            a.quad(centre,arc(j),arc(j+1),centre,frosted);
          }
        }
        const [u,h]=f.at(pos);
        a.block(bank,u+end*.16,h+.087,z,.55,.17,.166,black);
        a.block(bank,u+end*.431,h+.119,z,.042,.057,.137,led);
      }
    }
    // Comb, guide light, tread warning stripe and dark textured entrance mat.
    for(const end of [-1,1]){
      const y=end<0?deck.y:deck.nextY;
      a.block(bank,end*(half-.082),y-.015,v,.59,.064,1.205,clean);
      a.block(bank,end*(half-.34),y+.024,v,.061,.019,1.145,yellow);
      if(y===GROUND.y)landing(a,f,end,s,end===s);
      else a.rug(bank,end*(half+.64),y+.011,v,.88,1.698,paint(0x484441,Finish.carpet,.87));
      // Direction marks are on the original rubber mats. In the bank
      // frame the negative lane goes up and the positive lane goes down.
      const enter=end===s;
      const arrow=light(enter?0x3fde92:0xf93e2b,1.58);
      a.block(bank,end*(half+.38),y+.128,v+s*.65,.091,.041,.061,arrow);
      if(enter){
        for(const k of [-1,1]){
          const tip=end*(half+.63+k*.137);
          for(const j of [-1,1])a.beam(
            locate(bank,tip,y+.017,v),
            locate(bank,tip+end*.139,y+.017,v+j*.192),.057,.006,arrow);
        }
      }else{
        a.rug(bank,end*(half+.627),y+.019,v,.091,.403,arrow);
        const [px,pz]=point(bank,end*(half+.627),v);
        for(let j=0;j<20;j++){
          const ring=(q:number)=>[px+.28*Math.sin(q*Math.PI/10),y+.018,pz+.28*Math.cos(q*Math.PI/10)] as [number,number,number];
          a.beam(ring(j),ring(j+1),.039,.006,arrow);
        }
      }
    }
    // The upper gallery edge is present even on the final landing.
    balustrade(a,panel(bank,-.4,s*(BANK_HALF-.037),bank.width-.8),deck.nextY);
  }
  for(const end of [-1,1]){
    // A narrow destination sign on the shared glass return occupies only
    // the divider between the two existing lanes.
    const u=end*(half-.092),y=end<0?deck.y:deck.nextY;
    const post=side(point(bank,u,-end*.176),point(bank,u,end*.176));
    a.block(post,0,y+.638,.069,.393,.058,.084,nickel);
    a.block(post,0,y+.889,.052,.043,.565,.048,nickel);
    a.block(post,0,y+1.347,0,.352,.397,.053,black);
    a.block(post,0,y+1.347,-.029,.332,.379,.012,0x12332d);
    const target=end<0?LEVELS[deck.index+1]:deck;
    mill.print.sign(a,post,0,y+1.293,-.039,.298,.169,target.label,0xffefd2,3,1.21);
    for(const k of [-1,1]){
      a.beam(locate(post,0,y+1.456-end*.038,-.042),locate(post,k*.074,y+1.456+end*.028,-.042),.022,.019,light(0x81f0a5,1.31));
    }
  }
  if(!bank.links.includes(deck.index+1)){
    const back=side(point(bank,-half,-BANK_HALF),point(bank,-half,BANK_HALF));
    balustrade(a,back,deck.nextY);
  }
  if(bank.name==='west'||bank.name==='department'){
    const bankWall=panel(bank,0,BANK_HALF-.012,bank.width);
    a.block(bankWall,0,deck.y+f.rise/2,0,bank.width,f.rise,.115,paint(0xd3be9e,Finish.stone,.29));
    for(let i=0;i<10;i++){
      const u=(i-4.5)*bank.width/10;
      a.block(bankWall,u,deck.y+f.rise/2,-.069,.065,f.rise,.041,light(0xffe5bc,2.5));
      a.block(bankWall,u+.042,deck.y+f.rise/2,-.057,.017,f.rise,.032,brass);
    }
    const b=side(point(bank,-half-.09,BANK_HALF+.055),point(bank,-half-.09,BANK_HALF-.095));
    a.block(b,0,deck.y+1.78,0,.58,3.56,.177,black);
    mill.print.poster(a,b,0,deck.y+2.3,-.093,.513,1.217,deck.index,true,true,mallCampaign);
  }
}

/** Each tread uses the same arc-length law as the rider. Hide the wrap
 * between the two comb plates and send only matrices to the GPU. */
export function movingStairs(parent:T.Object3D,mill:Mill,f:Flight) {
  const a=new Atelier(),count=Math.ceil(f.length/.401),pitch=f.length/count;
  const metal=paint(0x494947,Finish.tread,.57,.48);
  a.box(0,-.115,0,pitch+.012,.219,1.134,metal);
  if(f.deck===GROUND)stepEdges(a,pitch);
  a.rug(axis(0,0),-pitch/2+.014,.001,0,.027,1.125,yellow);
  for(const s of [-1,1])a.rug(axis(0,0),0,.001,s*.546,pitch,.031,yellow);
  // Carry the flush safety strip around the leading edge. At eye
  // height the narrow horizontal tread is hidden by the next step.
  a.face(axis(-pitch/2-.009,0,Math.PI/2),0,-.013,0,1.121,.024,yellow);
  const name=f.bank.name+' '+f.deck.label+' risers';
  const group=a.emit(parent,mill.floor(f.deck),name,Array.from({length:2*count},()=>new T.Matrix4()));
  const mesh=group.children[0] as T.InstancedMesh;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(f.bank.x,f.deck.y+f.rise/2,f.bank.z),Math.hypot(f.half,f.rise/2)+2);
  const mat=new T.Matrix4().makeRotationY(yawOf(f.bank));
  return (time:number)=>{
    let i=0;
    const phase=time*LINE_SPEED%pitch;
    for(const s of [-1,1])for(let j=0;j<count;j++){
      const [u,h]=f.at((pitch*j+pitch*.5+f.length-s*phase)%f.length);
      const [x,z]=point(f.bank,u,s*LANE);
      mesh.setMatrixAt(i++,mat.setPosition(x,h,z));
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

type Car=CentreMotion['cars'][number];
const cabWall=steel(0xb19f87,.35),doors=steel(0xb3aea5,.34);
const stone=paint(0xc8bba4,Finish.stone,.36);
export function shaft(a:Atelier,deck:Deck,car:Car,mill:Mill) {
  const b=car.bay,h=deck.nextY-deck.y,y=deck.y,w=b.width/2;
  for(const s of [-1,1]){
    a.block(b,s*(w-.08),y+h/2,CAB_DEPTH/2,.16,h,CAB_DEPTH,stone);
    a.block(b,s*1.58,y+h/2,.084,1.044,h,.184,stone);
    a.block(b,s*1.079,y+1.37,-.029,.122,2.74,.222,nickel);
    a.block(b,s*(w-.188),y+h/2,-.036,.097,h,.077,light(0xffe7bf,1.74));
    a.block(b,s*1.482,y+.087,-.042,.83,.175,.082,black);
  }
  a.block(b,0,y+h/2,CAB_DEPTH-.066,b.width,h,.134,cabWall);
  a.block(b,0,y+(h+2.64)/2,.072,2.18,h-2.64,.18,stone);
  a.block(b,0,y+2.683,-.01,2.27,.105,.226,nickel);
  a.block(b,0,y+2.963,-.037,.656,.282,.107,black);
  a.block(b,0,y-.026,.12,2.131,.052,.43,nickel);
  a.block(b,1.493,y+1.144,-.038,.288,.765,.103,black);
  if(deck===GROUND)liftLobby(a,b);
  else for(const s of [-1,1])a.block(b,1.49,y+1.15+s*.108,-.111,.135,.123,.059,s>0?led:brass);
  mill.print.sign(a,b,0,y+3.42,-.047,1.32,.27,(LIFTS.indexOf(b)===0?'A':'B')+'  /  LIFT',0x372f2a,0,.22);
  liftIndex(a,b,deck,mill);
}
export function cabin(parent:T.Object3D,mill:Mill,car:Car) {
  const b=car.bay,lift=car.lift;
  const a=new Atelier(),skin=mill.floor(LEVELS[2]);
  const mid=CAB_DEPTH/2,depth=CAB_DEPTH-.26,inner=b.width/2-.2;
  a.block(b,0,-.062,mid,inner*2,.124,depth,paint(0xb6aa9b,Finish.granite,.31));
  a.block(b,0,2.726,mid,inner*2,.092,depth,cabWall);
  a.block(b,0,2.672,mid,inner*2-.55,.023,depth-.48,light(0xffedcf,1.28));
  a.block(b,0,1.324,CAB_DEPTH-.174,inner*2,2.7,.09,steel(0xdecbaa,.17));
  for(const s of [-1,1]){
    a.block(b,s*inner,1.321,mid,.091,2.69,depth,cabWall);
    a.block(b,s*1.46,1.338,.205,.889,2.69,.068,cabWall);
    a.tube(locate(b,s*(inner-.11),.976,.45),locate(b,s*(inner-.11),.976,CAB_DEPTH-.43),.033,nickel,10);
    for(const z of [.42,CAB_DEPTH-.52])a.block(b,s*(inner-.051),1.38,z,.012,2.52,.087,led);
  }
  a.block(b,1.49,1.352,.245,.375,1.23,.075,black);
  for(const [i,d] of LEVELS.entries()){
    const y=.943+.141*i;
    a.block(b,1.415,y,.297,.092,.092,.049,nickel);
    mill.print.sign(a,b,1.573,y,.305,.157,.093,d.label,0xfffbdd,3,1.18,true);
  }
  const cab=a.emit(parent,skin,'passenger cabin');
  const leaf=new Atelier();
  leaf.box(0,1.314,0,1.025,2.628,.056,doors);
  leaf.box(0,.154,0,1.018,.103,.066,skirting);
  leaf.box(0,1.318,0,.013,2.56,.063,clean);
  const carPanel=leaf.emit(parent,skin,'landing leaves',Array.from({length:2*(LEVELS.length+1)},()=>new T.Matrix4()));
  const mesh=carPanel.children[0] as T.InstancedMesh;
  mesh.frustumCulled=false;
  const screens=LEVELS.map(d=>{
    const display=new Atelier();
    mill.print.sign(display,axis(0,0),0,0,0,.48,.244,d.label,0xdbfcff,3,1.43);
    const g=display.emit(parent,skin,'car position '+d.label,LEVELS.map(level=>place(point(b,0,-.12),level.y+2.967,yawOf(b))));
    g.visible=false;
    return g;
  });
  let prev='',display=-1;
  return ()=>{
    const actual=nearestDeck(lift.y).index;
    if(display!==actual){
      if(display>=0)screens[display].visible=false;
      display=actual;screens[actual].visible=true;
    }
    const key=lift.y+' '+lift.door;
    if(key===prev)return;
    cab.position.y=lift.y;
    let i=0;
    for(const level of [...LEVELS,null])for(const s of [-1,1]){
      const amount=!level||Math.abs(lift.y-level.y)<.025?lift.door:0;
      const pos=point(b,s*(.516+amount*.975),level ? .036 : .137);
      mesh.setMatrixAt(i++,place(pos,level?.y??lift.y,yawOf(b)));
    }
    mesh.instanceMatrix.needsUpdate=true;
    prev=key;
  };
}
