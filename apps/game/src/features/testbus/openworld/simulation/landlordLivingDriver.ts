import * as T from "three";
import { createTuanLife, type TuanTarget, type TuanLifeSnapshot } from "./npcLife";
import type { createLandlordNavigation } from "./landlordNavigation";
import { LANDLORD_CHAIR_PATROL_TRAVEL } from "./landlordFurniture";
import { commandLandlordStorage, KEY_PICKUP_SECONDS, LANDLORD_KEY_FACING, landlordKeyBeat, type LandlordKeysVisual, type LandlordStoragePort } from "./landlordKeys";
import { landlordMotionPace, type createLandlordMobility } from "./landlordMobility";

type StepMode = "seat" | "rise" | "walk" | "idle" | "sit";
type Point = {x:number;y:number;z:number};
type Navigation = ReturnType<typeof createLandlordNavigation>;
type Mobility = ReturnType<typeof createLandlordMobility>;
export interface LandlordGatePort {
  state(): {open:boolean;blocked:boolean;sweeping?:boolean};
  command(value: "open" | "close" | null): void;
}
export interface LandlordLivingInput {
  dt:number;time:number;hour:number;narrative:boolean;engaged:boolean;playerNearby:boolean;rain:number;
  player:Point; animate?:boolean;
  /** S09 brings him to work. S10 waits for the player before the key turn. */
  returnVisit?: "stage" | "meet";
}

const CLOSE_START=3.54, WAIT_FOR_LEAF=4.30, KEY_RELEASED=6.10;
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
const curve=(v:number)=>v*v*(3-2*v);
const clamp=(v:number)=>Math.min(1,Math.max(0,v));

/** Visible locomotion only walks sampled nav segments. Story keeps the
 * approved seat authoritative; dialogue pauses and later resumes a route. */
export function createLandlordLivingDriver(root:T.Group, nav:Navigation, body:Mobility, gate?:LandlordGatePort, storage?:LandlordStoragePort) {
  const life=createTuanLife(46214,{ledger:true,calls:true,coffee:true,storage:!!storage});
  const home=root.position.clone(), yaw=root.rotation.y;
  const forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const lead=home.clone();
  const next=new T.Vector3();
  const chairTravel=LANDLORD_CHAIR_PATROL_TRAVEL;
  let mode:StepMode="seat", transition=0, travelled=0, speed=0, wanted:TuanTarget|null=null;
  let arrived:TuanTarget|undefined="desk", path:Point[]=[];
  let seatAdvance=0, recoveryClock=0, walkTurn=0, gateCommand:"open"|"close"|null=null;
  let pendingHome=false, movementSpeed=0, stairDirection=0;
  let returnBeat=0, routeBlockedFor=0;
  let carryingKeys=false,keyPickup=0,keyReturn=0,doorPending=false;
  const keysVisual:LandlordKeysVisual={seatBeat:0, lowering:false, carrying:false, lockBeat:-1};
  const bookkeeping={drawer:false,door:false};
  function resetRoute(){path=[];wanted=null;recoveryClock=0;}
  function turnTo(target:number,dt:number){
    const delta=wrap(target-root.rotation.y);
    root.rotation.y=wrap(root.rotation.y+T.MathUtils.clamp(delta,-dt*3.0,dt*3.0));
    return delta;
  }
  function setGate(command:"open"|"close"|null){
    if(command===gateCommand)return;
    gateCommand=command;gate?.command(command);
  }
  const capture=()=>{
    body.captureSeated();
    // The bench and desktop do not move with the actor.
    seatAdvance=T.MathUtils.clamp(body.seatLead(),.10,.13);
    lead.copy(home).addScaledVector(forward,-chairTravel+seatAdvance);
  };
  function moveToward(p:Point,dt:number,player:Point,narrative:boolean){
    const dx=p.x-root.position.x,dz=p.z-root.position.z;
    const distance=Math.hypot(dx,dz);
    if(distance<.012){
      root.position.set(p.x,p.y,p.z);
      return true;
    }
    const angle=turnTo(Math.atan2(dx,dz),dt);
    // Avoid walking through a grounded Alex standing in the next step.
    const ahead=(player.x-root.position.x)*dx/distance+(player.z-root.position.z)*dz/distance;
    const side=Math.abs((player.x-root.position.x)*dz/distance-(player.z-root.position.z)*dx/distance);
    const blocked=Math.abs(player.y-root.position.y)<.75 && ahead>=0 && ahead<.78 && side<.56;
    const slope=Math.abs(p.y-root.position.y)/Math.max(.15,distance);
    const following=path[1];
    const corner=following?wrap(Math.atan2(following.x-p.x,following.z-p.z)-Math.atan2(dx,dz)):undefined;
    const stairs=slope>.35;
    stairDirection=stairs?Math.sign(p.y-root.position.y):0;
    const pace=landlordMotionPace({distance,angle,corner,stairs,blocked,narrative});
    speed=T.MathUtils.damp(speed,pace,blocked?16:pace<speed?10:6.5,dt);
    const step=blocked ? 0 : Math.min(distance,speed*dt);
    movementSpeed=step/Math.max(dt,.0001);
    const nextStep=step/distance;
    next.set(root.position.x+dx*nextStep,T.MathUtils.lerp(root.position.y,p.y,nextStep),root.position.z+dz*nextStep);
    if(step>0&&!nav.clear(root.position,next)){speed=0;return false;}
    root.position.copy(next);
    travelled+=step;walkTurn=angle;
    return false;
  }
  const footGroundAt=(x:number,z:number)=>nav.footGroundAt(x,z,root.position.y);
  function tickInternal(input:LandlordLivingInput){
    const dt=T.MathUtils.clamp(input.dt,0,.20);
    movementSpeed=0;stairDirection=0;
    keysVisual.seatBeat=0;keysVisual.lowering=false;keysVisual.lockBeat=-1;
    const apply:Mobility["apply"] = pose=>{if(input.animate!==false)body.apply({
      ...pose,dt,speed:movementSpeed,stairDirection,groundAt:footGroundAt,
    });};
    const currentGate=gate?.state();
    const returning = !!input.returnVisit && !input.narrative && !!storage && body.canWalk;
    if (!returning) {returnBeat=0;routeBlockedFor=0;}
    // No teleport and no key conjured in a hallway. A patrol away from
    // the desk must come back and pick up the real set before heading out.
    const staging = returning && !input.engaged;
    const fetchKeys = staging && !carryingKeys && mode!=="seat";
    const frame=life.update({dt,hour:input.hour,narrative:input.narrative || staging,dialogue:input.engaged,
      playerNearby:input.playerNearby,rain:input.rain,at:arrived,atTarget:!arrived?false:undefined,
      gateOpen:currentGate?.open,gateBlocked:currentGate?.blocked},
      staging && !fetchKeys ? "checkStorage" : undefined);
    setGate(frame.gateCommand);
    if(!body.canWalk) return {mode:"seat" as const,action:"browse" as const,busy:false};
    pendingHome=input.narrative;
    if(storage){
      if(staging && frame.action==="checkStorage" && arrived==="storage" && carryingKeys) {
        routeBlockedFor=0;
        const aligned=Math.abs(turnTo(LANDLORD_KEY_FACING,dt))<.18;
        const near=input.returnVisit==="meet" && Math.abs(input.player.y-root.position.y)<.85 &&
          Math.hypot(input.player.x-root.position.x,input.player.z-root.position.z)<5.1;
        // Only the close/lock half of the existing key performance. Never
        // open this private door for the sake of replaying a scripted beat.
        if(aligned && (near || returnBeat>0) && returnBeat<KEY_RELEASED) {
          const leafMoving=storage.state().progress>1e-6;
          returnBeat=Math.min(leafMoving?WAIT_FOR_LEAF:KEY_RELEASED,(returnBeat || CLOSE_START)+dt);
          keysVisual.lockBeat=returnBeat;
          keysVisual.keyhole=storage.keyholeWorld(keysVisual.keyhole);
          commandLandlordStorage(storage,landlordKeyBeat(returnBeat).operation);
          doorPending=!storage.state().locked;
        }
        if(returnBeat>=KEY_RELEASED)life.completeScheduledFirst("checkStorage",input.hour);
        apply({mode:"idle",time:input.time,groundY:root.position.y,quiet:true});
        return {mode:"idle" as const,action:frame.action,busy:returnBeat<KEY_RELEASED};
      }
      if(frame.action==="checkStorage"&&arrived==="storage"&&frame.priority==="routine"){
        const aligned=Math.abs(turnTo(LANDLORD_KEY_FACING,dt))<.18;
        // Resume the work at its checkpoint; never turn the latch from afar.
        if(aligned&&carryingKeys){
          keysVisual.lockBeat=frame.elapsed;
          keysVisual.keyhole=storage.keyholeWorld(keysVisual.keyhole);
          keysVisual.handle=storage.handleWorld?.(keysVisual.handle);
          commandLandlordStorage(storage,landlordKeyBeat(frame.elapsed).operation);
          doorPending=true;
          if(frame.elapsed>5.56&&storage.state().locked)doorPending=false;
        }
        apply({mode:"idle",time:input.time,groundY:root.position.y,quiet:true});
        return {mode:"idle" as const,action:frame.action,busy:true};
      }
      if(doorPending&&frame.action!=="checkStorage"){
        commandLandlordStorage(storage,"lock");
        doorPending=!storage.state().locked;
      }
      if(mode==="seat"&&frame.target==="storage"&&!carryingKeys&&!input.engaged){
        keyPickup=Math.min(KEY_PICKUP_SECONDS,keyPickup+dt);
        keysVisual.seatBeat=keyPickup/KEY_PICKUP_SECONDS;
        if(keyPickup>=KEY_PICKUP_SECONDS){carryingKeys=true;keyReturn=0;keyPickup=0;}
        return {mode:"seat" as const,action:"idle" as const,elapsed:0,busy:true};
      }
      if(mode==="seat"&&carryingKeys&&frame.target!=="storage"){
        keyReturn=Math.min(KEY_PICKUP_SECONDS,keyReturn+dt);
        keysVisual.lowering=true;keysVisual.seatBeat=keyReturn/KEY_PICKUP_SECONDS;
        if(keyReturn>=KEY_PICKUP_SECONDS){carryingKeys=false;keyReturn=0;}
        return {mode:"seat" as const,action:"idle" as const,elapsed:0,busy:true};
      }
      if(frame.target!=="storage")keyPickup=0;
    }
    if(mode==="seat"&&frame.target&&frame.target!=="desk"){
      capture();mode="rise";transition=0;arrived=undefined;resetRoute();
    }
    if(mode==="seat")return {mode,action:frame.action,elapsed:frame.elapsed,busy:false};
    if(mode==="rise"){
      transition=clamp(transition+dt/1.20);
      const rise=clamp((transition-.26)/.74);
      root.position.copy(home)
        .addScaledVector(forward,-chairTravel*curve(clamp(transition/.26)))
        .addScaledVector(forward,curve(rise)*seatAdvance);
      root.rotation.y=yaw;
      apply({mode:"rise",progress:rise,groundY:home.y,time:input.time});
      if(transition>=1){mode="idle";resetRoute();}
      return {mode:"rise" as const,action:frame.action,busy:true};
    }
    if(mode==="sit"){
      transition=clamp(transition+dt/1.20);
      const sit=clamp(transition/.74);
      root.position.copy(lead)
        .addScaledVector(forward,-curve(sit)*seatAdvance)
        .addScaledVector(forward,chairTravel*curve(clamp((transition-.74)/.26)));
      root.rotation.y=yaw;
      apply({mode:"sit",progress:sit,groundY:home.y,time:input.time});
      if(transition>=1){mode="seat";arrived="desk";speed=0;resetRoute();}
      return {mode:"sit" as const,action:frame.action,busy:true};
    }
    if(frame.priority==="dialogue"||frame.priority==="player"){
      speed=T.MathUtils.damp(speed,0,13,dt);
      turnTo(Math.atan2(input.player.x-root.position.x,input.player.z-root.position.z),dt);
      apply({mode:"idle",time:input.time,groundY:root.position.y,quiet:true});
      return {mode:"idle" as const,action:frame.action,busy:false};
    }
    const target=frame.target;
    if(target&&target!==arrived){
      if(wanted!==target || (path.length===0 && recoveryClock<=0)){
        wanted=target;
        // The nav graph routes to the approved desk; insert the .3m seat
        // transition landing point rather than walking into the chair.
        const plan=nav.route(root.position,target);
        path=plan ? [...plan] : [];
        if(target==="desk"&&path.length)path[path.length-1]=lead.clone();
        if(target==="desk"&&root.position.distanceToSquared(lead)<.025)path=[];
        recoveryClock=1.2;
      }
      recoveryClock-=dt;
      if(path.length){
        mode="walk";
        const reached=moveToward(path[0],dt,input.player,input.narrative || staging);
        arrived=undefined;
        if(reached)path.shift();
        if(reached&&!path.length&&target!=="desk"){
          mode="idle";arrived=target;speed=0;resetRoute();
        }
        if(reached&&!path.length&&target==="desk"){
          mode="idle";
        }
      }
      if(!path.length&&target==="desk"&&root.position.distanceToSquared(lead)<.025){
        const delta=turnTo(yaw,dt);
        if(Math.abs(delta)<.085){mode="sit";transition=0;}
      }
    }else{
      mode="idle";speed=T.MathUtils.damp(speed,0,11,dt);
    }
    // A future map edit can make the target unreachable. Keep the existing
    // interaction available where he stopped, without faking a key action.
    routeBlockedFor=staging && target && !movementSpeed ? routeBlockedFor+dt : 0;
    apply(mode==="walk"?{mode:"walk",distance:travelled,time:input.time,groundY:root.position.y}
      :{mode:"idle",time:input.time,groundY:root.position.y});
    return {mode,action:frame.action,busy:mode==="sit",turn:walkTurn};
  }
  return {
    tick(input:LandlordLivingInput){
      const result=tickInternal(input);
      keysVisual.carrying=carryingKeys;
      return {...result,keys:keysVisual};
    }, get transition(){return transition;}, get mode(){return mode;}, get atDesk(){return mode==="seat";}, get returningForStory(){return pendingHome&&mode!=="seat";},
    get readyForReturn() {return !storage || !body.canWalk || returnBeat>=KEY_RELEASED || routeBlockedFor>6;},
    snapshot():LandlordLivingSnapshot{return {version:1 as const,...(returnBeat>0?{returnBeat}:{}),life:life.snapshot(),pose:[root.position.x,root.position.y,root.position.z,root.rotation.y],
      arrived:arrived??null,mode,carryingKeys,furniture:{...bookkeeping}};},
    setFurniture(drawer:boolean,door:boolean){bookkeeping.drawer=drawer;bookkeeping.door=door;},
    restore(snapshot: LandlordLivingSnapshot | undefined){
      if(!snapshot||snapshot.version!==1||!Array.isArray(snapshot.pose)||snapshot.pose.length!==4||
          !snapshot.pose.every(Number.isFinite))return false;
      const [x,y,z,heading]=snapshot.pose;
      // Checkpoint data never moves a hero outside the lodging parcel.
      if(x<13.5||x>30.8||y<-.02||y>3.4||z< -15.3||z> -6.9||Math.abs(heading)>Math.PI*4)return false;
      if(snapshot.mode!=="seat"&&!nav.clear({x,y,z},{x,y,z}))return false;
      if(!life.restore(snapshot.life))return false;
      carryingKeys=!!snapshot.carryingKeys;
      bookkeeping.drawer = snapshot.furniture.drawer;
      bookkeeping.door = snapshot.furniture.door;
      if(snapshot.mode!=="seat"&&body.canWalk){
        capture();root.position.set(x,y,z);root.rotation.y=heading;mode="idle";resetRoute();
        const savedPoint=snapshot.arrived?nav.points[snapshot.arrived]:undefined;
        arrived=savedPoint&&root.position.distanceToSquared(savedPoint as T.Vector3)<.014&&snapshot.arrived!=="desk" ? snapshot.arrived??undefined : undefined;
      }
      returnBeat=arrived==="storage" && carryingKeys && snapshot.returnBeat!==undefined &&
        snapshot.returnBeat>=CLOSE_START && snapshot.returnBeat<=KEY_RELEASED ? snapshot.returnBeat : 0;
      // A cold load starts with a closed but unlocked door. Recover a
      // completed lock without repeating its animation or bypassing a sweep.
      if(storage && landlordKeyBeat(returnBeat).operation==="lock"){
        commandLandlordStorage(storage,"lock");
        doorPending=!storage.state().locked;
        if(doorPending)returnBeat=WAIT_FOR_LEAF;
      }
      return true;
    },
    dispose(){setGate(null);life.dispose();body.dispose();}
  };
}

export interface LandlordLivingSnapshot {
  version:1; life:TuanLifeSnapshot; pose:number[]; mode:StepMode;
  arrived:TuanTarget|null; carryingKeys?:boolean; returnBeat?:number; furniture:{drawer:boolean;door:boolean};
}
