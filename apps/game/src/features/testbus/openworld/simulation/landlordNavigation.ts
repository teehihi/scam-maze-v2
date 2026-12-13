import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import { roadSegmentGapFromRect } from "../../../citymap/cityJunctionLayout";
import { boardingAlleyLayout } from "../world/boardingAlleyLayout";
import { BOARDING_GATE, type BoardingGateLayout } from "../world/boardingHouseGate";
import { COURTYARD_Y, FLOOR2_Y, STAIR } from "../world/boardingHouse";
import { rect, toLocal, toWorld, type Solid, type Point } from "./boarding";
import { LANDLORD_STOREROOM } from "./landlordKeys";
import { LANDLORD_DESK } from "./landlordFurniture";
import { createWalkGraph, type WalkPoint } from "./walkGraph";

export type LandlordPoint = WalkPoint;
export type LandlordPlace = "desk"|"yard"|"parking"|"gate"|"stairs"|"landing"|"hall"|"room"|"storage";
type Options = {
  gate?: BoardingGateLayout;
  /** True during either opening or closing, including an already open gate. */
  gateOpen?: () => boolean;
  /** Ground-level footprint list, e.g. boardingHouse.solidsGround (also updated by async props). */
  blockers?: readonly Solid[];
};
const ground = (x:number,z:number) => ({x,y:COURTYARD_Y,z});
const upper = (x:number,z:number) => ({x,y:FLOOR2_Y,z});
const radius=.27;

// Skip distant rectangles before the exact segment test. 'clear' is also used
// by the movement controller for short steps between navigation decisions.
function intersects(a: Point, b: Point, box: Solid, r=radius) {
  return Math.max(a.x,b.x)+r>box.x0 && Math.min(a.x,b.x)-r<box.x1 &&
    Math.max(a.z,b.z)+r>box.z0 && Math.min(a.z,b.z)-r<box.z1 &&
    roadSegmentGapFromRect(a,b,box)<r;
}

/** Tread heights match the visible staircase while route elevation stays
 * the shared continuous movement ramp. Outside the stair corridor callers
 * fall back to their known storey, not a guessed floor. */
export function landlordFootGroundAt(x:number,z:number,routeY?:number):number|undefined {
  if(z<STAIR.z0+.02||z>STAIR.z1-.02||x<STAIR.xBottom-.4||x>STAIR.xTop+.42)return undefined;
  // The storeroom shares X/Z with the landing overhead. A foot may
  // straddle a few treads either side of the route ramp, never a storey.
  const fraction=Math.min(1,Math.max(0,(x-STAIR.xBottom)/(STAIR.xTop-STAIR.xBottom)));
  const ramp=COURTYARD_Y+(FLOOR2_Y-COURTYARD_Y)*fraction;
  if(routeY!==undefined && Math.abs(routeY-ramp)>.70)return undefined;
  if(x<STAIR.xBottom)return COURTYARD_Y;
  if(x>=STAIR.xTop)return FLOOR2_Y;
  const size=(STAIR.xTop-STAIR.xBottom)/STAIR.steps;
  const step=Math.min(STAIR.steps-1,Math.floor((x-STAIR.xBottom)/size));
  const stepLeft=STAIR.xBottom+step*size;
  const nosing=Math.abs(x-(stepLeft+.04*size))<=.0225 ? .01 : 0;
  return COURTYARD_Y+(FLOOR2_Y-COURTYARD_Y)*(step+1)/STAIR.steps+nosing;
}

export function createLandlordNavigation(options: Options = {}) {
  const gate=options.gate ?? boardingAlleyLayout(activeSaigonMap())?.gate ?? BOARDING_GATE;
  const anchor=STORY_NPC_MAP.landlord_q10.worldAnchor!;
  // Stay behind the edge until the actor and his swinging arm clear the
  // short side. A straight approach at z=-.09 let his return pivot put a
  // single fingertip through the corner despite the root being clear.
  const side=toWorld({x:.72,z:-.197},anchor);
  const mid=(STAIR.z0+STAIR.z1)/2;
  const points = {
    desk:ground(anchor.x,anchor.z),
    yard:ground(19.25,-10.68),
    parking:ground(25.2,-9.94),
    // Inside the courtyard, beyond both leaves' inward swing.
    gate:ground(gate.x+gate.halfOpening+.44,gate.z),
    stairs:ground(STAIR.xBottom,mid),
    landing:upper(STAIR.xTop,mid),
    hall:upper(22.75,mid),
    // Inspect 6.08 from the corridor; never enter Alex's 6.07 or infer a private room.
    room:upper(26.2,-13.97),
    storage:ground(LANDLORD_STOREROOM.approach[0],LANDLORD_STOREROOM.approach[2]),
  } satisfies Record<LandlordPlace,WalkPoint>;
  const nodes = {
    ...points,
    // First sidestep along the working edge with chair withdrawn, then turn
    // clear of the short end. Reverse the exact approach before sitting.
    seatSide:ground(side.x,side.z), deskEnd:ground(17.06,-7.96),
    aisle:ground(16.65,-10.23), rearAisle:ground(17.5,-11.57),
    bikeAisle:ground(23.95,-10.41), columns:ground(22.2,-11.64),
    toeTurn:ground(13.94,-11.65), toe:ground(13.94,mid),
    doorApproach:upper(26.2,mid),
    storageAisle:ground(20.2,-13.37), storageTurn:ground(20.3,-12.98),
  };
  // Resolve the narrow return into the seat in *desk-local* space. A world AABB
  // would enclose the seated actor as well as the desk at -144 degrees.
  const desk=rect(-.22,.4508,LANDLORD_DESK.width,LANDLORD_DESK.depth);
  const swing={x0:gate.x,x1:gate.x+gate.halfOpening,z0:gate.z-gate.halfOpening,z1:gate.z+gate.halfOpening};
  const fixed=[
    // Reserve the full parked row, including while visual GLBs stream in.
    {x0:19.89,x1:28.52,z0:-9.3,z1:-6.91},
    rect(29.8,-10,1.3,1.3),
    rect(14.1,-7.4,.52,.52), rect(15.4,-7.3,.52,.52), rect(21.6,-7.3,.52,.52),
    {x0:STAIR.xBottom,x1:STAIR.xTop,z0:STAIR.z0,z1:STAIR.z1},
    ...[19.3,23.4,27.5,31.4].map(x=>rect(x,-12.52,.28,.28)),
  ];
  // During sit/rise the chair moves back by .30; standing feet can be
  // anywhere on this narrow strip between the approved seat and its exit.
  const atSeat = (p:Point) => p.x>-.025 && p.x<.75 && p.z>-.325 && p.z<.025;
  function clear(a:WalkPoint,b:WalkPoint) {
    if (Math.min(a.x,b.x) < gate.x+.48 || Math.max(a.x,b.x)>31.2 ||
        Math.min(a.z,b.z)<-14.22 || Math.max(a.z,b.z)>-7.10) return false;
    if (Math.abs(a.y-b.y)>.0001 || (a.y > COURTYARD_Y+.00001 && a.y < FLOOR2_Y-.00001)) {
      // Match OpenWorldEngine.getFloorHeight's continuous 18-step ramp.
      const onRamp=(p:WalkPoint) => Math.abs(p.z-mid)<.03 &&
        p.x>=STAIR.xBottom-.025 && p.x<=STAIR.xTop+.025 &&
        Math.abs(p.y-COURTYARD_Y-(FLOOR2_Y-COURTYARD_Y)*(p.x-STAIR.xBottom)/(STAIR.xTop-STAIR.xBottom))<.03;
      return onRamp(a)&&onRamp(b);
    }
    if (a.y>FLOOR2_Y-.025) return Math.min(a.x,b.x)>=STAIR.xTop-.025 && Math.max(a.z,b.z)<-13.38;
    if (options.gateOpen?.() && intersects(a,b,swing,radius+.04)) return false;
    if (options.blockers?.some(r=>intersects(a,b,r))) return false;
    // At the toe the walker's front foot is allowed on the first tread.
    const foot = Math.max(a.x,b.x)<=STAIR.xBottom+.025 && Math.abs(a.z-mid)<.03 && Math.abs(b.z-mid)<.03;
    if (!foot && fixed.some(r=>intersects(a,b,r))) return false;
    const u=toLocal(a,anchor),v=toLocal(b,anchor);
    const sidestep = atSeat(u) && atSeat(v);
    return !intersects(u,v,desk,sidestep ? .12 : radius);
  }
  const find=createWalkGraph<keyof typeof nodes>(nodes,[
    ["desk","seatSide","deskEnd","aisle","yard","bikeAisle","parking"],
    ["aisle","gate","toeTurn","toe","stairs","landing","hall","doorApproach","room"],
    ["gate","rearAisle","columns","parking"],
    ["rearAisle","yard","columns"],
    ["columns","storageTurn","storageAisle","storage"],
  ],clear);
  function route(from:LandlordPlace|WalkPoint,to:LandlordPlace):WalkPoint[]|null {
    if (typeof from!=="string" && Math.abs(from.y-COURTYARD_Y)<.025 && atSeat(toLocal(from,anchor))) {
      const next=to==="desk" ? points.desk : nodes.seatSide;
      if (!clear(from,next)) return null;
      const rest=to==="desk" ? [] : find("seatSide",to);
      if (!rest || Math.hypot(next.x-from.x,next.z-from.z)<.0001) return rest;
      return [next,...rest];
    }
    return find(from,to);
  }
  return {points,clear,route,footGroundAt:landlordFootGroundAt};
}
