// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { attachLandlordFace, createLandlordHeadCue, landlordBlink, landlordExpressions, landlordLineMood } from "./landlordFace";
import { createLandlordViseme, sampleLandlordViseme } from "./landlordVisemes";

async function loadActor() {
  // Keep the actual quantised vertices and skin. Only image decoding is
  // substituted; a browser capture is still required to approve appearance.
  const bytes = readFileSync("public/assets/testbus/ow/models/npc-tuan.optimized.glb");
  const end = 20 + bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString("utf8", 20, end));
  json.materials = json.materials.map(({ name }: {name:string}) => ({name}));
  const metadata = Buffer.from(JSON.stringify(json));
  expect(metadata.length).toBeLessThanOrEqual(end-20);
  bytes.fill(32,20,end);
  metadata.copy(bytes,20);
  const {scene} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, "");
  const body = scene.getObjectsByProperty("isSkinnedMesh",true)
    .find(node => (node as T.SkinnedMesh).material instanceof T.MeshStandardMaterial &&
      ((node as T.SkinnedMesh).material as T.MeshStandardMaterial).name==="Material.001") as T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
  body.material.map = new T.Texture();
  return {scene,body};
}

it("builds nonempty local shapes on the shipped skin without changing the source geometry or arms",async()=>{
  const {scene,body}=await loadActor();
  const source=body.geometry, material=body.material;
  const face=attachLandlordFace(scene)!;
  expect(face).toBeTruthy();
  expect(attachLandlordFace(scene)).toBeNull();
  expect(body.geometry).not.toBe(source);
  expect(body.material).not.toBe(material);
  expect(source.morphAttributes.position).toBeUndefined();
  expect(body.geometry.morphTargetsRelative).toBe(true);
  const p=source.getAttribute("position");
  const shapes=body.geometry.morphAttributes.position!;
  expect(shapes).toHaveLength(17);
  for(const shape of shapes) {
    let count=0;
    for(let i=0; i<p.count; i++) {
      const size=Math.hypot(shape.getX(i),shape.getY(i),shape.getZ(i))*875;
      if(!size) continue;
      expect(size).toBeLessThan(19);
      expect(Math.abs(p.getX(i))*875).toBeLessThan(94);
      expect(p.getY(i)*875+875).toBeGreaterThan(1455);
      count++;
    }
    expect(count,shape.name).toBeGreaterThan(5);
  }
  face.dispose();
  expect(body.material).toBe(material);
  expect(body.geometry).toBe(source);
  expect(scene.getObjectByName("Tuan_MouthCavity_Incisors_Tongue")).toBeUndefined();
});

it("opens for a voiced vowel, closes for m and interruptions, and blinks independently of speech",async()=>{
  const {scene,body}=await loadActor();
  const face=attachLandlordFace(scene)!;
  const read=(name:string)=>body.morphTargetInfluences![body.morphTargetDictionary![name]];
  const cavity=scene.getObjectByName("Tuan_MouthCavity_Incisors_Tongue")!;
  const id="m03.s03.landlord.01";
  const v=createLandlordViseme();
  face.update(.255,1,sampleLandlordViseme(id,.255,v),true,undefined,id);
  expect(read("jawOpen")).toBeGreaterThan(.1);
  expect(cavity.visible).toBe(true);
  face.update(1.385,1,sampleLandlordViseme(id,1.385,v),true,undefined,id);
  expect(read("mouthClose")).toBeGreaterThan(.95);
  expect(cavity.visible).toBe(false);
  face.update(1.44,1,sampleLandlordViseme(id,.255,v),false);
  expect(read("jawOpen")).toBe(0);
  expect(cavity.visible).toBe(false);
  expect(read("eyeBlinkLeft")).toBeGreaterThan(.95);
  expect(read("eyeBlinkRight")).toBeGreaterThan(.95);
  expect(landlordBlink(1.6)).toBe(0);
  face.dispose();
});

it("performs ten distinct moods across recorded beats and the silent listening turn",async()=>{
  const {scene,body}=await loadActor();
  const face=attachLandlordFace(scene)!;
  const id="m03.s03.landlord.";
  expect(landlordLineMood(id+"01",.22)).toBe("surprise");
  expect(landlordLineMood(id+"01",.57)).toBe("friendly");
  expect(landlordLineMood(id+"02",4.95)).toBe("question");
  expect(landlordLineMood(id+"03",1.03)).toBe("worried");
  expect(landlordLineMood(id+"04",2.75)).toBe("irritated");
  expect(landlordLineMood(id+"05",1.84)).toBe("serious");
  expect(landlordLineMood(id+"06",1.85)).toBe("smile");
  const signatures=new Set<string>();
  const sample=createLandlordViseme();
  let t=0;
  for(const mood of Object.keys(landlordExpressions) as (keyof typeof landlordExpressions)[]) {
    for(let i=0;i<60;i++)face.update(t+=1/60,1,sample,false,undefined,undefined,undefined,mood==="listening",mood);
    const read=(name:string)=>body.morphTargetInfluences![body.morphTargetDictionary![name]];
    const controls=["mouthSmileLeft","mouthSmileRight","mouthFrown","browRaise","browLower","eyeSquint","cheekRaise"];
    signatures.add(controls.map(n=>read(n).toFixed(2)).join(":"));
    expect(read("jawOpen")).toBe(0);
  }
  expect(signatures.size).toBe(10);
  face.dispose();
});

it("varies blink onset and duration, deterministic across seeks",()=>{
  const closures:number[]=[], durations:number[]=[];
  for(let i=0;i<9000;i++){
    const t=i/100;
    if(landlordBlink(t)>.5 && landlordBlink(t-.01)<=.5) closures.push(i);
    if(landlordBlink(t)<=.5 && landlordBlink(t-.01)>.5) durations.push(i-closures[closures.length-1]);
  }
  expect(closures.length).toBeGreaterThan(20);
  expect(closures.length).toBeLessThan(33);
  expect(new Set(durations).size).toBeGreaterThan(2);
  expect(landlordBlink(1.44)).toBeCloseTo(1);
  expect(landlordBlink(32.44)).not.toBeCloseTo(1);
});

it("holds the head still for ordinary lines, pausing and silent triggers",()=>{
  const cue=createLandlordHeadCue();
  for (let i=0;i<900;i++) {
    expect(cue(1/60,true,true,"m03.s03.landlord.03",i/60)).toBe(0);
  }
  cue(.01,false,false);
  for(let i=0;i<270;i++)expect(cue(1/60,true,false)).toBe(0);
});

it("uses one sub-degree question lift and only one listening acknowledgement per conversation",()=>{
  for(const fps of [24,60,120]) {
    const cue=createLandlordHeadCue();
    const values=Array.from({length:6*fps},(_,i)=>cue(1/fps,true,true,"m03.s03.landlord.02",i/fps));
    expect(Math.min(...values)).toBeCloseTo(-.012,4);
    expect(values.every((v,i)=>!i||v<=values[i-1])).toBe(true);
    expect(cue(0,true,true)).toBe(values.at(-1));
    const listen=Array.from({length:4*fps},()=>cue(1/fps,true,false));
    expect(Math.max(...listen)).toBeGreaterThan(.013);
    expect(Math.max(...listen)).toBeLessThan(Math.PI/180);
    for(let i=0;i<6*fps;i++)expect(Math.abs(cue(1/fps,true,true,"m03.s03.landlord.05",i/fps))).toBeLessThan(.0001);
    for(let i=0;i<8*fps;i++)expect(Math.abs(cue(1/fps,true,false))).toBeLessThan(.0001);
  }
});

it("keeps head and expression independent from mouth input while preserving vowel articulation",async()=>{
  const {scene,body}=await loadActor();
  const face=attachLandlordFace(scene)!;
  const id="m03.s03.landlord.03";
  const v=createLandlordViseme();
  const read=(name:string)=>body.morphTargetInfluences![body.morphTargetDictionary![name]];
  const head=scene.getObjectByName("head")!,rot=head.quaternion.clone();
  for(let i=0;i<120;i++)face.update(i/60,1,v,true,undefined,id,1.8,true);
  const brow=read("browRaise"), cheek=read("cheekRaise");
  for(let i=120;i<180;i++) {
    v.jawOpen=i%2 ? .72 : 0;
    face.update(i/60,1,v,true,undefined,id,1.8,true);
    expect(read("jawOpen")).toBe(v.jawOpen);
    expect(read("browRaise")).toBeCloseTo(brow,5);
    expect(read("cheekRaise")).toBeCloseTo(cheek,5);
    expect(head.quaternion.equals(rot)).toBe(true);
  }
  face.dispose();
});

it("holds Alex's gaze through the greeting, briefly glances away between fixations and reacquires him",async()=>{
  const {scene,body}=await loadActor();
  const face=attachLandlordFace(scene)!;
  const shader={uniforms:{} as Record<string,T.IUniform>,vertexShader:"",fragmentShader:""};
  body.material.onBeforeCompile(shader as T.WebGLProgramParametersWithUniforms,{} as T.WebGLRenderer);
  const gaze=shader.uniforms.tuanGaze.value as T.Vector4;
  const v=createLandlordViseme(), head=scene.getObjectByName("head")!;
  const alex=new T.Vector3(0,1.608,1.6);
  const dir=()=>.5*(gaze.x+gaze.z);
  for(const fps of [24,60,120]) {
    const breaks:number[]=[],durations:number[]=[];
    let away=false;
    for(let i=0;i<=fps*32;i++) {
      const t=i/fps, speaking=t%2<1;
      face.update(t,1,v,speaking,alex,undefined,undefined,true);
      if(t<2.4)expect(Math.abs(dir())).toBeLessThan(.27);
      expect(gaze.x).toBeLessThan(gaze.z);
      expect(gaze.y).toBe(gaze.w);
      expect(Math.abs(dir())).toBeLessThan(1.86);
      if(!away && Math.abs(dir())>.66) {
        breaks.push(t);
        away=true;
      } else if(away && Math.abs(dir())<=.66) {
        durations.push(t-breaks.at(-1)!);
        away=false;
      }
    }
    expect(breaks).toHaveLength(5);
    expect(new Set(breaks.slice(1).map((t,i)=>(t-breaks[i]).toFixed(1))).size).toBeGreaterThan(2);
    for(const d of durations) {
      expect(d).toBeGreaterThan(.12);
      expect(d).toBeLessThan(.56);
    }
    // Pausing doesn't advance the eyes. After disengaging, even an
    // immediate second conversation gets an uninterrupted first look.
    const paused=gaze.clone();
    face.update(32,1,v,false,alex.clone().setX(.4),undefined,undefined,true);
    expect(gaze.equals(paused)).toBe(true);
    face.update(32.01,0,v,false,alex);
    for(let i=1;i<=fps*2;i++) {
      face.update(32.01+i/fps,1,v,false,alex.clone().setX(.25),undefined,undefined,true);
      if(i>fps*.35)expect(dir()).toBeGreaterThan(1.15);
    }
    expect(head.quaternion.equals(new T.Quaternion())).toBe(true);
  }
  face.dispose();
});

it("reacts to the loss before giving advice in V6, with no speech-driven head movement",async()=>{
  const {scene,body}=await loadActor();
  const face=attachLandlordFace(scene)!;
  const read=(name:string)=>body.morphTargetInfluences![body.morphTargetDictionary![name]];
  const prefix="m03.s10.landlord.";
  const shock=prefix+"03";
  const cue=createLandlordHeadCue();
  const lips=createLandlordViseme();
  const head=scene.getObjectByName("head")!,q=head.quaternion.clone();
  for(let frame=0;frame<120;++frame){
    const t=frame/60;
    face.update(t,1,sampleLandlordViseme(shock,t,lips),true,undefined,shock,t,true);
    expect(cue(1/60,true,true,shock,t)).toBe(0);
    expect(head.quaternion.equals(q)).toBe(true);
    if(frame===15) {
      expect(read("browRaise")).toBeGreaterThan(.7);
      expect(read("jawOpen")).toBeGreaterThan(.6);
    }
    if(frame===30) {
      expect(read("jawOpen")).toBe(0);
      expect(read("browRaise")).toBeGreaterThan(.7);
    }
    if(frame===92) expect(read("mouthFrown")).toBeGreaterThan(.55);
  }
  expect(landlordLineMood(shock,.8)).toBe("question");
  expect(landlordLineMood("en:"+shock,.8)).toBe("surprise");
  expect(landlordLineMood(shock,1.4)).toBe("worried");
  expect(landlordLineMood("en:"+shock,1.4)).toBe("question");
  expect(landlordLineMood(prefix+"06",3.9)).toBe("serious");
  expect(landlordLineMood(prefix+"11",2.6)).toBe("smile");
  expect(landlordLineMood("m03.s10.alex.03",.8)).toBe("neutral");
  expect(landlordLineMood("m03.s11.landlord.01",.2)).toBe("neutral");
  face.dispose();
});
