import { Quaternion, Vector3 } from 'three';
import type { RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { kitchenOffset } from '../world/riceKitchen';

// Blocking space: metres relative to the table centre, y=0 on the pavement.
// All ranges are unpaused seconds, never wall time or animation frame counts.
export const putDown = 9.06;
export const returnAt = putDown + 1.85;
export const backAtCart = returnAt + 3.66;
const pi = Math.PI;
const up = new Vector3(0,1,0);
const v = (x:number,y:number,z:number) => new Vector3(x,y,z);
const yaw = (r:number) => new Quaternion().setFromAxisAngle(up,r);
function ease(t:number, start:number, end:number) {
  const f = Math.max(0,Math.min(1,(t-start)/(end-start)));
  return f * f * (3-2*f);
}
function gate(t:number, a:number,b:number,c:number,d:number) {
  return ease(t,a,b) * (1-ease(t,c,d));
}
function counter(x:number,y:number,z:number) {
  return v(kitchenOffset.x+z,y,kitchenOffset.z-x);
}

// Analytic 2-link solve with an explicit anatomical bend pole. A bad target
// stays observable as a nonzero gap; never stretch the bones to conceal it.
function bend(base:Vector3,target:Vector3,pole:Vector3,upper:number,lower:number) {
  const axis = target.clone().sub(base);
  const raw = axis.length();
  const d = Math.max(Math.abs(upper-lower)+1e-5,Math.min(upper+lower-1e-5,raw));
  axis.normalize();
  const mid = (upper*upper-lower*lower+d*d)/(2*d);
  const rise = Math.sqrt(Math.max(0,upper*upper-mid*mid));
  const perp = pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  return {
    base, hinge: base.clone().addScaledVector(axis,mid).addScaledVector(perp,rise),
    end: base.clone().addScaledVector(axis,d), miss: Math.abs(d-raw),
  };
}

// Each stride includes a double-support window. Left and right soles are
// independently pinned until lift-off, including both quarter turns at the cart.
type Step = [start:number,end:number,x:number,z:number,heading:number];
function sole(t:number,initial:Step,steps: Step[]) {
  let from = initial;
  for (const to of steps) {
    if (t <= to[0]) break;
    if (t >= to[1]) { from = to; continue; }
    const f = ease(t,to[0],to[1]);
    return { ankle: v(from[2],.073,from[3]).lerp(v(to[2],.073,to[3]),f)
      .addScaledVector(up,.051 * 4*f*(1-f)), heading: from[4] + (to[4]-from[4])*f };
  }
  return {ankle:v(from[2],.073,from[3]),heading:from[4]};
}
function walk(t:number,x:number) {
  const a=returnAt;
  const left = sole(t,[0,0,.012,1.935,pi/2],[
    [5.86,6.22,-.248,1.88,2.6],[6.67,7.06,-.197,1.24,pi],[7.53,7.93,x-.10,.692,pi],
    [a+.38,a+.78,x+.104,1.069,pi*2],[a+1.24,a+1.64,.004,1.697,pi*2],
    [a+2.1,a+2.49,.012,1.935,pi*2.5],
  ]);
  const right = sole(t,[0,0,-.012,2.165,pi/2],[
    [6.26,6.63,-.018,1.618,pi],[7.10,7.49,x+.077,.899,pi],[7.97,8.21,x+.102,.767,pi],
    [a,a+.34,x-.183,.906,pi*1.56],[a+.82,a+1.20,-.219,1.387,pi*2],
    [a+1.68,a+2.06,-.174,2.03,pi*2],[a+2.54,a+2.88,-.012,2.165,pi*2.5],
  ]);
  const heading = pi/2 + pi/2*ease(t,6.04,6.72) + pi*ease(t,a,a+.78) + pi/2*ease(t,a+1.95,a+2.86);
  return {left,right,heading};
}

const pans = {
  pork: [.343,-.144], braised: [.616,-.144], chicken: [.343,.127], egg: [.616,.127],
} as const;
const transfers = [
  {parts:['rice1','rice2','rice3'],start:.84,duration:1.26,offset:.024},
  {parts:['rice4','rice5','rice6'],start:2.10,duration:1.26,offset:-.024},
  {parts:['main1','main2','main3','main4'],start:3.69,duration:1.68,offset:0},
] as const;
export type PortionCue = {parts:readonly string[], visible:boolean, delta:Vector3};

function kitchenWork(t:number,dish:RiceDish,prep:Vector3,prepYaw:number) {
  const paddle = {grip:counter(-.497,1.085,-.265),pitch:.28,yaw:0,roll:.04};
  const tongs = {grip:counter(.351,.944,-.219),pitch:.08,yaw:-.25,roll:0};
  // Seat the top ceramic plate from the left stack before the first scoop.
  // Both cucumber portions stay on the plate when it moves.
  const half = counter(.053,.889,.145).lerp(prep,ease(t,.45,.93));
  half.y += .152*gate(t,.41,.58,.78,.99);
  const plateOffset = half.clone().sub(prep);
  const portions: PortionCue[] = [{parts:['greens1','greens2'], visible:true, delta:plateOffset}];
  for (const lift of transfers) {
    const rice = lift.start < 3.5;
    const f = (t-lift.start)/lift.duration;
    const to = v(rice?-.045:.046,rice?.025:.031,rice?.003+lift.offset:.018)
      .applyAxisAngle(up,prepYaw).add(prep);
    const [x,z] = pans[dish];
    const from = rice ? counter(-.497+lift.offset,1.037,-.042) : counter(x,.928,z);
    const delta = new Vector3();
    portions.push({parts:lift.parts,visible:f>=.22,delta});
    if (f < 0 || f > 1) continue;
    const take = ease(f,.22,.67);
    const travel = gate(f,0,.22,.67,1);
    const tip = from.clone().lerp(to,take);
    // Clear the pot lip and other dishes before crossing over the prep surface.
    tip.y += (rice?.169:.122)*gate(f,.22,.35,.47,.67);
    if (f>=.22 && f<.67) delta.copy(tip).sub(to);
    const tool = rice ? paddle : tongs;
    const angle = rice ? .22 + .47*gate(f,.46,.67,.73,1) : .39;
    // Work in blade space, not the handle's projected distance. The rice
    // sits on the paddle, while the tongs grip above the main's centre.
    const length = rice ? .139 : .151;
    const drop = rice ? .032 : .016;
    const contact = rice ? -.020 : .008;
    const dest = tip.clone().add(v(-length*Math.cos(angle)+drop*Math.sin(angle),
      contact + length*Math.sin(angle)+drop*Math.cos(angle),0));
    tool.grip.lerp(dest,travel);
    tool.pitch += (angle-tool.pitch)*travel;
    tool.yaw *= 1-travel;
    tool.roll *= 1-travel;
    // Tool arcs before grasp/release. Do not go through the pot when resetting.
    tool.grip.y += .142*gate(f,.67,.78,.83,1)+.07*gate(f,0,.08,.12,.22);
  }
  return {paddle,tongs,portions,plateOffset,plateRim:half.add(v(-.113,.016,0))};
}

export interface ServingLocation {
  x: number;
  z: number;
  height: number;
  yaw: number;
  dish: RiceDish;
}

/** No scene objects or visual stand-ins are created here. This is also the
 * acceptance rig for the approved actor once her design is recovered. */
export function sampleRiceService(t:number, table:ServingLocation) {
  const {left,right,heading} = walk(t,table.x);
  const forward = v(Math.sin(heading),0,Math.cos(heading));
  const lateral = v(forward.z,0,-forward.x);
  const root = left.ankle.clone().lerp(right.ankle,.5);
  const plateDown = gate(t,8.13,8.93,putDown+.08,putDown+.88);
  const reach = gate(t,.37,.78,5.84,6.34);
  const atRice = gate(t,.55,.99,3.09,3.78);
  const atMain = gate(t,3.20,3.9,4.38,5.17);
  // Wait until the tongs are parked. Both hands must already grip
  // the rolled edge before the tray starts moving, and must follow it
  // until it has had time to settle on the tabletop.
  const carrying = gate(t,5.37,5.74,putDown+.07,putDown+.51);
  const offer = gate(t,putDown+.33,putDown+.8,returnAt-.39,returnAt+.03);
  root.y = .808 - .058*plateDown - .022*reach;
  root.z += .082*atRice-.071*atMain;
  // Maintain extension reserve on the planted leg at stride extremes.
  const hips = [root.clone().addScaledVector(lateral,.091),root.clone().addScaledVector(lateral,-.091)];
  for (const [i,foot] of [left,right].entries()) {
    const d = Math.hypot(hips[i].x-foot.ankle.x,hips[i].z-foot.ankle.z);
    root.y = Math.min(root.y,foot.ankle.y+Math.sqrt(Math.max(0,.751**2-d*d)));
  }
  const torso = .074+.353*gate(t,.00,.41,.49,.87)+.201*reach+.095*atMain+.57*plateDown+.066*offer;
  const spine = forward.clone().multiplyScalar(Math.sin(torso)).addScaledVector(up,Math.cos(torso));
  const chest = root.clone().addScaledVector(spine,.466);
  const eyes = chest.clone().addScaledVector(spine,.202).addScaledVector(forward,.052);
  const prep = counter(-.017,kitchenOffset.top+.001,-.134);
  const prepYaw = table.yaw-pi/2;
  const work = kitchenWork(t,table.dish,prep,prepYaw);
  const raise = ease(t,5.76,6.07), set = ease(t,8.11,putDown);
  const trayPos = prep.clone().lerp(root.clone().addScaledVector(forward,.358)
    .addScaledVector(up,.218),raise).lerp(v(table.x,table.height,table.z),set);
  const trayYaw = (1-set)*(prepYaw+(heading-pi/2)*raise)+set*table.yaw;
  const tray = {position:trayPos,quaternion:yaw(trayYaw)};

  function side(sign:1|-1,foot:ReturnType<typeof sole>,hip:Vector3) {
    hip.y = root.y;
    const leg = bend(hip,foot.ankle,v(Math.sin(foot.heading),0,Math.cos(foot.heading)),.381,.378);
    const shoulder = chest.clone().addScaledVector(lateral,sign*.175);
    const armSwing = (foot.ankle.z-root.z)*.58*gate(t,returnAt,returnAt+.37,returnAt+2.3,backAtCart);
    const palm = shoulder.clone().addScaledVector(up,-.568).addScaledVector(lateral,.047*sign)
      .addScaledVector(forward,.088 + armSwing);
    const rest = counter(sign*.145,.871,-.268);
    palm.lerp(rest,gate(t,sign===1?-.41:0,sign===1?0:.41,5.55,5.89));
    if (sign===-1) palm.lerp(work.paddle.grip,gate(t,.40,.84,3.36,3.71));
    else {
      palm.lerp(work.plateRim,gate(t,0,.41,.99,1.31));
      palm.lerp(work.tongs.grip,gate(t,3.28,3.69,5.37,5.63));
    }
    // setting.glb is centred on the plate, not the tray: the rolled
    // edges have a flat top at y=15mm, z=-159mm and +139mm. Resolve
    // the serving side in tray space before following its actual turn.
    const seatSide = Math.sign(table.x);
    const rim = v(-seatSide*.066, .015, -.01 - seatSide*sign*.149)
      .applyQuaternion(tray.quaternion).add(trayPos);
    palm.lerp(rim,carrying);
    if (sign===-1) palm.lerp(chest.clone().addScaledVector(forward,.404)
      .addScaledVector(up,-.323).addScaledVector(lateral,-.11),offer);
    // Arc up to the lip after parking the tongs. Withdraw over the table,
    // not down through it while receding towards the cart.
    palm.y += .042*gate(t,5.37,5.55,5.57,5.74)
      + .161*gate(t,putDown+.07,putDown+.37,putDown+.39,putDown+.73);
    const pole = lateral.clone().multiplyScalar(sign*.67).addScaledVector(up,-1).addScaledVector(forward,-.44);
    const arm = bend(shoulder,palm,pole,.291,.352);
    return {arm, leg, soleYaw:foot.heading};
  }
  const gaze = new Vector3().lerpVectors(prep,work.paddle.grip,atRice).lerp(work.tongs.grip,atMain)
    .lerp(trayPos,carrying).lerp(v(Math.sign(table.x)*.53,1.14,0),offer);
  return {serviceTime:t,root,eyes,heading,gaze,tray,work,carrying,offer,left:side(1,left,hips[0]),right:side(-1,right,hips[1])};
}
export type RiceServicePose = ReturnType<typeof sampleRiceService>;
