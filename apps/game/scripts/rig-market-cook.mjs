// Offline skin pass for the ORIGINAL, unskinned hy3d-hu-tieu.glb from 001d54e.
// node scripts/rig-market-cook.mjs /tmp/original.glb public/assets/saigon/local-people/hy3d-hu-tieu.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dequantize, prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { Box3, Euler, Matrix4, Quaternion, Vector3 } from "three";

const [source, destination] = process.argv.slice(2);
if (!source || !destination || source === destination) throw Error("Supply source.glb and a different output.glb");
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder,
});
const doc = await io.read(source);
const asset = doc.getRoot();
const mesh = asset.listNodes()[0], prim = mesh.getMesh().listPrimitives()[0];
if (asset.listSkins().length || prim.getAttribute("POSITION").getCount() !== 13295) {
  throw Error("Expected the original HY3D cook holding a bowl and ladle");
}
await doc.transform(dequantize());
const buffer = asset.listBuffers()[0];
const make = (type, data) => doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
const position = prim.getAttribute("POSITION"), normal = prim.getAttribute("NORMAL");
const matrix = new Matrix4().fromArray(mesh.getMatrix());
const points = Array.from({length:position.getCount()}, (_,i) =>
  new Vector3(...position.getElement(i,[])).applyMatrix4(matrix));
const box = new Box3().setFromPoints(points), origin = box.getCenter(new Vector3());
origin.y = box.min.y;
points.forEach((p,i) => {
  position.setElement(i,p.sub(origin).multiplyScalar(1.56/(box.max.y-box.min.y)).toArray());
  normal.setElement(i,new Vector3(...normal.getElement(i,[])).transformDirection(matrix).toArray());
});
mesh.setMatrix(new Matrix4().toArray()).setName("NoodleCookMesh");

// Bind coordinates in metres, +Z forward. The apron is welded to the inner
// left elbow. Keep the elbow pivot there, not at the outside of the sleeve.
const skin = doc.createSkin("MarketCook");
const joints = [];
function joint(name, parent, x,y,z) {
  const bind = new Vector3(x,y,z);
  const node = doc.createNode(name).setTranslation(bind.clone().sub(parent?.bind ?? new Vector3()).toArray());
  (parent?.node ?? asset.listScenes()[0]).addChild(node);
  const bone = {node,bind,id:joints.length};
  joints.push(bone);
  skin.addJoint(node);
  return bone;
}
const base = joint("CookFeetAndStockpot",null,0,0,0);
const waist = joint("CookTorso",base,.129,.738,-.19);
const head = joint("CookHead",waist,.120,1.32,-.19);
const left = joint("CookElbowL",waist,.311,.946,-.155);
const bowl = joint("CookHandAndBowl",left,.315,.890,-.015);
const right = joint("CookElbowR",waist,-.090,.949,-.187);
const ladle = joint("CookHandAndLadle",right,-.102,.784,-.085);
skin.setSkeleton(base.node);
skin.setInverseBindMatrices(make("MAT4",new Float32Array(joints.flatMap(({bind})=>
  new Matrix4().makeTranslation(-bind.x,-bind.y,-bind.z).toArray()))));
mesh.setSkin(skin);

// Identify arm islands below the elbow using triangle connectivity. Re-weld
// UV seams for this classification only. A spatial box alone also catches the
// apron directly behind the bowl and distorts the handle behind the wrist.
const links = new Map();
const id = points.map((p,i)=>{
  const key = p.toArray().join(",");
  if (!links.has(key)) links.set(key,i);
  return links.get(key);
});
const group = id.slice();
function island(i) {
  if (group[i] !== i) group[i] = island(group[i]);
  return group[i];
}
const faces = prim.getIndices().getArray();
for (let i=0;i<faces.length;i++) {
  const a = faces[i], b = faces[i%3===2 ? i-2 : i+1];
  if (points[a].y<.93 && points[b].y<.93) group[island(a)] = island(b);
}
const bowlID = island(points.findIndex(p=>p.y<.88 && p.x>.14 && p.z>.12));
const ladleID = island(points.findIndex(p=>p.z>.31));
const ids = [], weights = [];
function ease(t) {
  t = Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}
function blend(a,b,t) {
  ids.push(a.id,b.id,0,0);
  weights.push(1-t,t,0,0);
}
points.forEach(({x,y,z},i)=>{
  if (island(i) === bowlID || (y>=.93 && y<1.015 && x>.293 && z>-.165)) {
    // The hand holds the entire bowl as one rigid body. Counter-rotate
    // around the wrist, blending only through the lower forearm.
    const arm = ease((z+.165)/.083) * Math.max(ease((x-.286)/.020),ease((z+.128)/.055));
    const grip = ease((z+.087)/.081);
    ids.push(waist.id,left.id,bowl.id,0);
    weights.push(1-arm,arm*(1-grip),arm*grip,0);
  } else if (island(i) === ladleID || (y>=.93 && y<1.03 && x<-.058)) {
    const arm = ease((.997-y)/.09);
    const grip = ease((.855-y)/.074);
    ids.push(waist.id,right.id,ladle.id,0);
    weights.push(1-arm,arm*(1-grip),arm*grip,0);
  } else if (y>1.26) {
    // Leave the shoulder towel in place, including when she nods.
    const neck = ease((y-1.254)/.108)*ease((.143-Math.abs(x-.122))/.081);
    blend(waist,head,Math.max(neck,ease((y-1.307)/.063)));
  } else blend(base,waist,ease((y-.638)/.242));
});
prim.setAttribute("JOINTS_0",make("VEC4",new Uint8Array(ids)));
prim.setAttribute("WEIGHTS_0",make("VEC4",new Float32Array(weights)));

// Look down at the bowl, lift it level, acknowledge the queue and look back
// toward the pot. No pouring: the existing pot is on the ground, out of reach.
const rotation = (x=0,y=0,z=0) => new Quaternion().setFromEuler(new Euler(x,y,z,"YXZ"));
const fps = 24, duration = 13;
const times = Array.from({length:duration*fps+1},(_,i)=>i/fps);
const poses = times.map(t=>{
  const window = (a,b,c,d) => ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
  const breath = Math.sin(6*Math.PI*t/duration);
  const check = window(.6,1.54,2.48,3.26);
  const serve = window(2.22,3.73,5.38,6.8);
  const nod = window(4.1,4.43,4.48,4.91);
  const glance = window(8.24,9.25,10.21,11.54);
  const torso = rotation(.013*breath+.048*check+.086*serve+.036*glance,-.095*serve-.07*glance);
  const look = rotation(.316*check+.14*nod-.093*serve+.185*glance,
    .119*check+.30*serve-.364*glance,.026*check-.034*serve);
  const raise = rotation(-.316*serve-.048*check,-.042*serve);
  const grip = torso.clone().multiply(raise).invert();
  const relax = rotation(-.084*serve-.062*glance,-.061*glance,-.05*serve);
  const spoon = rotation(.043*serve,-.069*glance);
  return [torso,look,raise,grip,relax,spoon];
});
const clip = doc.createAnimation("CheckAndPresentBowl");
const seconds = make("SCALAR",new Float32Array(times));
for (const [i,{node}] of joints.slice(1).entries()) {
  const out = make("VEC4",new Float32Array(poses.flatMap(pose=>pose[i].toArray())));
  const sampler = doc.createAnimationSampler().setInput(seconds).setOutput(out);
  clip.addSampler(sampler).addChannel(doc.createAnimationChannel()
    .setSampler(sampler).setTargetNode(node).setTargetPath("rotation"));
}
await doc.transform(prune());
doc.createExtension(EXTMeshoptCompression).setRequired(true)
  .setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
await io.write(destination,doc);
