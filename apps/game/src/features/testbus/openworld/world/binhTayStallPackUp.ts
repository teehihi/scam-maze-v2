import { indoorStallAt, type IndoorStall } from "./binhTayIndoorStalls";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const fraction = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const MARKET_CART = { open: .55, parked: -.415, depth: .65, width: 1.03, grip: .35 } as const;

type Pose = { u: number; v: number; yaw: number; gait: number; walking?: boolean; grip: number; shut: number };
const work: Pose = {u:-.52, v:.08, yaw:0, gait:0, grip:0, shut:0};
const point = (u:number,v:number,yaw:number,gait=0,grip=0,shut=0):Pose => ({u,v,yaw,gait,grip,shut});
const beats = [
  { at: 0, pose: work },
  { at: .15, pose: work },
  { at: .22, pose: point(-.45,.83,Math.PI/2,1) },
  { at: .33, pose: point(.25,.83,0,2) },
  { at: .46, pose: point(.25,.08,-Math.PI/2,3) },
  { at: .52, pose: point(.032,.08,0,3.45,1) },
  { at: .67, pose: point(-.933,.08,0,5.35,1) },
  { at: .73, pose: point(-.94,.83,Math.PI/2,6.6) },
  { at: .91, pose: point(.60,.83,0,9.45) },
  { at: 1, pose: point(.60,.83,Math.PI,9.45,0,1) },
] as const;

const mix = (a:number,b:number,t:number) => t===0?a:t===1?b:a+(b-a)*t;
/** Keep the checkout actor on the aisle side before the leaf moves. The cart
 * is fully behind the opening and stays there in every saved closed state. */
export function stallPackUp(stall: IndoorStall, hour: number) {
  const t = ((hour % 24) + 24) % 24;
  const { phase } = indoorStallAt(stall, t);
  if (phase === "packing") {
    const q = fraction(t, stall.closes-.18, stall.closes);
    const i = beats.findIndex(b => b.at >= q);
    const a = beats[Math.max(0,i-1)], b = beats[Math.max(1,i)];
    const r=fraction(q,a.at,b.at), p=a.pose, n=b.pose;
    const pose=point(mix(p.u,n.u,p.grip===1&&n.grip===1?smooth(r):r),mix(p.v,n.v,r),mix(p.yaw,n.yaw,smooth(r)),
      mix(p.gait,n.gait,r),mix(p.grip,n.grip,smooth(r)),mix(p.shut,n.shut,smooth(r)));
    pose.walking = p.u!==n.u || p.v!==n.v;
    return { phase, cart: mix(MARKET_CART.open, MARKET_CART.parked, smooth(fraction(q,.52,.67))), pose };
  }
  if (phase === "closing") {
    const q = fraction(t, stall.closes, stall.closes+3/60);
    return {phase, cart:MARKET_CART.parked, pose:point(.60,.83,Math.PI,9.45,0,1-smooth(q))};
  }
  if (phase === "leaving") {
    const q = fraction(t, stall.closes+3/60, stall.closes+3/60+.10);
    return {phase, cart:MARKET_CART.parked, pose:{...point(.60+smooth(q)*.65,.83+q*1.9,Math.PI*.28, q*4), walking:true}};
  }
  if (phase === "opening") {
    // Keep the cart parked until there is at least 1.98 m below the curtain.
    const q = fraction(t,stall.opens+2.25/60,stall.opens+3/60);
    return {phase, cart:mix(MARKET_CART.parked,MARKET_CART.open,smooth(q)),pose:null};
  }
  return {phase, cart:phase==="trading"?MARKET_CART.open:MARKET_CART.parked,pose:null};
}
