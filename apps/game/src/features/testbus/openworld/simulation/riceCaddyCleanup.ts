import * as T from 'three';
import {kitchenAt} from '../world/riceKitchen';
import type {RiceClosingCue} from './riceClosing';
import type {makeCaddyPhysics} from './riceCaddyPhysics';
type Physics = ReturnType<typeof makeCaddyPhysics>;
type Phase = 'walk'|'pick'|'return'|'take'|'bring'|'place';
const stand=new T.Vector3(-.012,0,2.05);
const corner=new T.Vector3(.98,0,1.26);
const sideLane=new T.Vector3(.83,0,.61);
const bringSite=new T.Vector3(.58,0,-.15);
const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1);

/** Dedicated actor ownership for the unplanned spill. Service/dialogue can
 * defer acquisition. Once acquired, collect dirty pieces into the separate
 * return dock; put the clean set down atomically at its original socket. */
export function caddyCleanup(surface:T.Group){
  let phase:Phase|undefined, work:Physics|undefined, since=0, walked=0, next=0;
  let current:T.Object3D|undefined;
  const remaining:T.Object3D[]=[];
  const feet=stand.clone(), route:T.Vector3[]=[];
  const target=new T.Vector3(), look=new T.Vector3(), dock=new T.Vector3();
  const heldOffset=new T.Vector3();
  const contactBox=new T.Box3();
  let facing=0,last=0,held=false;
  function path(points:T.Vector3[]){route.splice(0,route.length,...points.map(p=>p.clone()));next=0;}
  function standFor(to:T.Vector3) {
    if(to.z<-.54)return new T.Vector3(T.MathUtils.clamp(to.x,.28,1.7),0,Math.min(-.80,to.z-.26));
    return new T.Vector3(Math.max(.64,to.x+.24),0,to.z);
  }
  function grabNext(first=false){
    if(!remaining.length){phase='return';since=0;path([sideLane,corner,stand]);return;}
    remaining.sort((a,b)=>{
      const ax=surface.worldToLocal(a.getWorldPosition(new T.Vector3())),bx=surface.worldToLocal(b.getWorldPosition(new T.Vector3()));
      return ax.distanceToSquared(feet)-bx.distanceToSquared(feet);
    });
    current=remaining.shift();
    const to=surface.worldToLocal(current!.getWorldPosition(new T.Vector3()));
    const f=standFor(to);
    // Keep the walkway leg of the route on the street side, never between
    // the two customer seats or across the serving surface.
    path(first?[corner,sideLane,f]:[f]);phase='walk';since=0;held=false;
  }
  function cue(action:RiceClosingCue['action'],contact=0,crouch=0,travelling=false):RiceClosingCue{
    return {x:feet.x,z:feet.z,facing,travelling,contact,distance:walked,action,crouch};
  }
  // Hand placement is at the actual centre of the piece; the GLB origins
  // for two spoons sit near their handles and aren't valid grasp points.
  function centre(mesh:T.Object3D){return contactBox.setFromObject(mesh,true).getCenter(target);}
  function atPalm(palm:T.Vector3){return palm.clone().add(new T.Vector3(0,-.065,0));}
  function turnTo(point:T.Vector3) {
    surface.worldToLocal(look.copy(point));
    facing=Math.atan2(feet.z-look.z,look.x-feet.x);
  }
  function walk(dt:number){
    const to=route[next];if(!to)return true;
    const length=feet.distanceTo(to);
    if(length<.032){feet.copy(to);next++;return next>=route.length;}
    const amount=Math.min(length,dt*.94);
    facing=Math.atan2(feet.z-to.z,to.x-feet.x);
    feet.lerp(to,amount/length);walked+=amount;
    return false;
  }
  return {
    get active(){return phase!==undefined;},
    get stage(){return phase??null;},
    tick(now:number,solver:Physics|undefined,canStart:boolean,paused:boolean){
      const dt=last?Math.min(.10,Math.max(0,(now-last)/1000)):0;last=now;
      if(paused)return !!phase;
      const facility=kitchenAt(surface), pose=facility?.ambient, rig=facility?.rig;
      if(!pose||!rig||!solver)return !!phase;
      if(!phase&&canStart){
        const spill=solver.dirtySet();
        if(spill.length){
          work=solver;remaining.push(...spill);feet.copy(stand);
          walked=0;grabNext(true);
        }
      }
      if(!phase||!work)return false;
      // This is the dirty return outlet, not the food-preparation surface.
      rig.root.localToWorld(dock.set(.09,.78,-.27));
      since+=dt;
      if(phase==='walk'||phase==='return'||phase==='bring'){
        const there=walk(dt);
        const palm=pose(phase==='bring'?target.copy(feet).add(new T.Vector3(.28,-.02,0)).applyMatrix4(surface.matrixWorld):undefined,
          current?.getWorldPosition(new T.Vector3()),now/1000,dt,'right',false,cue('idle',phase==='bring'?1:0,0,!there));
        if(phase==='bring'&&palm)work.returnStock(atPalm(palm));
        if(!there)return true;
        since=0;
        phase=phase==='walk'?'pick':phase==='return'?'take':'place';
      }else if(phase==='pick'&&current){
        const point=centre(current).clone();
        if(!held)turnTo(point);
        const cleanGrip=surface.localToWorld(look.set(feet.x+.30,-.065,feet.z));
        const f=Math.min(1,since/1.16);
        const down=smooth(f/.46)*(1-smooth((f-.57)/.40));
        const localY=point.y-(surface.position.y-.734);
        const crouch=down*T.MathUtils.clamp((.84-localY)/.76,0,1);
        const hand=pose(held?cleanGrip:point,point,now/1000,dt,'right',false,
          cue('pick-cutlery',.35+.65*down,crouch));
        if(!held&&f>=.48&&hand){
          // Close the hand on the same physical piece, not a duplicate.
          // With a cramped floor pile take it within the short hand envelope.
          if(hand.distanceTo(point)<.28 || f>=.84){
            held=work.pickup(current);
            if(held)heldOffset.copy(current.getWorldPosition(new T.Vector3())).sub(point);
          }
        }
        if(held&&hand)current.position.copy(current.parent!.worldToLocal(hand.clone().add(heldOffset)));
        if(f>=1&&held){current.visible=false;grabNext();}
      }else if(phase==='take'){
        turnTo(dock);
        const hand=pose(dock,dock,now/1000,dt,'right',false,cue('idle',smooth(since/.43)));
        if(since>=.53&&hand){
          // Dirty tools are gone. A pre-set fresh holder comes from the rack.
          work.returnStock(atPalm(hand));path([corner,sideLane,bringSite]);phase='bring';since=0;
        }
      }else if(phase==='place'){
        const set=work.home.clone();set.y=.065;
        const end=surface.localToWorld(set);
        turnTo(end);
        const hand=pose(end,end,now/1000,dt,'right',false,cue('idle',smooth(since/.48)));
        if(since>=.65){
          work.returnStock();
          phase=undefined;work=undefined;current=undefined;
        }else if(hand)work.returnStock(atPalm(hand));
      }
      return true;
    }
  };
}
