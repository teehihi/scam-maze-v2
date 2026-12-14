// Deterministic close-out blocking in surveyed operator space (+X = street).
// One clock owns the prop motion, contact windows and paths, including when
// jumping to a saved time. Waypoints take Hạnh around the end of the cart.
import { smooth } from './riceTrading';

const stations = [
  [1232, -.012, 2.05], [1239.05, -.012, 2.05],
  [1239.83, -.155, 1.59], [1240.56, -.155, 1.59],
  [1241.03, -.14, .94], [1242.02, 1.46, .94],
  [1242.77, 1.36, 1.92], [1243.56, 1.36, 1.92],
  [1244.66, 1.36, 1.92], [1245.63, 1.33, 2.05],
  [1247.14, 1.33, 2.05], [1247.95, 1.33, 1.04],
] as const;
export const ricePushAnchor = { x:.13, y:.815, z:.397, spread:.17 } as const;
export const riceTarpGripSpread = .21;
const progress = (minute:number, from:number, to:number) => smooth((minute-from)/(to-from));
const contact = (minute:number, start:number, grab:number, release:number, end:number) =>
  progress(minute,start,grab)*(1-progress(minute,release,end));

export type RiceClosingCue = {
  x:number; z:number; facing:number; travelling:boolean; distance:number;
  action:'idle'|'wipe'|'fold'|'push'|'tarp'|'pick-cutlery'; contact:number; crouch?:number;
};

export function riceClosingCue(minute:number,park:number):RiceClosingCue {
  let i=1,distance=0;
  for(;i<stations.length-1 && minute>=stations[i][0];i++){
    distance+=Math.hypot(stations[i][1]-stations[i-1][1],stations[i][2]-stations[i-1][2]);
  }
  const [from,x0,z0]=stations[i-1], [to,x1,z1]=stations[i];
  const f=progress(minute,from,to), segment=Math.hypot(x1-x0,z1-z0);
  let x=x0+(x1-x0)*f, z=z0+(z1-z0)*f;
  if(minute>=1242.02)x-=.56*park;
  let travelling=segment>.01&&f>0&&f<1;
  let facing=travelling?Math.atan2(z0-z1,x1-x0):minute>=1242.02?Math.PI:0;
  let action:RiceClosingCue['action']='idle', blend=0;
  if(minute>=1236.80&&minute<1237.46){
    action='wipe'; blend=contact(minute,1236.8,1237,1237.29,1237.46);
  } else if(minute>=1239.83&&minute<1240.56){
    action='fold'; facing=-.16; blend=contact(minute,1239.83,1240,1240.32,1240.56);
  } else if(minute>=1242.77&&minute<1243.56){
    action='push'; blend=contact(minute,1242.77,1243,1243.42,1243.56);
    travelling=minute>1243&&minute<1243.42;
    if(travelling){ distance+=.56*park; facing=Math.PI; }
  } else if(minute>=1245.63&&minute<1247.14){
    action='tarp'; blend=contact(minute,1245.63,1246.5,1246.69,1247.14);
  }
  return { x,z,facing,travelling,distance:distance+segment*f,action,contact:blend };
}

/** Turn the whole rig using its anatomical forward, not the angle baked into
 * a tray-carrying take. Three.js positive Y rotates +X towards -Z. */
export function ricePushTurn(bakedX:number,bakedZ:number,targetX:number,targetZ:number) {
  const delta=Math.atan2(bakedZ,bakedX)-Math.atan2(targetZ,targetX);
  return Math.atan2(Math.sin(delta),Math.cos(delta));
}
