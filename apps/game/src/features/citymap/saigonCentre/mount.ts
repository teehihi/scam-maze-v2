import * as T from 'three';
import { browserFrameWork } from '../../../game/world/streaming/frameWorkQueue';
import { Atelier, discardBatch, GALLERY_LAYER } from './atelier';
import { terraceGarden } from './terraceGarden';
import { behindOffice, seesGarden, terraceDetailLod } from './terraceSight';
import { terracePortal } from './terracePortal';
import { galleryPlants } from './galleryPlants';
import { galleryPanels } from './arcade';
import { sampleLibrary } from './assemblies';
import { floorPlan, furnishingAt } from './fit';
import { createRetail, galleryRibbon, type Retail } from './retail';
import { envelope, gateLeaves, pedestal, skyline, towers } from './facade';
import { borderDistance, includes, project, sides } from './geometry';
import { usesHallLightField, makeHallLighting } from './hallLighting';
import { cabin, movingStairs, shaft, truss } from './mechanical';
import { createCentreMotion } from './motion';
import { ATRIUM, ENTRANCES, FLIGHTS, GROUND, LEVELS, ORIGIN_X, ORIGIN_Z, PODIUM, STREET, nearestDeck, type Deck } from './plan';
import { CENTRE_LOT, insideCentreLot } from './site';
import { marketReturn } from './lowerArcade';
import { columns, lightingGrid, onTerrace, roofLantern, roofRuns, slab } from './structure';
import { suspendedDisplay } from './suspended';
import { makeStudio, type Mill } from './studio';
import type { StreetContext } from './streetProbe';

const perimeter=sides(PODIUM);
const voidEdge=sides(ATRIUM);
// The edited Lê Lợi sidewalk reaches the original walk at the property line.
// Use its curb for the HUD only. The site boundary still excludes public space.
const leLoiCurb=410.4045307764268;
const leLoiFront=GROUND.walls[ENTRANCES.find(e=>e.id==='le-loi')!.wall];
const distance=(x:number,z:number)=>Math.hypot(Math.max(0,CENTRE_LOT.x0-x,x-CENTRE_LOT.x1),Math.max(0,CENTRE_LOT.z0-z,z-CENTRE_LOT.z1));
type Anchor={x:number;y?:number;z:number};
type Tier={shell:T.Group;garden?:T.Group;ribbon?:T.Group;detail?:T.Group;retail?:Retail;lighting?:ReturnType<typeof makeHallLighting>;seen:number};
type Layer={
  group:T.Group;mill:Mill;plates:Tier[];tick:(()=>void)[];installation:T.Group;
  crown:T.Group;entrances:T.Group;
  stairs:{f:typeof FLIGHTS[number];group:T.Group;move:(time:number)=>void}[];
};

export function mountSaigonCentre(parent:T.Object3D,compact=false,street?:StreetContext){
  const root=new T.Group();
  root.name='Saigon Centre';root.position.set(ORIGIN_X,0,ORIGIN_Z);
  parent.add(root);
  const far=skyline(root);
  const gardenView=terraceDetailLod(root);
  let near:Layer|undefined;
  let background:Generator<void,Layer>|undefined;
  let pending:(()=>void)|undefined;
  let queued=-1,dead=false,last=0;
  const stats={buildMs:0,largestSliceMs:0,hydrated:0,released:0,loads:0,enclosed:false};
  const library=sampleLibrary(),look=new T.Vector3();
  const retailStats={buildMs:0,peakJobMs:0,built:0,dropped:0};
  const motion=createCentreMotion(furnishingAt,i=>!!near?.plates[i].detail,
    (d,x,z,r)=>near?.plates[d.index].retail?.occupied?.(x,z,r)??false);

  function* shell():Generator<void,Layer>{
    const group=new T.Group(),mill=makeStudio(),tick:Layer['tick']=[];
    let ready=false;
    try{
      group.name='Saigon Centre envelope';
      yield;
      const high=new Atelier();
      towers(high);
      const crown=high.emit(group,mill.exterior,'crown and office blocks');
      yield;
      const exterior=new Atelier();
      envelope(exterior,mill);
      exterior.emit(group,mill.exterior,'stepped podium');
      yield;
      const entry=new Atelier();
      pedestal(entry,mill);
      const entrances=entry.emit(group,mill.exterior,'street entrances');
      tick.push(gateLeaves(entrances,mill,motion));
      for(const car of motion.cars)tick.push(cabin(group,mill,car));
      yield;
      const plates:Tier[]=[];
      for(const deck of LEVELS){
        const a=new Atelier();
        slab(a,deck);
        for(const car of motion.cars)shaft(a,deck,car,mill);
        const shell=a.emit(group,mill.floor(deck),deck.label+' slab and cores');
        if(deck.label==='L4')tick.push(terracePortal(shell,mill,motion));
        const plate:Tier={shell,seen:0};
        plates.push(plate);yield;
        if(deck.index>=STREET){
          const opposite=new Atelier();
          galleryRibbon(opposite,deck,mill);
          plate.ribbon=opposite.emit(shell,mill.floor(deck),deck.label+' opposite gallery');
          yield;
        }
      }
      const lightwell=new Atelier();
      suspendedDisplay(lightwell,mill);
      roofLantern(lightwell);
      const installation=lightwell.emit(group,mill.floor(LEVELS[6]),'suspended gallery');
      const stairs:Layer['stairs']=[];
      for(const f of FLIGHTS){
        const g=new T.Group(),a=new Atelier();
        g.name=f.bank.name+' '+f.deck.label;
        group.add(g);
        truss(a,f,mill);a.emit(g,mill.floor(f.deck),g.name+' structure');
        stairs.push({f,group:g,move:movingStairs(g,mill,f)});
        yield;
      }
      ready=true;stats.loads++;
      return {group,mill,tick,plates,stairs,installation,crown,entrances};
    }finally{
      if(!ready){discardBatch(group);mill.dispose();}
    }
  }
  function mark(start:number){
    const cost=performance.now()-start;
    stats.buildMs+=cost;stats.largestSliceMs=Math.max(stats.largestSliceMs,cost);
  }
  function buildStep(){
    const start=performance.now();
    background??=shell();
    do{
      const part=background.next();
      if(part.done){
        near=part.value;root.add(near.group);far.visible=false;
        background=undefined;break;
      }
    }while(performance.now()-start<4);
    mark(start);
  }
  const cancel=()=>{pending?.();pending=undefined;queued=-1;};
  function streamShell(){
    if(near||pending||dead)return;
    pending=browserFrameWork.enqueue('hydrate',()=>{
      pending=undefined;
      if(dead)return;
      buildStep();streamShell();
    },true);
  }
  function populate(d:Deck){
    if(!near||near.plates[d.index].detail||dead)return;
    const start=performance.now(),group=new T.Group(),studio=near.mill.floor(d);
    group.name=d.label+' architectural detail';
    const kit=new Atelier();
    columns(kit,d,floorPlan(d).columns);
    if(d===GROUND)galleryPanels(kit,near.mill);
    if(d.label==='B1')marketReturn(kit,d.y,near.mill);
    if(d.label==='L2')galleryPlants(kit,d.y);
    kit.emit(group,studio,d.label+' supports');
    lightingGrid(group,studio,d);
    near.plates[d.index].retail=createRetail(group,d,near.mill,library,retailStats);
    if(d.label==='L4'){
      const planting=new T.Group();
      planting.name='L4 planting and seating';group.add(planting);
      near.plates[d.index].garden=planting;
      terraceGarden(planting,near.mill.exterior,library);
    }
    if(d===GROUND||usesHallLightField(d))near.plates[d.index].lighting=makeHallLighting(group,studio,near.mill,compact,d);
    const ribbon=near.plates[d.index].ribbon;
    if(ribbon)ribbon.visible=false;
    near.group.add(group);
    near.plates[d.index].detail=group;
    near.plates[d.index].seen=last;
    stats.hydrated++;mark(start);
  }
  function request(d:Deck){
    if(!near||near.plates[d.index].detail||dead||queued===d.index)return;
    cancel();queued=d.index;
    pending=browserFrameWork.enqueue('hydrate',()=>{
      pending=undefined;queued=-1;populate(d);
    },true);
  }
  function release(p:Tier){
    p.lighting?.dispose();p.lighting=undefined;
    p.garden=undefined;
    p.retail?.dispose();p.retail=undefined;
    if(p.ribbon)p.ribbon.visible=true;
    if(p.detail){discardBatch(p.detail);p.detail=undefined;stats.released++;}
  }
  function unload(){
    cancel();
    if(background){background.return(undefined as never);background=undefined;}
    if(!near)return;
    for(const p of near.plates)release(p);
    discardBatch(near.group);near.mill.dispose();near=undefined;
    far.visible=true;
  }
  function prepare(p:Anchor){
    if(dead)return;
    const metres=distance(p.x,p.z);
    if(metres>24){if(metres<186)streamShell();return;}
    // A restored indoor save can bypass the entire street preload band.
    cancel();
    while(!near)buildStep();
    populate(nearestDeck(p.y??GROUND.y));
  }
  function update(dt:number,camera:T.Vector3,night:number,rain:number,cloud:number,sun:T.Vector3,wetness=rain,hour=13){
    if(dead)return;
    const wx=camera.x,wz=camera.z,dist=distance(wx,wz);
    last+=Math.min(.15,dt);
    if(dist>235){unload();return;}
    if(!near&&dist<187){
      if(dist<13)prepare({x:wx,y:camera.y-1.62,z:wz});
      else streamShell();
    }
    if(!near)return;
    const x=wx-ORIGIN_X,z=wz-ORIGIN_Z,feet=camera.y-1.62;
    const d=nearestDeck(feet),i=d.index;
    const inside=includes(d.outline,x,z);
    const front=inside?0:Math.min(...perimeter.map(b=>borderDistance(b,x,z)));
    const byAtrium=includes(ATRIUM,x,z)||voidEdge.some(b=>borderDistance(b,x,z)<22);
    if(street && dist<48 && wx<CENTRE_LOT.x0+63 && i>=STREET)near.mill.prepareStreet(street,compact);
    near.mill.update(motion.time,night,rain,cloud,sun,wetness);
    const target=motion.cars.find(c=>c.lift.rider)?.lift.destination;
    if(target)request(target);
    else if(front<49)request(inside?d:GROUND);
    near.tick.forEach(run=>run());
    near.installation.visible=i>=STREET&&front<42;
    near.crown.visible=!inside||onTerrace(d,x,z)||d.label==='L4'&&x< -44&&z> -6||d.walls.some(b=>borderDistance(b,x,z)<8);
    near.entrances.visible=i<=STREET+1||byAtrium;
    let next:Deck|undefined;
    for(const {f,group,move} of near.stairs){
      const gap=borderDistance(f.bank,x,z);
      const connected=f.deck.index===i||f.deck.index===i-1;
      group.visible=front<55&&((connected&&gap<60)||(f.bank.name==='atrium'&&i>=STREET&&byAtrium)
        ||(gap<10&&Math.abs(f.deck.index-i)<=2));
      if(group.visible)move(motion.time);
      if(connected&&gap<6){
        const along=(x-f.bank.x)*f.bank.dx+(z-f.bank.z)*f.bank.dz;
        if(f.deck.index===i&&along<0)next=LEVELS[i+1];
        if(f.deck.index===i-1&&along>0)next=f.deck;
      }
    }
    if(!target&&next&&near.plates[i].detail)request(next);
    near.plates.forEach((p,j)=>{
      p.shell.visible=j===i||Math.abs(i-j)===1||i>=STREET&&j>=STREET&&byAtrium||
        !inside&&j>=STREET||i===STREET&&front<18&&j<STREET;
      if(!p.detail)return;
      const hot=j===i&&front<=58||j===target?.index||j===next?.index;
      if(hot)p.seen=last;
      if(!hot&&(front>79||Math.abs(i-j)>1||last-p.seen>8))release(p);
      else {
        p.detail.visible=hot||Math.abs(feet-LEVELS[j].y)<4.3;
        if(p.ribbon)p.ribbon.visible=!p.detail.visible;
        p.retail?.update(dt,x,z,i===j,!inside,look.x,look.z,compact,hour);
      }
    });
  }
  function preparePass(camera:T.PerspectiveCamera,renderer?:T.WebGLRenderer){
    stats.enclosed=false;
    if(!near)return;
    for(const plate of near.plates)plate.lighting?.suspend();
    camera.getWorldDirection(look);
    const x=camera.position.x-ORIGIN_X,z=camera.position.z-ORIGIN_Z;
    const d=nearestDeck(camera.position.y-1.62);
    if(!includes(d.outline,x,z))return;
    if(onTerrace(d,x,z))return gardenView();
    near.plates[d.index].retail?.previewFrame(camera);
    if(renderer)near.plates[d.index].lighting?.draw(renderer,camera);
    // Preserve the street at doors and the open garden. Street simulation
    // and streaming continue regardless of the temporary camera mask.
    if(d===GROUND&&d.walls.some(b=>borderDistance(b,x,z)<(x< -52?15:8)))return;
    let gardenVisible=false;
    if(d.label==='L4'){
      gardenVisible=seesGarden(camera,x,z);
      if(gardenVisible&&!behindOffice(x,z))return gardenView();
    }else if(d.index>STREET&&(x< -53||(x< -27&&z>2.5&&d.index>=5)))return;
    const mask=camera.layers.mask;
    camera.layers.set(GALLERY_LAYER);stats.enclosed=true;
    const garden=near.plates[d.index].garden;
    const planted=garden?.visible;
    if(garden&&!gardenVisible)garden.visible=false;
    return ()=>{
      camera.layers.mask=mask;
      if(garden)garden.visible=!!planted;
    };
  }
  function zone(x:number,y:number,z:number){
    if(y>=-.25&&y<2.4&&z>CENTRE_LOT.z0&&z<CENTRE_LOT.z1&&x>=leLoiCurb){
      if(x<=CENTRE_LOT.x0)return 'Lê Lợi';
      const [u,v]=project(leLoiFront,x-ORIGIN_X,z-ORIGIN_Z);
      if(v<0&&Math.abs(u)<=leLoiFront.width/2)return 'Saigon Centre · Lê Lợi';
    }
    if(!insideCentreLot(x,z))return;
    return 'Saigon Centre · '+nearestDeck(y).label;
  }
  return {
    root,hooks:motion.hooks,prepare,update,motion,preparePass,zone,roofs:roofRuns(ORIGIN_X,ORIGIN_Z),
    stats:()=>({...stats,near:!!near,detail:near?.plates.flatMap((p,i)=>p.detail?[LEVELS[i].label]:[])??[],
      labels:near?.mill.print.used??0,queued,phase:motion.time,
      retail:{...retailStats,library:library.size,dining:near?.plates[0].retail?.crowd?.()??0,
        visitors:near?.plates.reduce((n,p)=>n+(p.retail?.visibleGuests()??0),0)??0,
        tiles:near?.plates.reduce((n,p)=>n+(p.retail?.count??0),0)??0,
        waiting:near?.plates.reduce((n,p)=>n+(p.retail?.waiting??0),0)??0}}),
    dispose(){
      if(dead)return;
      dead=true;unload();motion.dispose();
      far.geometry.dispose();far.material.dispose();
      root.removeFromParent();root.clear();
    },
  };
}
