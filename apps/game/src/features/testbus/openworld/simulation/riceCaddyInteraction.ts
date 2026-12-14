import * as T from 'three';
import type {OpenWorldEngine} from '../world/OpenWorldEngine';
import type {CaddyImpact, CaddyTuning} from './riceCaddyPhysics';

type Engine = typeof import('./riceCaddyPhysics'); // module type only
type Physics = ReturnType<Engine['makeCaddyPhysics']>;
const clips:Record<CaddyImpact,string>={steel:'caddy-steel',bamboo:'bamboo',table:'caddy-table'};
export function mountCaddyInteraction(world:OpenWorldEngine,props:T.Group,furniture:T.Object3D,enabled:()=>boolean,gain:()=>number){
  if(import.meta.env.DEV&&new URLSearchParams(location.search).has('caddyStatic'))return;
  const found=props.children.find(node=>node.name.startsWith('Ống đũa'));
  if(!(found instanceof T.Group))return;
  const caddy=found;
  const dev=import.meta.env.DEV&&new URLSearchParams(location.search).has('caddyQA');
  let solver:Physics|undefined, pending=false, disposed=false, raf=0, last=0;
  const canvas=world.renderer?.domElement;
  const controller=new AbortController(),ray=new T.Raycaster(),p=new T.Vector3(),dir=new T.Vector3();
  const audio=new Map<CaddyImpact,HTMLAudioElement[]>();
  // Three short edits of CC0 field recordings, one per contact family.
  function play(kind:CaddyImpact,strength:number){
    const level=gain();
    if(level<=0||typeof Audio==='undefined'||!enabled())return;
    let pool=audio.get(kind);
    if(!pool){
      pool=Array.from({length:3},()=>new Audio(import.meta.env.BASE_URL+'audio/chapter1/rice/'+clips[kind]+'.mp3'));
      audio.set(kind,pool);
    }
    const clip=pool.find(x=>x.paused||x.ended);
    if(!clip)return;
    clip.currentTime=0;clip.volume=T.MathUtils.clamp(strength*19,.06,.46)*Math.min(1,level);
    clip.playbackRate=.91+Math.random()*.19;
    void clip.play().catch(()=>{});
  }
  function loop(now:number){
    raf=0;
    if(!solver||disposed)return;
    if(!enabled()||document.hidden){last=0;return;}
    solver.tick(last?(now-last)/1000:1/60);last=now;
    if(solver.active)raf=requestAnimationFrame(loop);
  }
  function wake(){if(!raf){last=0;raf=requestAnimationFrame(loop);}}
  function prime(){
    if(disposed||!enabled())return;
    if(solver){if(solver.active)wake();return;}
    if(pending)return;
    pending=true;
    void import('./riceCaddyPhysics').then(async mod=>{
      await mod.readyCaddyPhysics();
      if(disposed)return;
      solver=mod.makeCaddyPhysics(props,caddy,play,furniture);
      wake();
    }).catch(e=>{if(!disposed)console.warn('S06 utensil physics unavailable',e);})
      .finally(()=>{pending=false;});
  }
  function engage(ev:PointerEvent){
    if(!solver||!enabled()||ev.button!==0||!canvas||!world.camera)return;
    caddy.localToWorld(p.set(0,.058,0));
    const c=world.camera,rect=canvas.getBoundingClientRect();
    if(document.pointerLockElement===canvas)ray.setFromCamera(new T.Vector2(),c);
    else ray.setFromCamera(new T.Vector2((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1),c);
    if(ray.ray.origin.distanceTo(p)>1.25||ray.ray.distanceSqToPoint(p)>.059**2)return;
    dir.copy(p).sub(ray.ray.origin);dir.y=0;
    // A modified mouse click is QA only; release builds never expose
    // the scripted rim-roll. An ordinary bump is still real physics.
    if(ev.shiftKey){
      if(dev){solver.nudge(dir.set(.96,0,-.28),'push');wake();}
      return;
    }
    solver.nudge(dir,'brush');wake();
  }
  canvas?.addEventListener('pointerdown',engage,{signal:controller.signal});
  const debug={
    shove:(mode:CaddyTuning)=>{if(!solver)return false;solver.nudge(dir.set(.96,0,-.28),mode);wake();return true;},
    stats:()=>solver&&{...solver.stats(),active:solver.active,sceneProbe:!!world.scene?.environment,
      holder:solver.position(solver.holder),
      tools:solver.bodies.slice(1).map(o=>({name:o.mesh.name,...solver!.position(o.body)}))},
  };
  if(dev)Object.assign(window,{reviewCaddyPhysics:debug});
  return {prime,get solver(){return solver;},dispose(){
    disposed=true;controller.abort();if(raf)cancelAnimationFrame(raf);
    solver?.dispose();for(const pool of audio.values())for(const clip of pool){clip.pause();clip.removeAttribute('src');}
    if(dev&&Reflect.get(window,'reviewCaddyPhysics')===debug)Reflect.deleteProperty(window,'reviewCaddyPhysics');
  }};
}
