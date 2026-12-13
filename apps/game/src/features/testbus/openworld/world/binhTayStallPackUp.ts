import { indoorStallAt, type IndoorStall } from "./binhTayIndoorStalls";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const fraction = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const MARKET_CART = { open: .55, parked: -.415, depth: .65, width: 1.03, grip: .35 } as const;

type Pose = { u: number; v: number; yaw: number; gait: number; walking?: boolean; stride?: number; grip: number; shut: number };
const point = (u:number,v:number,yaw:number,gait=0,grip=0,shut=0):Pose => ({u,v,yaw,gait,grip,shut});
// Keep the authored path around the trolley. Phase is in full left/right
// cycles, integrated from metres travelled rather than a clip's wall time.
const beats = [
  { at: 0, pose: point(-.52,.08,0) },
  { at: .05, pose: point(-.52,.08,Math.PI/2) },
  { at: .15, pose: point(-.45,.83,Math.PI/2) },
  { at: .19, pose: point(-.45,.83,0) },
  { at: .28, pose: point(.25,.83,0) },
  { at: .32, pose: point(.25,.83,-Math.PI/2) },
  { at: .42, pose: point(.25,.08,-Math.PI/2) },
  { at: .48, pose: point(.25,.08,0) },
  { at: .52, pose: point(.032,.08,0,0,1) },
  { at: .67, pose: point(-.933,.08,0,0,1) },
  { at: .70, pose: point(-.933,.08,Math.PI/2) },
  { at: .78, pose: point(-.94,.83,Math.PI/2) },
  { at: .81, pose: point(-.94,.83,0) },
  { at: .945, pose: point(.60,.83,0) },
  { at: 1, pose: point(.60,.83,Math.PI,0,0,1) },
] as const;

const mix = (a:number,b:number,t:number) => t===0?a:t===1?b:a+(b-a)*t;
/** The schedule gives preparation and departure deadlines, not walk durations.
 * Sample the same clock for the actor, trolley and collider, including reloads.
 * Standalone Saigon defaults to 1.6 game minutes/s; Chapter 1 runs much slower. */
export function stallPackUp(stall: IndoorStall, hour: number, secondsPerHour = 60/1.6) {
  const t = ((hour % 24) + 24) % 24;
  const { phase } = indoorStallAt(stall, t);
  if (phase === "packing") {
    const duration = Math.min(.18, 8.4/secondsPerHour);
    const q = fraction(t, stall.closes-duration, stall.closes);
    if (q === 0) return {phase,cart:MARKET_CART.open,pose:null};
    const i = beats.findIndex(b => b.at >= q);
    const a = beats[i-1], b = beats[i];
    const r=fraction(q,a.at,b.at), p=a.pose, n=b.pose;
    const pulling=p.grip===1&&n.grip===1;
    const dist=Math.hypot(n.u-p.u,n.v-p.v);
    const steps=Math.max(1, Math.round(dist/(pulling ? .32 : .46)));
    const progress=pulling?smooth(r):r;
    const pose=point(mix(p.u,n.u,progress),mix(p.v,n.v,progress),mix(p.yaw,n.yaw,smooth(r)),
      progress*steps/2,mix(p.grip,n.grip,smooth(r)),mix(p.shut,n.shut,smooth(r)));
    pose.walking=dist>0;
    pose.stride=2*dist/steps;
    return { phase, cart: mix(MARKET_CART.open, MARKET_CART.parked, smooth(fraction(q,.52,.67))), pose };
  }
  if (phase === "closing") {
    const q = fraction(t, stall.closes, stall.closes+3/60);
    return {phase, cart:MARKET_CART.parked, pose:point(.60,.83,Math.PI,0,0,1-smooth(q))};
  }
  if (phase === "leaving") {
    const age = (t-stall.closes-3/60)*secondsPerHour;
    if (age>=2.35) return {phase,cart:MARKET_CART.parked,pose:null};
    const q = fraction(age,.5,2.35);
    const yaw = mix(Math.PI,Math.atan2(1.9,.65*6*q*(1-q)),smooth(fraction(age,0,.5)));
    return {phase, cart:MARKET_CART.parked, pose:{...point(.60+smooth(q)*.65,.83+q*1.9,yaw,q*2), walking:q>0,stride:1.01}};
  }
  if (phase === "opening") {
    // Keep the cart parked until there is at least 1.98 m below the curtain.
    const q = fraction(t,stall.opens+2.25/60,stall.opens+3/60);
    return {phase, cart:mix(MARKET_CART.parked,MARKET_CART.open,smooth(q)),pose:null};
  }
  return {phase, cart:phase==="trading"?MARKET_CART.open:MARKET_CART.parked,pose:null};
}
