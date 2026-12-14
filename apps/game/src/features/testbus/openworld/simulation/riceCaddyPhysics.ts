import * as T from 'three';
import RAPIER, {type ColliderDesc,type RigidBody} from '@dimforge/rapier3d-compat';

export type CaddyImpact = 'steel'|'bamboo'|'table';
export type CaddyTuning = 'brush'|'push';
const stepSize=1/180, cm=100, guideTime=.54;
const V=(x:number,y:number,z:number)=>({x,y,z});
let initialization:Promise<void>|undefined;
export async function readyCaddyPhysics(){
  initialization??=RAPIER.init().catch(e=>{initialization=undefined;throw e;});
  await initialization;
}
type Dynamic = {mesh:T.Object3D; body:RigidBody; kind:CaddyImpact};
export function makeCaddyPhysics(props:T.Group,cup:T.Group,
  impact?:(kind:CaddyImpact, impulse:number)=>void, furniture?:T.Object3D){
  const world=new RAPIER.World(V(0,-9.81*cm,0));
  world.lengthUnit=cm;
  world.timestep=stepSize;
  world.numSolverIterations=9;
  world.maxCcdSubsteps=3;
  const events=new RAPIER.EventQueue(true);
  const material=new Map<number,CaddyImpact>();
  const contactEnvelope=new Map<string,{force:number;step:number}>();
  const bodies:Dynamic[]=[];
  let calls=0, simulated=0, contacts=0, running=true, accumulator=0, warmed=false;
  const home=cup.position.clone(),height=home.y;

  const Collider=RAPIER.ColliderDesc;
  const body=(massCenter:T.Vector3,orientation:T.Quaternion,caddy:boolean)=>world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(massCenter.x*cm,(massCenter.y-height)*cm,massCenter.z*cm)
      .setRotation(orientation).setCcdEnabled(true).setCanSleep(true)
      .setLinearDamping(caddy?.55:.42).setAngularDamping(caddy?1.8:6.0));
  function collider(desc:ColliderDesc,kind:CaddyImpact,owner?:RigidBody,mass?:number){
    desc.setFriction(kind==='steel'?.46:kind==='bamboo'?.63:.66).setRestitution(kind==='steel'?.05:.005);
    if(owner&&mass!==undefined)desc.setMass(mass);
    if(impact) desc.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(.24*cm);
    const value=world.createCollider(desc,owner); material.set(value.handle,kind);return value;
  }
  // A finite tabletop, so a spill over its edge can reach the pavement.
  const minX=-.352,maxX=.287,z0=-.510,z1=.497;
  collider(Collider.cuboid((maxX-minX)*cm/2,.025*cm,(z1-z0)*cm/2)
    .setTranslation((maxX+minX)*cm/2,-.025*cm,(z0+z1)*cm/2),'table');
  collider(Collider.cuboid(cm*32,cm*2,cm*32).setTranslation(0,(-height-2)*cm,0),'table');
  // Fit the fixed lower furniture from the *actual* local GLB after scene
  // placement. Don't use an invisible box where the open stool legs are.
  // The exact tabletop above it already has a finite swept slab.
  if(furniture){
    furniture.updateWorldMatrix(true,true);props.updateWorldMatrix(true,false);
    const toProps=props.matrixWorld.clone().invert(), matrix=new T.Matrix4();
    const point=new T.Vector3(), vertices:number[]=[], faces:number[]=[];
    furniture.traverse(node=>{
      if(!(node instanceof T.Mesh))return;
      matrix.multiplyMatrices(toProps,node.matrixWorld);
      const g=node.geometry, p=g.getAttribute('position'), idx=g.index;
      const base=vertices.length/3;
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i).applyMatrix4(matrix);
        vertices.push(point.x*cm,(point.y-height)*cm,point.z*cm);
      }
      for(let i=0;i+2<(idx?.count??p.count);i+=3){
        const a=base+(idx?.getX(i)??i),b=base+(idx?.getX(i+1)??i+1),c=base+(idx?.getX(i+2)??i+2);
        if(Math.max(vertices[3*a+1],vertices[3*b+1],vertices[3*c+1])>-.185*cm)continue;
        faces.push(a,b,c);
      }
    });
    if(faces.length)collider(Collider.trimesh(new Float32Array(vertices),new Uint32Array(faces),
      RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED|RAPIER.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES),'table');
  }
  const holder=body(home,cup.quaternion,true);
  holder.setBodyType(RAPIER.RigidBodyType.Fixed,false);
  bodies.push({mesh:cup,body:holder,kind:'steel'});
  collider(Collider.cylinder(.00365*cm,.04625*cm).setTranslation(0,.00385*cm,0),'steel',holder,.062);
  // Collision is closed at the drain perforations, which are smaller than
  // spoon and chopstick bodies. The mouth is open, even when on its side.
  for(let i=0;i<18;i++){
    const a=2*Math.PI*i/18, q=new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,a);
    collider(Collider.cuboid(.0084*cm,.0565*cm,.0017*cm).setRotation(q)
      .setTranslation(Math.sin(a)*.04885*cm,.0610*cm,Math.cos(a)*.04885*cm),'steel',holder,.0053);
  }
  // Inner partial separator, like the table caddies in the references. It
  // stops short of the mouth so utensils can leave either chamber.
  collider(Collider.cuboid(.0418*cm,.0325*cm,.0008*cm).setTranslation(0,.04*cm,-.004*cm),'steel',holder,.015);

  const items=cup.children.filter(child=>/^caddy-(chopstick|spoon)-/.test(child.name));
  for(const [i,item] of items.entries()){
    const kind:CaddyImpact=item.name.startsWith('caddy-spoon')?'steel':'bamboo';
    cup.updateWorldMatrix(true,true);
    props.attach(item);
    // Capsule proxies deliberately have no razor-thin faces. Handle and
    // the flattened convex head form one spoon body with separate masses.
    const startRotation=item.quaternion.clone();
    const axis=item.position.clone().sub(cup.position);axis.y=0;
    if(kind==='bamboo'&&axis.lengthSq()>.00001){
      axis.normalize().cross(T.Object3D.DEFAULT_UP).normalize();
      startRotation.premultiply(new T.Quaternion().setFromAxisAngle(axis,-(.027+(i%4)*.018)));
    }
    const seed=item.position.clone();seed.y+=.0024+(i%4)*.001;
    const b=body(seed,startRotation,false);
    if(kind==='bamboo'){
      const geometry=(item as T.Mesh).geometry;
      geometry.computeBoundingBox();
      const length=geometry.boundingBox!.max.y-geometry.boundingBox!.min.y;
      collider(Collider.capsule((length*.5-.0022)*cm,.0022*cm),'bamboo',b,.0057+(i%3)*.00035);
    }else{
      const sy=item.scale.y;
      collider(Collider.roundCuboid(.0051*cm,.061*sy*cm,.0009*cm,.00125*cm)
        .setTranslation(0,.082*sy*cm,.0012*cm),'steel',b,.014);
      collider(Collider.roundCuboid(.0154*cm,.023*sy*cm,.0037*cm,.0025*cm)
        .setTranslation(0,.160*sy*cm,.0052*cm),'steel',b,.021);
    }
    bodies.push({mesh:item,body:b,kind});
  }
  function present(){
    for(const o of bodies){
      const pos=o.body.translation(),q=o.body.rotation();
      o.mesh.position.set(pos.x/cm,pos.y/cm+height,pos.z/cm);
      o.mesh.quaternion.set(q.x,q.y,q.z,q.w);
    }
  }
  const speed=new T.Vector3();
  const angular=new T.Vector3(), axis=new T.Vector3(), rotation=new T.Quaternion();
  let quiet=0, warmSteps=0;
  const cleanPose=new Map<RigidBody,{p:{x:number;y:number;z:number};q:{x:number;y:number;z:number;w:number}}>();
  const handled=new Set<T.Object3D>();

  // A deliberate push is a brief hand-guided rim roll, not a keyframed
  // spill. The body uses continuous kinematic contact while held, then
  // takes its last velocity back into Rapier as a free rigid body.
  let grip:{start:T.Vector3; base:T.Quaternion; forward:T.Vector3; elapsed:number}|undefined;
  const rollAxis=new T.Vector3(), turn=new T.Quaternion();

  let cooldown=0;
  function run(mute=false){
    const held=grip;
    if(held){
      held.elapsed+=stepSize;
      const t=T.MathUtils.clamp(held.elapsed/guideTime,0,1), eased=t*t*(3-2*t);
      const angle=eased*1.86;
      rollAxis.set(held.forward.z,0,-held.forward.x);
      turn.setFromAxisAngle(rollAxis,angle).multiply(held.base);
      const travel=.130*T.MathUtils.smoothstep(t,0,.91);
      const down=Math.max(0,-Math.cos(angle));
      holder.setNextKinematicRotation(turn);
      holder.setNextKinematicTranslation(V(
        held.start.x+cm*travel*held.forward.x,
        Math.max(held.start.y,0)+cm*(.049*Math.sin(angle)+.119*down),
        held.start.z+cm*travel*held.forward.z
      ));
    }
    world.step(events);calls++;
    if(held&&held.elapsed>=guideTime){
      const lv=holder.linvel(),av=holder.angvel();
      holder.setBodyType(RAPIER.RigidBodyType.Dynamic,true);
      holder.setLinvel(V(lv.x*.42,Math.min(0,lv.y),lv.z*.42),true);
      holder.setAngvel(V(av.x*.34,av.y*.34,av.z*.34),true);
      grip=undefined;
    }
    cooldown=Math.max(0,cooldown-stepSize);
    let loudest=.0, sound:CaddyImpact='table';
    events.drainContactForceEvents(e=>{
      const idA=e.collider1(),idB=e.collider2();
      const a=material.get(idA),b=material.get(idB);
      const force=e.totalForceMagnitude()/cm;
      if(force<.28)return;
      const key=idA<idB?idA+':'+idB:idB+':'+idA;
      const previous=contactEnvelope.get(key);
      // A sustained normal force is a resting prop, not another sound.
      // Trigger on new contact or on the sharp rise of another hit.
      const onset=previous&&calls-previous.step<6?force-previous.force:force;
      contactEnvelope.set(key,{step:calls,force});
      if(!mute&&onset>loudest){
        loudest=onset;sound=a==='table'||b==='table'?'table':a==='steel'||b==='steel'?'steel':'bamboo';
      }
      if(!mute&&force>1)contacts++;
    });
    if(!mute&&loudest>1.15&&cooldown===0){impact?.(sound,loudest*stepSize);cooldown=.051;}
    const active=bodies.some(({body,kind})=>{
      if(body.isSleeping())return false;
      const v=body.linvel(),w=body.angvel(),q=body.rotation();
      angular.set(w.x,w.y,w.z);
      if(kind==='bamboo'){
        // Spinning around the roundish stem does not move either tip.
        axis.set(0,1,0).applyQuaternion(rotation.set(q.x,q.y,q.z,q.w));
        angular.addScaledVector(axis,-angular.dot(axis));
      }
      return speed.set(v.x/cm,v.y/cm,v.z/cm).lengthSq()>.00048||angular.lengthSq()>(kind==='bamboo'?.85:.21);

    });
    quiet=active||grip?0:quiet+stepSize;
    if(!mute&&quiet>.62){
      for(const {body} of bodies)body.sleep();
      running=false;
    }
  }
  // Warm in short fixed-step batches without teleporting divergent bodies.
  // At the end classical contact forces (not the authored slots) hold it.
  function warm(batch=16){
    if(warmed)return true;
    for(let i=0;i<batch&&warmSteps<420&&quiet<.40;i++,warmSteps++)run(true);
    if(warmSteps>=420||quiet>=.40){
      holder.setBodyType(RAPIER.RigidBodyType.Dynamic,false);
      for(const {body} of bodies)body.sleep();
      for(const {body} of bodies){
        const {x,y,z}=body.translation(),q=body.rotation();
        cleanPose.set(body,{p:{x,y,z},q:{x:q.x,y:q.y,z:q.z,w:q.w}});
      }
      warmed=true;running=false;present();
    }
    return warmed;
  }
  function nudge(direction:T.Vector3,mode:CaddyTuning){
    if(handled.size)return;
    if(!warmed||(direction.x===0&&direction.z===0))return;
    const dir=new T.Vector3(direction.x,0,direction.z).normalize();
    if(grip)return;
    for(const {body} of bodies)body.wakeUp();
    const p=holder.translation(),q=holder.rotation();
    const upright=1-2*(q.x*q.x+q.z*q.z)>.73;
    if(mode==='push'&&p.y>-.018*cm&&upright){
      grip={start:new T.Vector3(p.x,p.y,p.z),base:new T.Quaternion(q.x,q.y,q.z,q.w),
        forward:dir,elapsed:0};
      holder.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    }else{
      holder.applyImpulse(V(dir.x*.018*cm,0,dir.z*.018*cm),true);
      holder.applyTorqueImpulse(V(dir.z*.0014*cm*cm,0,-dir.x*.0014*cm*cm),true);
    }
    running=true;quiet=0;accumulator=0;cooldown=0;
  }
  function tick(dt:number){
    if(!warmed){warm();return;}
    if(!running)return;
    accumulator+=Math.min(.067,Math.max(0,dt));
    const start=performance.now();
    for(let i=0;accumulator>=stepSize&&i<12&&running;i++,accumulator-=stepSize)run();
    present();simulated+=performance.now()-start;
  }
  function dirtySet(){
    if(!warmed||running||handled.size)return [];
    const p=holder.translation(),q=holder.rotation();
    const fell=p.y<-5 || 1-2*(q.x*q.x+q.z*q.z)<.52;
    const dirt=bodies.filter((o,i)=>i===0?fell:o.body.translation().y<-4.8);
    return dirt.map(o=>o.mesh);
  }
  function pickup(mesh:T.Object3D){
    const o=bodies.find(o=>o.mesh===mesh);
    if(!o||handled.has(mesh))return false;
    handled.add(mesh);o.body.setEnabled(false);return true;
  }
  function returnStock(worldPoint?:T.Vector3){
    if(cleanPose.size!==bodies.length)return;
    const offset=worldPoint?props.worldToLocal(worldPoint.clone()).sub(home):undefined;
    for(const {body,mesh} of bodies){
      const t=cleanPose.get(body)!;
      // The carried bundle is visual only; dirty bodies cannot collide with
      // Hạnh or the new set. Reinstate the clean collision shapes at setdown.
      if(offset){
        mesh.position.set(t.p.x/cm+offset.x,t.p.y/cm+height+offset.y,t.p.z/cm+offset.z);
        mesh.quaternion.set(t.q.x,t.q.y,t.q.z,t.q.w);mesh.visible=true;
      }else{
        body.setTranslation(t.p,false);body.setRotation(t.q,false);
        body.setLinvel(V(0,0,0),false);body.setAngvel(V(0,0,0),false);
        body.setEnabled(true);body.sleep();mesh.visible=true;
      }
    }
    if(!offset){handled.clear();contactEnvelope.clear();present();quiet=.62;running=false;accumulator=0;}
  }
  return {nudge,tick,warm,dirtySet,pickup,returnStock,home,position(b:RigidBody){const p=b.translation();return V(p.x/cm,p.y/cm,p.z/cm);},get active(){return running;},holder,bodies,
    stats(){return {calls,physicsMs:simulated,contacts,sleeping:bodies.filter(o=>o.body.isSleeping()).length,bodies:bodies.length};},
    dispose(){events.free();world.free();}};
}
