import type { LandlordLivingSnapshot } from "../../features/testbus/openworld/simulation/landlordLivingDriver";
import type { TuanAction } from "../../features/testbus/openworld/simulation/npcLife";

const actions=new Set<TuanAction>(["browse","ledger","call","coffee","inspectYard","inspectParking","inspectGate","checkHall","checkStorage","closeGate","openGate","rest","idle"]);
const targets=new Set(["desk","yard","parking","gate","hall","room","storage"]);
const modes=new Set(["seat","rise","walk","idle","sit"]);
const claims=new Set(["chair","desk","gate","roomDoor","phone","airpods","ledger","pen","keys","coffee","stairs","storage"]);
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const finite=(v:unknown,max=180):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=max;
const action=(v:unknown):v is TuanAction=>typeof v==="string"&&actions.has(v as TuanAction);
export function parseLandlordCheckpoint(raw:unknown):LandlordLivingSnapshot|undefined {
  if(!record(raw)||raw.version!==1||!Array.isArray(raw.pose)||raw.pose.length!==4||
    !raw.pose.every(v=>typeof v==="number"&&Number.isFinite(v))||
    typeof raw.mode!=="string"||!modes.has(raw.mode)||
    (raw.arrived!==null&&(typeof raw.arrived!=="string"||!targets.has(raw.arrived)))||
    !record(raw.furniture)||typeof raw.furniture.drawer!=="boolean"||typeof raw.furniture.door!=="boolean"||
    !record(raw.life))return;
  const [x,y,z,yaw]=raw.pose;
  if(x<13.15||x>31.5||y<-.02||y>3.42||z< -15.5||z> -6.75||Math.abs(yaw)>Math.PI*4)return;
  const l=raw.life;
  if(l.version!==1||l.owner!=="landlord_q10"||typeof l.seed!=="number"||l.seed!==(l.seed>>>0)||
    typeof l.period!=="number"||!Number.isInteger(l.period)||l.period< -1||l.period>15||
    typeof l.firstDone!=="boolean"||typeof l.commandSent!=="boolean"||
    (l.active!==null&&!action(l.active))||(l.claimedFor!==null&&!action(l.claimedFor))||
    !finite(l.elapsed)||!finite(l.duration)||l.elapsed>l.duration||
    !Array.isArray(l.recent)||l.recent.length>3||!l.recent.every(action)||
    !record(l.cooldowns)||Object.keys(l.cooldowns).length>actions.size||
    !Array.isArray(l.claims)||l.claims.length>10)return;
  const cooldowns:LandlordLivingSnapshot["life"]["cooldowns"]={};
  for(const [k,v] of Object.entries(l.cooldowns)){
    if(!action(k)||!finite(v,180))return;
    cooldowns[k]=v;
  }
  const reserved:LandlordLivingSnapshot["life"]["claims"]=[];
  for(const c of l.claims){
    if(!record(c)||typeof c.id!=="string"||!claims.has(c.id)||(c.state!=="reserved"&&c.state!=="using"))return;
    reserved.push({id:c.id,state:c.state});
  }
  return {
    version:1,pose:[x,y,z,yaw],mode:raw.mode as LandlordLivingSnapshot["mode"],
    arrived:raw.arrived as LandlordLivingSnapshot["arrived"],furniture:{drawer:raw.furniture.drawer,door:raw.furniture.door},
    ...(typeof raw.carryingKeys==="boolean"?{carryingKeys:raw.carryingKeys}:{}),
    ...(finite(raw.returnBeat,6.10) && raw.returnBeat>=3.54 ? {returnBeat:raw.returnBeat} : {}),
    life:{version:1,owner:l.owner,seed:l.seed,period:l.period,firstDone:l.firstDone,active:l.active,elapsed:l.elapsed,
      duration:l.duration,commandSent:l.commandSent,recent:[...l.recent],cooldowns,claims:reserved,claimedFor:l.claimedFor},
  };
}
