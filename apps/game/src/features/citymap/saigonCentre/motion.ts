import type { Vector3 } from 'three';
import { i18n } from '../../../i18n';
import type { OpenWorldEngine } from '../../testbus/openworld/world/OpenWorldEngine';
import { PassengerLift } from '../cityResidencePlan';
import { openLiftSelector } from '../cityResidenceLiftSelector';
import { borderDistance, clamp, includes, point, project, sides, type Bay } from './geometry';
import {
  approachY, ATRIUM, BANKS, BANK_HALF, CAB_DEPTH, ENTRANCES, FLIGHTS, GROUND, LANE, LEVELS,
  LIFTS, LINE_SPEED, nearestDeck, ORIGIN_X, ORIGIN_Z, STREET, type Deck,
} from './plan';
import { GARDEN_LEVEL, makeGardenGate } from './gardenPlan';
import { insideCentreLot } from './site';

export type CityStructure = NonNullable<OpenWorldEngine['cityStructure']>;
export type Blocked = (deck: Deck, x: number, z: number, radius: number) => boolean;
const pick = (vi:string,en:string) => i18n.language === 'vi' ? vi : en;
const radius = .26;
const rails = sides(ATRIUM);
const inside = (b:Bay,x:number,z:number) => {
  const [u,v]=project(b,x,z);
  return Math.abs(u) < b.width/2 && v>.04 && v<CAB_DEPTH;
};

export function movingLane(x:number,z:number,y:number) {
  for (const f of FLIGHTS) {
    if (y < f.deck.y-.8 || y > f.deck.nextY+.8) continue;
    const [u,v] = project(f.bank,x,z);
    if (Math.abs(u)>f.half || Math.abs(Math.abs(v)-LANE) > .59) continue;
    const s = f.distance(u);
    const height = f.at(s)[1];
    if (Math.abs(height-y)<.8) return { f,u,v,s,height,direction:v<0?1:-1 };
  }
  return undefined;
}

/** No indoor geometry needs to be streamed for this query. This also lets the
 * save validator check a direct arrival before the first rendered frame. */
export function createCentreMotion(blocked: Blocked = () => false, prepared: (i:number)=>boolean = () => true, occupied?: Blocked) {
  const cars = LIFTS.map(bay => ({ bay, lift:new PassengerLift(GROUND) }));
  const garden=makeGardenGate();
  const doors = ENTRANCES.map(entry => ({ ...entry, amount:0 }));
  let selector: { close:()=>void; car:typeof cars[number] } | undefined;
  let time = 0;

  const canStand = (deck:Deck,x:number,z:number,y:number,r=radius,staticOnly=false) => {
    // An exterior step is allowed to hand movement back to the original streets.
    if (deck.index !== STREET && !includes(deck.outline,x,z)) return false;
    for (let i=0;i<deck.walls.length;i++) {
      const wall = deck.walls[i];
      if (borderDistance(wall,x,z) >= r+.09) continue;
      const door = deck === GROUND && doors.find(d=>d.wall===i);
      if (!door || staticOnly || Math.abs(project(door.line,x,z)[0])+r >= door.opening*.5*door.amount) return false;
    }
    if (deck===GARDEN_LEVEL && garden.blocked(x,z,r,staticOnly)) return false;
    if (deck.index>STREET && (includes(ATRIUM,x,z) || rails.some(b=>borderDistance(b,x,z)<r+.055))) return false;
    for (const {bay,lift} of cars) {
      const [u,v]=project(bay,x,z);
      if (v < -r-.075 || v > CAB_DEPTH+r || Math.abs(u)>bay.width/2+r) continue;
      if (staticOnly || Math.abs(lift.y-deck.y)>.035 || v > CAB_DEPTH-.22-r || Math.abs(u)>bay.width/2-.22-r) return false;
      if (v < .18+r && Math.abs(u)+r >= lift.door*1.01) return false;
      return true;
    }
    for (const b of BANKS) {
      if (!b.links.includes(deck.index) && !b.links.includes(deck.index-1)) continue;
      const [u,v] = project(b,x,z);
      if (Math.abs(u)>b.width*.5+r || Math.abs(v)>BANK_HALF+r) continue;
      if (staticOnly || Math.abs(Math.abs(v)-LANE) > .57-r) return false;
      if (Math.abs(u) > b.width*.5) continue;
      return !!movingLane(x,z,y);
    }
    return !blocked(deck,x,z,r) && (staticOnly || !occupied?.(deck,x,z,r));
  };

  function getCar(feet: Vector3) {
    const x=feet.x-ORIGIN_X, z=feet.z-ORIGIN_Z;
    for (const car of cars) {
      const [u,v]=project(car.bay,x,z);
      if (Math.abs(u)>2.15 || v< -2.65 || v>CAB_DEPTH) continue;
      if (v>.04 && Math.abs(car.lift.y-feet.y)<.34) return {car,board:true};
      if (v<0 && Math.abs(nearestDeck(feet.y).y-feet.y)<.34) return {car,board:false};
    }
  }

  const hooks:CityStructure = {
    floorAt(wx,wz,y) {
      if (!insideCentreLot(wx,wz)) return;
      const x=wx-ORIGIN_X,z=wz-ORIGIN_Z;
      for (const {bay,lift} of cars) if (lift.rider && inside(bay,x,z)) return lift.y;
      const lane=movingLane(x,z,y);
      if (lane) return lane.height;
      const deck=nearestDeck(y);
      return deck===GROUND ? approachY(x,z) : deck.y;
    },
    resolve(wx,wz,feet) {
      if (!insideCentreLot(wx,wz) && !insideCentreLot(feet.x,feet.z)) return;
      let x=feet.x-ORIGIN_X,z=feet.z-ORIGIN_Z;
      const y=feet.y,deck=nearestDeck(y);
      for (const {bay,lift} of cars) {
        if (lift.rider && inside(bay,x,z)) return {x:feet.x,z:feet.z};
      }
      // Subdivide a sprint frame before sliding along a wall. Thin glass and
      // the diagonal façade are solid even after a long frame on a slow GPU.
      const dx=wx-feet.x,dz=wz-feet.z;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.115));
      for (let i=0;i<n;i++) {
        const a=x+dx/n,b=z+dz/n;
        if (canStand(deck,a,b,y)) { x=a; z=b; }
        else {
          if (canStand(deck,a,z,y)) x=a;
          if (canStand(deck,x,b,y)) z=b;
        }
      }
      if (!insideCentreLot(x+ORIGIN_X,z+ORIGIN_Z)) return;
      return {x:x+ORIGIN_X,z:z+ORIGIN_Z};
    },
    step(dt,feet) {
      const d=clamp(dt,0,.1);
      const x=feet.x-ORIGIN_X,z=feet.z-ORIGIN_Z,y=feet.y;
      time+=d;
      garden.step(d,x,y,z);
      for (const door of doors) {
        const [u,v]=project(door.line,x,z);
        const near=Math.abs(u)<door.opening/2+1.1 && Math.abs(v)<4.2 && Math.abs(y-GROUND.y)<1;
        door.amount=clamp(door.amount+(near?1:-1)*d*1.38);
      }
      for (const car of cars) {
        const {lift,bay}=car;
        const [u,v]=project(bay,x,z);
        const same=Math.abs(y-lift.y)<.35;
        const occupied=same && inside(bay,x,z);
        const threshold=same && Math.abs(u)<1.16 && v>=-.46 && v<=.48;
        if (selector?.car===car && (!occupied || lift.mode!=='open')) selector.close();
        const riding=lift.rider && inside(bay,x,z);
        lift.step(d,occupied,threshold,!riding || prepared(lift.destination.index));
        if (riding) feet.y=lift.y;
      }
      if (!insideCentreLot(feet.x,feet.z)) return;
      const lane=movingLane(x,z,y);
      if (lane) {
        const [u,h]=lane.f.at(lane.s+d*lane.direction*LINE_SPEED);
        const [a,b]=point(lane.f.bank,u,lane.v);
        feet.set(a+ORIGIN_X,h,b+ORIGIN_Z);
      }
    },
    prompt(feet) {
      if (!insideCentreLot(feet.x,feet.z)) return;
      const q=getCar(feet);
      if (!q) return;
      const {lift}=q.car;
      if (lift.mode==='travel' || lift.mode==='closing') return lift.waitingForDestination
        ? pick('Đang chuẩn bị tầng…','Preparing the landing…')
        : pick('Thang máy đang di chuyển','Elevator in motion');
      if (q.board) return pick('[E] Chọn tầng','[E] Select a floor');
      return lift.door>.9 && Math.abs(feet.y-lift.y)<.34
        ? pick('Thang máy · Mời vào','Elevator · Step inside')
        : pick('[E] Gọi thang máy','[E] Call elevator');
    },
    interact(feet) {
      if (selector) return true;
      const q=getCar(feet);
      if (!q) return false;
      const {lift}=q.car;
      if (!q.board) { lift.request(nearestDeck(feet.y),false); return true; }
      if (lift.mode!=='open') return true;
      const close=openLiftSelector(LEVELS,{
        current:lift.floor,
        title:pick('Chọn tầng','Select a floor'),
        hint:pick('↑ / ↓ Chọn   ·   Enter Xác nhận   ·   Esc Đóng','↑ / ↓ Select   ·   Enter Confirm   ·   Esc Close'),
        currentLabel:pick('Hiện tại','Current'),
        label:f=>f.label+'   ·   '+pick(f.vi,f.en),
        onSelect:f=>lift.request(f,true),
        onClose:()=>{selector=undefined;},
      });
      selector={car:q.car,close};
      return true;
    },
    checkpoint(wx,y,wz) {
      if (!insideCentreLot(wx,wz)) return;
      const x=wx-ORIGIN_X,z=wz-ORIGIN_Z,deck=nearestDeck(y);
      const target=deck===GROUND ? approachY(x,z) : deck.y;
      return Math.abs(y-target)<.23 && canStand(deck,x,z,y,radius,true);
    },
  };

  return {hooks,cars,doors,garden,get time(){ return time; },canStand,dispose(){ selector?.close(); }};
}
export type CentreMotion = ReturnType<typeof createCentreMotion>;

/** The residential tower may finish streaming in after the centre. Neither
 * attachment is allowed to retire the other structure's collision or lifts. */
export function addStructure(site: CityStructure, other: CityStructure|null): CityStructure {
  if (!other) return site;
  return {
    floorAt:(x,z,y)=>site.floorAt(x,z,y) ?? other.floorAt(x,z,y),
    checkpoint:(x,y,z)=>site.checkpoint(x,y,z) ?? other.checkpoint(x,y,z),
    resolve:(x,z,f)=>site.resolve(x,z,f) ?? other.resolve(x,z,f),
    step(dt,f) { site.step(dt,f); other.step(dt,f); },
    prompt:(f,y,p)=>site.prompt(f,y,p) ?? other.prompt(f,y,p),
    interact:(f,y,p)=>site.interact(f,y,p) || other.interact(f,y,p),
    benchAt:(x,y,z)=>site.benchAt?.(x,y,z) ?? other.benchAt?.(x,y,z) ?? null,
  };
}
