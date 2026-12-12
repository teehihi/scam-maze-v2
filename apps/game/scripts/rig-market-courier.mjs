// Offline authoring only. Input: the ORIGINAL, unskinned hy3d-courier.glb from
// 001d54e. This pose-specific skin is not a general humanoid auto-rigger.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dequantize, prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { Box3, Matrix4, Quaternion, Vector3 } from "three";

const [source, destination] = process.argv.slice(2);
if (!source || !destination || source === destination) throw Error("Supply source.glb and a different output.glb");
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder,
});
const doc = await io.read(source);
const asset = doc.getRoot();
const mesh = asset.listNodes()[0], prim = mesh.getMesh().listPrimitives()[0];
if (asset.listSkins().length || prim.getAttribute("POSITION").getCount() !== 14016) {
  throw Error("Expected the approved 16k-triangle courier with his own helmet, parcel and phone");
}
await doc.transform(dequantize());
const buffer = asset.listBuffers()[0];
const make = (type, data) => doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
const V = (...p) => new Vector3(...p);
const Q = () => new Quaternion();
const yaw = a => Q().setFromAxisAngle(V(0,1,0), a);
const pitch = a => Q().setFromAxisAngle(V(1,0,0), a);
const sub = (a,b) => a.clone().sub(b);
const plus = (a,b) => a.clone().add(b);
const turn = (v,q) => v.clone().applyQuaternion(q);
const ease = t => (t=Math.max(0,Math.min(1,t)), t*t*(3-2*t));
const PI = Math.PI;
const pos = prim.getAttribute("POSITION"), normal = prim.getAttribute("NORMAL");
const matrix = new Matrix4().fromArray(mesh.getMatrix());
const points = Array.from({length:pos.getCount()}, (_,i) => V(...pos.getElement(i,[])).applyMatrix4(matrix));
const bounds = new Box3().setFromPoints(points), center = bounds.getCenter(V());
center.y = bounds.min.y;
points.forEach((p,i) => {
  pos.setElement(i,p.sub(center).multiplyScalar(1.7/(bounds.max.y-bounds.min.y)).toArray());
  normal.setElement(i,V(...normal.getElement(i,[])).transformDirection(matrix).toArray());
});
mesh.setMatrix(new Matrix4().toArray()).setName("CourierMesh");

// Joint coordinates measured on this exact mesh, in metres, glTF +Z forward.
const skin = doc.createSkin("MarketCourier");
const joints = [];
function joint(name, parent, x,y,z) {
  const bind = V(x,y,z);
  const node = doc.createNode(name).setTranslation(sub(bind, parent?.bind ?? V()).toArray());
  (parent?.node ?? asset.listScenes()[0]).addChild(node);
  const bone = {node,bind,parent,id:joints.length};
  joints.push(bone);
  skin.addJoint(node);
  return bone;
}
const route = joint("CourierRoute",null,0,0,0);
const hips = joint("Pelvis",route,-.077,.81,-.115);
const chest = joint("TorsoAndParcel",hips,-.077,.90,-.115);
const neck = joint("HelmetAndHead",chest,-.086,1.41,-.08);
const shoulder = joint("SleeveR",chest,-.273,1.305,-.12);
const elbow = joint("ElbowR",shoulder,-.30,1.065,-.114);
const wrist = joint("HandAndPhone",elbow,-.216,1.097,.12);
const legs = [-1,1].map((sign,i)=>{
  const side = i ? "L" : "R";
  const hip = joint("Thigh"+side,hips,-.077+.092*sign,.782,-.105);
  const knee = joint("Knee"+side,hip,-.077+.115*sign,.414,-.111);
  const ankle = joint("Foot"+side,knee,-.077+.12*sign,.103,-.143);
  return {hip,knee,ankle,sign};
});
skin.setSkeleton(route.node);
skin.setInverseBindMatrices(make("MAT4",new Float32Array(joints.flatMap(({bind})=>
  new Matrix4().makeTranslation(-bind.x,-bind.y,-bind.z).toArray()))));
mesh.setSkin(skin);

// The parcel and left arm form a single rigid carry. Blend only across seams
// of actual articulated joints. Never soften the phone, helmet or the soles.
const ids = [], weights = [];
function blend(a,b,k) {
  ids.push(a.id,b.id,0,0);
  weights.push(1-k,k,0,0);
}
for (const {x,y,z} of points) {
  if (y < .805) {
    const {hip,knee,ankle} = legs[+(x>-.077)];
    // Joined denim around the crotch is carried by the pelvis.
    if (y>.55) blend(hip,hips,ease((y-.57)/.225 + Math.max(0,.092-Math.abs(x+.077))*4));
    else if (y>.235) blend(knee,hip,ease((y-.34)/.15));
    else blend(ankle,knee,ease((y-.102)/.09));
  } else if (y<.90) blend(hips,chest,ease((y-.805)/.095));
  else if (y>1.36) blend(chest,neck,ease((y-1.366)/.097 + .25*z));
  else if (y>.97 && (x<-.205 || (x<-.08 && z>.004))) {
    const wristWeight = ease((z-.036)/.101);
    const sleeveWeight = ease((-.206-x)/.068);
    const lower = ease((1.15-y+z+.082)/.141);
    const arm = Math.max(ease((z-.003-(x+.215)*.93)/.033),sleeveWeight)*ease((1.36-y)/.09)*ease((y-.97)/.044);
    ids.push(chest.id,shoulder.id,elbow.id,wrist.id);
    weights.push(1-arm,arm*(1-lower),arm*lower*(1-wristWeight),arm*lower*wristWeight);
  } else blend(chest,hips,0);
}
prim.setAttribute("JOINTS_0",make("VEC4",new Uint8Array(ids)));
prim.setAttribute("WEIGHTS_0",make("VEC4",new Float32Array(weights)));

// Solve in body space, then bake LOCAL rotations. The pole vector controls which
// way the knee/elbow folds. Both limb segments keep their measured bind lengths.
function limb(a,b,c,target,pole,orientation) {
  const ab = sub(b.bind,a.bind), bc = sub(c.bind,b.bind);
  const u = sub(target,a.bind), d = u.length();
  u.normalize();
  const axis = pole.addScaledVector(u,-pole.dot(u)).normalize();
  const t = (ab.lengthSq()-bc.lengthSq()+d*d)/(2*d);
  const v = axis.multiplyScalar(Math.sqrt(Math.max(0,ab.lengthSq()-t*t))).addScaledVector(u,t);
  const first = Q().setFromUnitVectors(ab.normalize(),v.clone().normalize());
  const second = Q().setFromUnitVectors(bc.normalize(),sub(sub(target,a.bind),v).normalize());
  return [first,first.clone().invert().multiply(second),second.clone().invert().multiply(orientation)];
}
const duration = 18;
const fps = 30;
const times = Array.from({length:duration*fps+1},(_,i)=>i/fps);
function bake(name,sample) {
  const animation = doc.createAnimation(name);
  const frames = times.map(sample);
  const seconds = make("SCALAR",new Float32Array(times));
  for (const [track,{node}] of frames[0].entries()) {
    for (const kind of ["rotation","translation"]) {
      if (!frames[0][track][kind]) continue;
      let prev;
      const out = frames.flatMap(frame => {
        const value = frame[track][kind].toArray();
        if (kind==="rotation" && prev && prev.reduce((s,n,i)=>s+n*value[i],0)<0) {
          for (let i=0;i<4;i++) value[i]*=-1;
        }
        prev=value;
        return value;
      });
      const data = make(kind==="rotation"?"VEC4":"VEC3",new Float32Array(out));
      const sampler = doc.createAnimationSampler().setInput(seconds).setOutput(data);
      animation.addSampler(sampler).addChannel(doc.createAnimationChannel()
        .setSampler(sampler).setTargetNode(node).setTargetPath(kind));
    }
  }
}
function rot(bone,rotation) {return {node:bone.node,rotation};}
const angular = 2*PI/duration;
bake("CheckAndCall",time=>{
  const lift = ease((time-1.25)/1.08)*(1-ease((time-14.75)/1.02));
  const breath = Math.sin(time*angular*4);
  const head = pitch(-.198*lift+.018*Math.sin(time*angular*11))
    .multiply(yaw(-.132*(1-lift)+.021*breath));
  const phone = V(-.186,1.18,.214);
  const ear = plus(neck.bind,turn(sub(V(-.210,1.459,-.010),neck.bind),head));
  const phoneOrientation = Q().slerp(yaw(-1.57).multiply(pitch(-.942)),lift);
  const target = phone.clone().lerp(ear,lift);
  target.x -= .104*Math.sin(lift*PI); // approach around cheek, not through chin
  target.z += .055*Math.sin(lift*PI);
  const handTarget = plus(target,turn(sub(wrist.bind,phone),phoneOrientation));
  const pole = sub(elbow.bind,shoulder.bind).normalize().lerp(V(-.54,-.88,.6),lift);
  const [upper,lower,hand] = limb(shoulder,elbow,wrist,handTarget,pole,phoneOrientation);
  return [rot(chest,pitch(.009*breath).multiply(yaw(.015*Math.sin(time*angular*3)))),
    rot(neck,head),rot(shoulder,upper),rot(elbow,lower),rot(wrist,hand)];
});

// Route is baked separately: if edited pavement or a moved prop obstructs the
// proposed walk, the same rig can still make its call with planted feet.
const initialYaw = 2.3;
const centerOfFeet = V(-.077,0,-.143);
const step = .35;
const stops = [
  // time, distance down the apron, facing, which shoe lands
  [3.55,0,2.83,1],[3.98,0,PI,0],
  [4.49,step,PI,1],[5.04,2*step,PI,0],[5.6,3*step,PI,1],
  [6.18,4*step,PI,0],[6.74,4*step,PI,1],
  [8.0,4*step,2.5,0],[8.42,4*step,1.86,1],[8.86,4*step,1.23,0],
  [9.30,4*step,.60,1],[9.76,4*step,0,0],[10.15,4*step,0,1],
  [10.76,3*step,0,0],[11.31,2*step,0,1],[11.90,step,0,0],
  [12.48,0,0,1],[13.02,0,0,0],
  [13.46,0,.67,1],[13.86,0,1.34,0],[14.26,0,1.93,1],
  [14.66,0,initialYaw,0],[15.09,0,initialYaw,1],
];
const plant = (i,d,a) => plus(plus(centerOfFeet,turn(V(0,0,-d),yaw(-initialYaw))),
  turn(sub(legs[i].ankle.bind,centerOfFeet),yaw(a-initialYaw)));
const rest = i=>({ankle:plant(i,0,initialYaw),angle:initialYaw});
const contacts = times.map(time=>{
  const feet = [rest(0),rest(1)];
  let sway = 0;
  for(let n=0;n<stops.length;n++) {
    const [end,distance,angle,i] = stops[n];
    const start = Math.max((stops[n-1]?.[0] ?? 0)+.035, end-.51);
    if (time<=start) break;
    const u = Math.min(1,(time-start)/(end-start)), f = ease(u);
    const foot = feet[i], destination = plant(i,distance,angle);
    const arc = Math.sin(PI*u)**2;
    const reach = foot.ankle.distanceTo(destination);
    foot.ankle.lerp(destination,f);
    foot.ankle.y += (.031+.06*reach)*arc;
    foot.angle += (angle-foot.angle)*f;
    foot.flex = .20*reach*arc*Math.sin(2*PI*u);
    sway = -legs[i].sign*.032*arc;
  }
  const heading = (feet[0].angle+feet[1].angle)/2;
  const q = yaw(heading-initialYaw);
  const body = feet[0].ankle.clone().lerp(feet[1].ankle,.5);
  body.y=0;
  body.add(turn(V(sway,0,0),q));
  return {feet,heading,body};
});
// Ease the centre of mass through double support, not the shoes. Smoothing
// the shoes themselves would introduce sliding at heel strike.
const smooth = (samples,i,field) => {
  let total = 0;
  const result = V();
  for (let j=-9;j<=9;j++) {
    const weight = 1 + Math.cos(j*PI/10);
    result.addScaledVector(samples[Math.max(0,Math.min(samples.length-1,i+j))][field],weight);
    total += weight;
  }
  return result.multiplyScalar(1/total);
};
const poses = contacts.map(({feet,heading},i)=>{
  const body = smooth(contacts,i,"body");
  const q = yaw(heading-initialYaw);
  const localFeet = feet.map(foot=>plus(centerOfFeet,turn(sub(foot.ankle,body),q.clone().invert())));
  // Lower hips just enough for a planted heel at full reach. No stretched
  // femurs and no backwards knees.
  let drop=0;
  for (const [i,{hip,knee,ankle}] of legs.entries()) {
    const length = hip.bind.distanceTo(knee.bind)+knee.bind.distanceTo(ankle.bind);
    const v = sub(hip.bind,localFeet[i]);
    drop = Math.max(drop,v.y-Math.sqrt(length*length-v.x*v.x-v.z*v.z)+.00002);
  }
  return {feet,body,q,heading,localFeet,drop};
});
bake("PaceOnApron",(_,i)=>{
  const {feet,body,q,heading,localFeet} = poses[i];
  // Anticipate the long stride so the knees do not snap straight as the
  // supporting leg changes. Preserve the leg reach constraint at all times.
  const drop = .0008 + .005*ease((times[i]-3)*3)*ease((15.4-times[i])*3) + Math.max(...poses.slice(Math.max(0,i-10),i+11).map((pose,j)=>
    pose.drop - .36*((j-Math.min(10,i))/fps)**2));
  const offset = sub(body,turn(centerOfFeet,q));
  const frame = [{...rot(route,q),translation:turn(offset,yaw(initialYaw))},
    {node:hips.node,translation:plus(hips.bind,V(0,-drop,0))}];
  frame[0].rotation=yaw(heading);
  for (const [i,{hip,knee,ankle,sign}] of legs.entries()) {
    const foot = feet[i];
    const orientation = yaw(foot.angle-heading).multiply(pitch(foot.flex??0));
    const target = plus(localFeet[i],V(0,drop,0));
    const [thigh,shin,shoe] = limb(hip,knee,ankle,target,V(sign*.14,0,1),orientation);
    frame.push(rot(hip,thigh),rot(knee,shin),rot(ankle,shoe));
  }
  return frame;
});
await doc.transform(prune());
doc.createExtension(EXTMeshoptCompression).setRequired(true)
  .setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
await io.write(destination,doc);
