import * as T from 'three';
import { difference } from 'polygon-clipping';
import { exposedRail } from './gardenPlan';
import { form } from './forms';
import { supportFinish } from './l1/pillars';
import { lightwellTrim } from './l1/lightwell';
import { landingRail } from './l1/landings';
import { adjustable, airReturn, downlight, inspection, lightSlot } from './l1/luminaires';
import { Atelier, axis, brass, clear, Finish, glass, light, locate, nickel, paint, porcelain, steel, type Skin } from './atelier';
import { borderDistance, includes, panel, point, sides, type Bay, type Ring } from './geometry';
import { ATRIUM, BANKS, cuts, ENTRANCES, GROUND, LEVELS, LIFTS, PAVING_Y, PODIUM, ROOF, SLAB, STREET, TERRACE, type Deck } from './plan';

const ivory=0xeee8dc;
const pearl=paint(0xf5f2ee,Finish.enamel,.415);
const edge=glass(0x5da69e,.46);
const cove=light(0xfff4dd,2.65);
const diningCeiling=paint(0xf0e9df,Finish.enamel,.68);
const grille=steel(0x655f5a,.46);
const rail=steel(0x999793,.18);

// Reuse the same geometry and colour streams. The two brushing directions
// match the UVs of the rolled handrail and the straight extrusions.
const standardRail={shoe:rail,cap:nickel,trim:steel(0x817666),rod:rail,post:nickel,pane:clear,edge};
const satinRail={
  shoe:{...rail,finish:Finish.brushedBand},
  cap:{...nickel,finish:Finish.brushedBand},
  trim:{...standardRail.trim,finish:Finish.brushedBand},
  rod:{...rail,finish:Finish.brushedRail},
  post:{...nickel,finish:Finish.brushedRail},
  pane:{...clear,finish:Finish.railGlass},
  edge:{...edge,finish:Finish.railGlass},
};
export function balustrade(a:Atelier,b:Bay,y:number,atrium=false) {
  const skin=atrium?satinRail:standardRail;
  const count=Math.max(1,Math.ceil(b.width/1.48)),w=b.width/count;
  a.block(b,0,y+.047,0,b.width,.094,.114,skin.shoe);
  a.block(b,0,y+1.097,0,b.width,.058,.065,skin.cap);
  a.block(b,0,y+.126,0,b.width,.029,.086,skin.trim);
  a.tube(locate(b,-b.width/2,y+1.142,0),locate(b,b.width/2,y+1.142,0),.032,skin.rod,8);
  for(let i=0;i<count;i++){
    const u=(i+.5)*w-b.width/2;
    if(y===GROUND.y)landingRail(a,b,y,u,w);
    // Laminated panel with exposed green edges and a steel shoe.
    a.face(b,u,y+.61,0,w-.017,.974,skin.pane);
    a.block(b,u,y+1.087,0,w-.012,.014,.023,skin.edge);
    a.block(b,u+.5*w,y+.6,0,.014,.974,.021,skin.edge);
    if(i%2===0) {
      a.block(b,u-w/2,y+.569,0,.032,1.094,.041,skin.post);
      a.block(b,u-w/2,y+.037,0,.122,.074,.155,skin.shoe);
    }
    for(const s of [-1,1])a.block(b,u+s*.36*w,y+.126,0,.045,.085,.078,skin.post);
  }
}

export function galleryEdge(a:Atelier,d:Deck) {
  const base=LEVELS[d.index-1].soffit;
  for(const b of sides(ATRIUM)){
    const h=d.y-base;
    a.block(b,0,base+h/2,-.047,b.width+.05,h,.185,pearl);
    a.block(b,0,d.y-.072,.059,b.width,.136,.034,porcelain);
    a.block(b,0,base+.27,.042,b.width,.092,.057,cove);
    a.block(b,0,base+.198,.076,b.width,.034,.125,steel(0xd6d0c6,.5));
    a.block(b,0,base+.092,.06,b.width,.187,.072,ivory);
    a.block(b,0,base-.01,-.41,b.width,.108,.95,pearl);
    a.block(b,0,base-.073,-.58,b.width,.024,.079,cove);
    const n=Math.ceil(b.width/3.02);
    for(let j=0;j<n;j++) {
      const [x,z]=point(b,(j+.5)*b.width/n-b.width/2,-.237);
      a.round(x,base-.072,z,.048,.025,grille,7);
      a.round(x,base-.088,z,.031,.012,cove,7);
    }
    balustrade(a,panel(b,0,-.077,b.width),d.y,d.label==='L4'||d.label==='L5');
  }
}

function deckFloor(d:Deck):Skin {
  if(d.index===0)return paint(0xd9cdbc,Finish.ceramic,.41);
  if(d.index===1)return paint(0xe6dcd1,Finish.tile,.33);
  if(d.index===3 || d.index===4)return paint(0xf1e8d9,Finish.tile,.305);
  if(d.label==='L5')return paint(0xe2d8ca,Finish.stone,.53);
  return paint(0xf2ebdf,Finish.marble,.265);
}
export function ceilingCuts(d:Deck) {
  const upper=LEVELS[d.index+1];
  return upper?cuts(upper):[ATRIUM];
}

export function ceiling(a:Atelier,d:Deck) {
  const above=ceilingCuts(d);
  // The upper slab covers L1's recessed drop-off. The smaller ground
  // outline would cut through the eastern edge of the atrium opening.
  if(d.index===5) {
    const pieces=difference([d.outline],[TERRACE],...above.map(h=>[h]));
    for(const [outer,...holes] of pieces)a.plane(outer,d.soffit,pearl,holes,true);
  }else a.plane(d===GROUND?PODIUM:d.outline,d.soffit,d.index===0?0xe7e1d6:d.label==='L5'?diningCeiling:pearl,above,true);
}

export function slab(a:Atelier,d:Deck) {
  const voids=cuts(d),h=d.soffit;
  a.plane(d.outline,d.y,deckFloor(d),voids);
  a.plane(d.outline,d.y-SLAB,ivory,voids,true);
  for(const b of d.walls)a.block(b,0,d.y-SLAB/2,.008,b.width,SLAB,.049,ivory);
  for(const path of voids)for(const b of sides(path))a.block(b,0,d.y-SLAB/2,-.01,b.width,SLAB,.027,steel(0x999088));
  if(d.index>STREET)galleryEdge(a,d);
  ceiling(a,d);
  if(d.index===5){
    a.plane(TERRACE,d.y+.012,paint(0x9b7e59,Finish.wood,.58));
    for(const b of exposedRail)balustrade(a,b,d.y);
  }
  for(const hole of ceilingCuts(d))if(hole!==ATRIUM)for(const b of sides(hole)){
    a.block(b,0,(d.nextY+h)/2,-.025,b.width,d.nextY-h,.051,porcelain);
  }
  // On the garden floor the spandrel belongs to the set-back L5 edge.
  // Following the L4 slab here leaves a floating band over open air.
  for(const b of d.index===5?LEVELS[6].walls:d.walls){
    if(d.index<STREET){
      a.block(b,0,(h+d.y)/2,-.072,b.width,.005+h-d.y,.16,0xe3d8c6);
      a.block(b,0,d.y+.102,.018,b.width,.205,.044,brass);
    }
    if(d!==GROUND){
      // The oblique B1 wall runs *outside* the L1 outline at Lê Lợi.
      // Stop its trim under the paving instead of drawing it across the steps.
      const top=d.index===STREET-1&&b===d.walls[0]?PAVING_Y-.008:d.nextY;
      a.block(b,0,(h+top)/2,.012,b.width,top-h,.11,0xd9d4cd);
    }
  }
}

export function roofLantern(a:Atelier) {
  const high=LEVELS[6].soffit;
  a.plane(ATRIUM,ROOF-.18,paint(0xfffce8,Finish.skylight,.39,.0,1.8),[],true);
  for(const b of sides(ATRIUM)) {
    a.block(b,0,(ROOF+high)/2,-.037,b.width,ROOF-high,.12,pearl);
    a.block(b,0,high,-.09,b.width,.15,.38,cove);
  }
  // Diffusing laylight carried by white fins and linear lamps.
  for(let i=0;i<=17;i++) {
    const t=i/17,x=-21.4+29.55*t,z=30.3-4.1*t,x2=-19.1+27.25*t;
    const b=sides([[x,13.7],[x2,z]])[0];
    a.block(b,0,high+.323,0,b.width,.52,.15,ivory);
    if(i%2===0)a.block(b,0,high+.074,0,b.width,.092,.188,light(0xfcfaff,2.62));
  }
  for(let i=1;i<7;i++){
    const t=i/7;
    a.beam([-21.4+2.3*t,high+.46,13.7+16.6*t],[8.15,high+.46,13.7+12.5*t],.076,.32,porcelain);
  }
}

export const onTerrace=(d:Deck,x:number,z:number)=>d.index===5&&includes(TERRACE,x,z);
export function columnSites(d:Deck):Ring {
  const cores:Ring=[];
  // Transfer spans bridge the doorways and the moving stairs.
  for(let x=-80;x<34;x+=9.25)for(let z=-41;z<=44;z+=9.12){
    if(!includes(d.outline,x,z)||onTerrace(d,x,z)||d.walls.some(b=>borderDistance(b,x,z)<1.9))continue;
    if(x>-25.9&&x<11.8&&z>6.7&&z<33)continue;
    if(x>-25.5&&x<5.5&&z>-10&&z<8)continue;
    if(BANKS.some(b=>borderDistance(b,x,z)<3.6)||LIFTS.some(b=>borderDistance(b,x,z)<5.1))continue;
    if(ENTRANCES.some(e=>borderDistance(e.line,x,z)<6.8))continue;
    cores.push([x,z]);
  }
  return cores;
}
export const COLUMNS=LEVELS.map(columnSites);
export function columns(a:Atelier,d:Deck,locations=COLUMNS[d.index]){
  const mat=paint(d.index===0?0xd6c5ab:0xe4d9c9,Finish.stone,.32);
  const h=d.soffit-d.y;
  for(const [x,z] of locations){
    a.box(x,d.y+h/2,z,.79,h,.79,mat);
    a.box(x,d.y+.09,z,.81,.18,.81,grille);
    a.box(x,d.soffit-.112,z,.855,.2,.855,ivory);
    a.box(x,d.soffit-.243,z,.82,.054,.82,cove);
    a.shade(axis(x,z),0,d.y,0,1.85,1.85,.46);
    if(d===GROUND)supportFinish(a,x,z);
    for(const s of [-1,1])a.box(x+.377*s,d.y+h/2,z+.376*s,.048,h,.048,brass);
  }
}

/** Run lengths on the same half-metre grid used by the city's rain shader. */
export function roofRuns(offsetX:number,offsetZ:number) {
  const runs=[];
  for(const [ring,y] of [[PODIUM,16.9],[LEVELS[5].outline,21.98],[LEVELS[6].outline,ROOF]] as const){
    for(let j=-90;j<96;j++){
      const z=j*.5+.25;
      let left:number|undefined;
      for(let i=-184;i<=46;i++){
        const x=i*.5+.25,covered=includes(ring,x,z)&&!(y===21.98&&onTerrace(LEVELS[5],x,z));
        if(covered&&left===undefined)left=i;
        if(!covered&&left!==undefined){
          runs.push({x0:left*.5+offsetX,x1:i*.5+offsetX,z0:j*.5+offsetZ,z1:(j+1)*.5+offsetZ,roofY:y});
          left=undefined;
        }
      }
    }
  }
  return runs;
}

// Shallow stepped coves over the Lê Lợi lobby and beauty hall. They hang
// below the existing soffit and tuck the original grid behind their backs.
function lobbyCoves(a:Atelier,h:number){
  const heads:T.Matrix4[]=[];
  for(const [x,z,rx,rz] of [[-66.8,2.47,3.29,2.26],[-38,-2.86,3.92,4.8],[-15.28,-1.47,3.88,5.52]]){
    const b=axis(x,z);
    const ceiling=h-.122;
    form(a,b,0,ceiling,0,[[0,rx,rz],[.12,rx,rz]],pearl,56);
    // Return the section to the inside edge so the underside remains open.
    form(a,b,0,ceiling,0,[[-.026,rx-.06,rz-.06],[-.026,rx-.6,rz-.6]],cove,56,1,false);
    const band=[[-.014,rx-.126,rz-.126],[-.142,rx-.158,rz-.158],
      [-.171,rx-.204,rz-.204],[-.171,rx-.54,rz-.54],
      [-.136,rx-.561,rz-.561],[-.02,rx-.54,rz-.54]] as const;
    form(a,b,0,ceiling,0,band,ivory,56,1,false);
    form(a,b,0,ceiling,0,[[-.106,rx-.142,rz-.142],[-.131,rx-.147,rz-.147]],brass,56,1,false);
    for(let i=0;i<18;i++){
      const t=i*Math.PI/9;
      const u=x+Math.cos(t)*(rx-.366),v=z+Math.sin(t)*(rz-.366);
      heads.push(new T.Matrix4().makeTranslation(u,ceiling-.171,v));
    }
    form(a,b,0,ceiling,0,[[-.164,rx-.544,rz-.544],[-.171,rx-.535,rz-.535],
      [-.174,rx-.532,rz-.532],[-.174,rx-.522,rz-.522]],nickel,80,1,false);
  }
  return heads;
}

/** Recessed lighting on active levels, with separate short-throw adjustable
 * spots along the lower elliptical cove in the ground-floor lobby. */
export function lightingGrid(parent:T.Object3D,studio:import('./atelier').Studio,d:Deck){
  const a=new Atelier(),above=ceilingCuts(d);
  const fixtures:T.Matrix4[]=[];
  const h=d.soffit;
  const free=(x:number,z:number)=>includes(d.outline,x,z)&&!above.some(c=>includes(c,x,z))&&!onTerrace(d,x,z);
  const temperature=d.index===4?0xedf6ff:d.index===6?0xffdda1:0xfff2da;
  const lines=new Atelier();
  if(d===GROUND){
    downlight(a,temperature);
    lightwellTrim(lines,h);
    adjustable().emit(parent,studio,'L1 lobby gimbals',lobbyCoves(lines,h));
  }else{
    a.round(0,0,0,.093,.039,0x777068,8,.118);
    a.round(0,-.016,0,.064,.019,light(temperature,3.45),8);
  }
  for(let i=-32;i<=13;i++)for(let j=-16;j<=17;j++) {
    const x=i*2.8,z=j*2.8;
    if(!free(x,z))continue;
    fixtures.push(new T.Matrix4().makeTranslation(x,h-.008,z));
    if(d===GROUND){
      // A shared service row needs room for the entire mouth of the trough.
      const centre=j%3===0?z+.51:z;
      if(i%3===0 && j%2===0 && free(x+.5,centre+1.2)&&free(x+.5,centre-1.2)){
        airReturn(lines,x+.49,h,centre);
      }
      if((i+33)%3===1 && (j+16)%4===1 && free(x-.86,z+.82)&&free(x-.04,z+1.62)){
        inspection(lines,x-.53,h,z+1.14);
      }
      if(j%3===0&&free(x-1.4,z-.82)&&free(x+1.4,z-.82)){
        lightSlot(lines,x,h,z-.82,temperature);
      }
      continue;
    }
    if(i%3===0 && j%2===0 && free(x+.5,z+1.2)&&free(x+.5,z-1.2)){
      lines.box(x+.49,h-.016,z,.124,.027,2.24,grille);
      lines.box(x+.49,h-.032,z,.021,.014,2.23,0x97928b);
    }
    if(j%3===0&&free(x-1.4,z-.82)&&free(x+1.4,z-.82)){
      lines.box(x,h-.031,z-.82,2.801,.073,.146,ivory);
      lines.box(x,h-.077,z-.82,2.77,.025,.048,light(temperature,1.63));
    }
  }
  if(fixtures.length)a.emit(parent,studio,d.label+' downlights',fixtures);
  lines.emit(parent,studio,d.label+' air returns and coves');
}
