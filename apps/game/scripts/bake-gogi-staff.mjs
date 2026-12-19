/** Bake tailored GoGi staff models for the existing humanoid runtime.
 * Usage: node apps/game/scripts/bake-gogi-staff.mjs <folder with Blender GLBs> [host|runner|server]
 * No external requests. Reuses the repository's Juno walk and idle.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { retargetClip } from '../src/features/khupho/world/retarget.ts';

const folder=path.resolve(process.argv[2]);
const selected=process.argv[3];
const allRoles=['host','runner','server'];
if(selected&&!allRoles.includes(selected))throw Error('Expected role host, runner, or server');
const game=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const publicDir=path.join(game,'public/assets/testbus/ow/models');
const source=path.join(publicDir,'juno3.optimized.glb');
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder,
});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'bake-animation-only',loadMaterial:async()=>new THREE.MeshStandardMaterial()}));
async function load(p){ const b=await fs.readFile(p);return loader.parseAsync(Uint8Array.from(b).buffer,''); }
const donor=await load(source);
for (const role of selected?[selected]:allRoles) {
  const fn=path.join(folder,`gogi-${role}-full.glb`);
  const actor=await load(fn),doc=await io.read(fn);
  const root=doc.getRoot(),buf=root.listBuffers()[0];
  const nodes=new Map(root.listNodes().map(node=>[node.getName(),node]));
  for (const key of ['pelvis','spine_01','spine_03','head','foot_l','foot_r']) {
    if(!nodes.has(key) || !actor.scene.getObjectByName(key))throw Error(`rig missing ${key}`);
  }
  for (const material of root.listMaterials()){
    const c=material.getBaseColorFactor();
    if(material.getName().startsWith('GoGi base polo cotton')) material.setBaseColorFactor([.052,.046,.042,c[3]]);
    if(material.getName().startsWith('GoGi trousers cotton')) material.setBaseColorFactor([.059,.053,.049,c[3]]);
    if(material.getName().startsWith('GoGi dark runner hair')) material.setBaseColorFactor([c[0]*.56,c[1]*.48,c[2]*.34,c[3]]);
    if(material.getName().startsWith('GoGi work shoes')) material.setBaseColorFactor([.074,.063,.055,c[3]]);
  }
  const make=(key)=> {
    const clip=donor.animations.find(a=>a.name.toLowerCase()===key);
    if(!clip)throw Error(`missing Juno clip ${key}`);
    return retargetClip(cloneSkinned(donor.scene),cloneSkinned(actor.scene),clip,key);
  };
  // Separate floor correction from the character's pelvis. Calculate it
  // from actual skinned shoe vertices, once offline instead of per frame.
  const carrier=doc.createNode('GoGiGround');
  for(const scene of root.listScenes()){
    for(const child of scene.listChildren()){scene.removeChild(child);carrier.addChild(child);}
    scene.addChild(carrier);
  }
  nodes.set(carrier.getName(),carrier);
  const modelGround=new THREE.Box3().setFromObject(actor.scene,true).min.y;
  const shoes=[];
  actor.scene.traverse(o=>{if(o.isSkinnedMesh&&[o.name,o.parent?.name??''].some(n=>/^Asset_shoes/.test(n)))shoes.push(o);});
  if(!shoes.length) throw Error('Missing skinned work shoes');
  function floorTrack(clip){
    const mixer=new THREE.AnimationMixer(actor.scene);
    const action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
    action.clampWhenFinished=true;action.play();
    const times=[],values=[],box=new THREE.Box3();
    const count=Math.ceil(clip.duration*24);
    for(let i=0;i<=count;i++){
      const t=i*clip.duration/count;
      mixer.setTime(t);actor.scene.updateMatrixWorld(true);
      const lowest=Math.min(...shoes.map(o=>box.setFromObject(o,true).min.y));
      times.push(t);values.push(0,modelGround-lowest,0);
    }
    mixer.stopAllAction();mixer.uncacheRoot(actor.scene);actor.scene.updateMatrixWorld(true);
    return new THREE.VectorKeyframeTrack('GoGiGround.position',times,values);
  }
  function embed(clip){
    const animation=doc.createAnimation(clip.name);
    const grounded=floorTrack(clip);
    for(const track of [...clip.tracks,grounded]){
      const [,joint,property]=track.name.match(/^(.*)\.(position|quaternion|scale)$/)??[];
      if(!nodes.has(joint))continue;
      const path0={position:'translation',quaternion:'rotation',scale:'scale'}[property];
      const input=doc.createAccessor().setBuffer(buf).setType('SCALAR').setArray(Float32Array.from(track.times));
      const output=doc.createAccessor().setBuffer(buf).setType(property==='quaternion'?'VEC4':'VEC3')
        .setArray(Float32Array.from(track.values));
      const sampler=doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
      animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetNode(nodes.get(joint)).setTargetPath(path0));
    }
    return animation;
  }
  const walk=make('walk');
  // The Juno standing clip widens and externally rotates the planted
  // feet for a different body. Keep the handed-off A-pose silhouette
  // here, with a small shoulder drop and quiet breath above the pelvis.
  function runnerIdle() {
    const times=[0,.82,1.63,2.45,3.26];
    const breath=[0,.59,1,.43,0];
    actor.scene.updateMatrixWorld(true);
    const tracks=[];
    actor.scene.traverse((joint)=>{
      if(!joint.isBone)return;
      const [x,y,z]=({
        upperarm_l:[-.017,0,-.105],upperarm_r:[-.017,0,.105],
        lowerarm_l:[-.037,0,-.016],lowerarm_r:[-.037,0,.016],
      })[joint.name]??[0,0,0];
      const axis=joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      const values=breath.flatMap(w=>{
        const rx=x+(joint.name==='spine_02'?-.014*w:joint.name==='head'?.012*w:0);
        const ry=y+(joint.name==='head'?.024*w:0);
        const rz=z;
        const change=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz));
        return axis.clone().multiply(change).multiply(axis.clone().invert())
          .multiply(joint.quaternion).normalize().toArray();
      });
      tracks.push(new THREE.QuaternionKeyframeTrack(joint.name+'.quaternion',times,values));
    });
    const pelvis=actor.scene.getObjectByName('pelvis');
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',times,times.flatMap(()=>pelvis.position.toArray())));
    return new THREE.AnimationClip('idle',times.at(-1),tracks);
  }
  const idle=role==='runner'?runnerIdle():make('idle');
  // In-place clips keep the runtime in charge of moving the capsule.
  // Preserve the vertical foot plant, but drop pelvis drift in floor axes.
  for (const clip of [idle,walk]) {
    const hips=clip.tracks.find(t=>t.name==='pelvis.position');
    if(hips)for(let j=0;j<hips.values.length;j+=3){
      hips.values[j]=hips.values[0];hips.values[j+2]=hips.values[2];
    }
    embed(clip);
  }
  // Short polite bow from a neutral in-engine idle, not a looping hand wave.
  // Convert the desired world sagittal axis to each bind-parent frame.
  actor.scene.updateMatrixWorld(true);
  const times=[0,.27,.60,.94,1.24];
  const tracks=idle.tracks.map(track=>{
    const base=track.values.slice(0,track.getValueSize());
    const values=[];
    const match=track.name.match(/^(spine_01|spine_02|head)\.quaternion$/);
    const parent=match&&actor.scene.getObjectByName(match[1]).parent;
    const axis=parent&&new THREE.Vector3(1,0,0).applyQuaternion(parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    for(const [i,amount] of [0,.36,1,.35,0].entries()){
      if(axis){
        const amp=match[1]==='spine_01'?.19:match[1]==='head'?.077:.051;
        values.push(...new THREE.Quaternion().setFromAxisAngle(axis,amp*amount).multiply(new THREE.Quaternion().fromArray(base)).normalize().toArray());
      } else values.push(...base);
    }
    return new track.constructor(track.name,times,values);
  });
  embed(new THREE.AnimationClip('welcome',1.24,tracks));
  if(role==='runner'){
    // Open-hand indication, not a single-finger pose: the source fingers
    // share mesh. Keep the gesture away from the apron instead of pinching it.
    const times=[0,.22,.62,1.03,1.54];
    const weights=[0,.28,1,.92,0];
    const angles={spine_02:[0,-.075,0],head:[-.035,-.10,0],
      upperarm_r:[-.83,0,.17],lowerarm_r:[-.24,0,0],hand_r:[.055,-.15,0]};
    const point=idle.tracks.map(track=>{
      const base=track.values.slice(0,track.getValueSize());
      const [,name]=track.name.match(/^(.*)\.quaternion$/)??[];
      const angles0=angles[name];
      const values=[];
      const parent=angles0&&actor.scene.getObjectByName(name).parent;
      const worldToLocal=parent&&parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      for(const w of weights){
        if(!angles0){values.push(...base);continue;}
        const delta=new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles0.map(a=>w*a)));
        values.push(...worldToLocal.clone().multiply(delta).multiply(worldToLocal.clone().invert())
          .multiply(new THREE.Quaternion().fromArray(base)).normalize().toArray());
      }
      return new track.constructor(track.name,times,values);
    });
    embed(new THREE.AnimationClip('pointtable',times.at(-1),point));
  }
  const texExt=doc.createExtension(EXTTextureWebP).setRequired(true);
  for(const tex of root.listTextures()){
    const bytes=tex.getImage();if(!bytes)continue;
    const res=role==='runner'?2048:512;
    const out=await sharp(bytes).resize({width:res,height:res,fit:'inside',withoutEnlargement:true}).webp({quality:87}).toBuffer();
    tex.setImage(new Uint8Array(out)).setMimeType('image/webp');
  }
  await doc.transform(weld(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  const result=path.join(publicDir,`npc-gogi-${role}.optimized.glb`);
  await io.write(result,doc);
  const check=await load(result);
  if(!['idle','walk','welcome'].every(name=>check.animations.some(a=>a.name===name)))throw Error('missing clip after optimization');
  const bb=new THREE.Box3().setFromObject(check.scene,true);
  console.log(role, (await fs.stat(result)).size, check.animations.map(a=>a.name).join(', '),bb.min.toArray(),bb.max.toArray());
}
