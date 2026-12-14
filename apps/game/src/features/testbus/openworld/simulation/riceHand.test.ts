// @vitest-environment node
import { sauceMotion, pourStart } from './riceSauce';

import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import { ARMS_MODEL_PATH } from '../../../player/runtime/CharacterAssetCache';
import { mouthfuls } from '../../../../game/narrative/chapter1/riceMeal';
import { rigRiceHand } from './riceHand';
import { makeRiceDish, RICE_MODELS } from './riceDish';
import { dockTea, teaTrayDock, teaLean, teaMotion, sipSeconds, sipAt } from './riceTea';
import { makeRiceSpoon } from './riceSpoon';
import { riceSeat, setLunchTable } from './riceTable';
import { fitRouteProp, ROUTE_PROP_URL } from '../world/saigonRouteProps';
import { disposeScene } from './scene-kit';

// Decode the shipped vertices, armature, inverse binds and skin indices. Only
// browser texture decoding is skipped; the WebGL lab checks real materials.
async function disk(url: string) {
  const d = readFileSync('public' + url);
  const end = 20 + d.readUInt32LE(12);
  const asset = JSON.parse(d.toString('utf8',20,end));
  asset.materials = asset.materials.map(({name}:{name:string}) => ({name}));
  d.fill(32,20,end);
  Buffer.from(JSON.stringify(asset)).copy(d,20);
  const {scene} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(d).buffer,'');
  scene.updateMatrixWorld(true);
  return scene;
}

describe('S06 physical meal rig', () => {
  it('fits the actual bowl and reaches the food without moving the plate', async()=>{
    const source=await disk(ARMS_MODEL_PATH);
    let skin!: T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
    source.traverse(node=>{if(node instanceof T.SkinnedMesh) skin=node;});
    const hand=rigRiceHand(skin),arm=hand.arm;
    const dish=makeRiceDish('pork',name=>disk(RICE_MODELS+name+'.glb'));
    expect(await dish.ready).toBe(true);
    const order={id:1,dish:'pork',served:true,bites:0,paid:false,seat:1,sauceMl:0} as const;
    const motion=sauceMotion(dish.plate,dish.portions,order)!;
    const {bowl}=motion;
    const joint=(name:string)=>arm.skeleton.bones.find(b=>b.name.startsWith('DEF-'+name+'R_'))!;
    const {skinIndex,skinWeight}=arm.geometry.attributes;
    const digits=['thumb','f_index','f_middle','f_ring','f_pinky'];
    const vertices=[...new Set(arm.geometry.index!.array)].map(i=>{
      let top=0;
      for(let j=1;j<4;j++) if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,top)) top=j;
      const bone=arm.skeleton.bones[skinIndex.getComponent(i,top)];
      return {i,digit:digits.findIndex(s=>bone.name.includes(s))};
    });
    const p=new T.Vector3(),local=new T.Vector3(),inv=new T.Quaternion(),wrist=p.clone(),elbow=p.clone(),mid=p.clone();
    const worst:Record<string,number>={};
    const min=(what:string,n:number)=>{worst[what]=Math.min(worst[what]??Infinity,n);};
    for(let f=0;f<=70;f++){
      const t=Math.min(pourStart,f/40),ml=Math.max(0,f-50);
      const withdraw=motion.sample(t,{...order,sauceMl:ml},t===pourStart);
      hand.pour(bowl,withdraw);
      arm.updateMatrixWorld(true);
      joint('hand').getWorldPosition(wrist);
      joint('forearm').getWorldPosition(elbow).sub(wrist).negate();
      joint('f_middle01').getWorldPosition(mid).sub(wrist);
      min('bend',-T.MathUtils.radToDeg(elbow.angleTo(mid)));
      inv.copy(bowl.quaternion).invert();
      const contact=[1,1,1];
      for(const {i,digit} of vertices){
        arm.getVertexPosition(i,p);
        if(p.z<.17 && Math.abs(p.x)<.49)min('table',p.y);
        if(Math.hypot(p.x,p.z)<.120)min('plate',p.y);
        if(Math.hypot(p.x+.148,p.z+.084)<.049)min('soup',p.y);
        local.copy(p).sub(bowl.position).applyQuaternion(inv);
        const y=local.y+.01363,r=Math.hypot(local.x,local.z);
        const distance=Math.max(r-.033,y-.026,-y);
        min('bowl',distance);
        if(digit>=0&&digit<3)contact[digit]=Math.min(contact[digit],distance);
      }
      if(f>=21) expect(Math.max(...contact)).toBeLessThan(.001);
      const stream=dish.plate.getObjectByName('sauce-stream')!;
      if (t===pourStart && ml<20) {
        expect(stream.visible).toBe(true);
        const ray=new T.Raycaster(stream.position,new T.Vector3(0,-1,0),0,stream.scale.y/2);
        dish.plate.updateMatrixWorld(true);
        expect(ray.intersectObjects(mouthfuls.map(([name])=>dish.portions.get(name)!)).length).toBeGreaterThan(0);
        const rim=new T.Vector3(-.032,.01237,0).applyQuaternion(bowl.quaternion).add(bowl.position);
        expect(stream.position.clone().add(new T.Vector3(0,stream.scale.y/2,0)).distanceTo(rim)).toBeLessThan(.0001);
      } else expect(stream.visible).toBe(false);
    }
    expect(worst.bend).toBeGreaterThan(-36);
    expect(worst.bowl).toBeGreaterThan(0);
    expect(worst.table).toBeGreaterThan(.014);
    expect(worst.plate).toBeGreaterThan(.018);
    expect(worst.soup??Infinity).toBeGreaterThan(.045);
    hand.dispose(); dish.dispose(); disposeScene(dish.plate); disposeScene(source);
  },12000);

  it('sweeps the remaining rice only, keeping the stream over food at every bite count',async()=>{
    const dish=makeRiceDish('pork',name=>disk(RICE_MODELS+name+'.glb'));
    expect(await dish.ready).toBe(true);
    const order={id:1,dish:'pork',served:true,bites:0,paid:false,seat:1} as const;
    const motion=sauceMotion(dish.plate,dish.portions,order)!;
    const stream=dish.plate.getObjectByName('sauce-stream')!;
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    dish.plate.updateMatrixWorld(true);
    const source=await disk(ARMS_MODEL_PATH);
    let skin!: T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
    source.traverse(node=>{if(node instanceof T.SkinnedMesh)skin=node;});
    const hand=rigRiceHand(skin);
    const joint=(name:string)=>hand.arm.skeleton.bones.find(b=>b.name.startsWith('DEF-'+name+'R_'))!;
    const wrist=joint('hand'),elbow=joint('forearm'),middle=joint('f_middle01');
    const a=new T.Vector3(),b=a.clone(),c=a.clone(), grip=a.clone(), rest=a.clone();
    for(let bites=0;bites<mouthfuls.length;bites++){
      const remaining=mouthfuls.slice(bites).map(([name])=>dish.portions.get(name)!);
      const touched=new Set<string>();
      const last=new T.Vector3();
      for(let frame=0;frame<100;frame++){
        const ml=Math.floor(frame/5);
        motion.sample(pourStart,{...order,bites,sauceMl:ml},true,frame/5-ml);
        hand.pour(motion.bowl,0);
        hand.arm.updateMatrixWorld(true);
        wrist.getWorldPosition(a);
        elbow.getWorldPosition(b).sub(a).negate();
        middle.getWorldPosition(c).sub(a);
        expect(b.length()).toBeCloseTo(.2495,3);
        expect(T.MathUtils.radToDeg(b.angleTo(c))).toBeLessThan(36);
        motion.bowl.updateMatrixWorld(true);
        motion.bowl.worldToLocal(grip.copy(a));
        if(!frame&&!bites)rest.copy(grip);
        expect(grip.distanceTo(rest)).toBeLessThan(.0001);
        ray.ray.origin.copy(stream.position);
        ray.far=stream.scale.y/2;
        const hit=ray.intersectObjects(remaining)[0];
        expect(hit,'drip over rice at bite '+bites+', frame '+frame).toBeDefined();
        touched.add(hit.object.parent!.parent!.name);
        if(frame)expect(last.distanceTo(stream.position)).toBeLessThan(.003);
        last.copy(stream.position);
      }
      expect([...touched].sort()).toEqual(remaining.map(n=>n.name));
    }
    hand.dispose(); disposeScene(source); dish.dispose(); disposeScene(dish.plate);
  },12000);

  it('replays soft wet tracks after partial and full pours, including a bite in between',async()=>{
    const order={id:1,dish:'pork',served:true,bites:0,paid:false,seat:1} as const;
    const load=async()=>{
      const meal=makeRiceDish('pork',name=>disk(RICE_MODELS+name+'.glb'));
      expect(await meal.ready).toBe(true);
      return meal;
    };
    const snapshot=(meal:Awaited<ReturnType<typeof load>>)=>mouthfuls.map(([name])=>{
      const rice=meal.portions.get(name)!;
      const colours:number[]=[];
      rice.traverse(o=>{
        if(o instanceof T.Mesh)colours.push(...o.geometry.attributes.color.array);
      });
      return Buffer.from(colours);
    });
    const dish=await load();
    const dry=snapshot(dish);
    const motion=sauceMotion(dish.plate,dish.portions,order)!;
    const amounts=[0,0,0,0,0,0];
    for(let ml=1;ml<=20;ml++){
      const bites=ml<=3?0:1;
      amounts[bites]++;
      const now={...order,bites,sauceMl:ml,sauceByBite:amounts};
      motion.sample(pourStart,now,true);
      if(ml!==3&&ml!==20)continue;
      const wet=snapshot(dish);
      if(ml===3){
        expect(wet[0].equals(dry[0])).toBe(false);
        expect(wet[5].equals(dry[5])).toBe(true);
      }else expect(wet.every((x,i)=>!x.equals(dry[i]))).toBe(true);
      const replay=await load();
      sauceMotion(replay.plate,replay.portions,now);
      expect(snapshot(replay).every((x,i)=>x.equals(wet[i]))).toBe(true);
      replay.dispose(); disposeScene(replay.plate);
    }
    dish.dispose(); disposeScene(dish.plate);
  },12000);

  it('clears both 36 cm trays on the unchanged surface and keeps the server path open', async () => {
    const slot = { id: 'mission03-rice-counter', kind:'lunch-table', x:-18.61, y:.182, z:-132.5,
      yaw:Math.PI/2, maxScale:.92, maxWidth:1.44, maxDepth:1.74, maxHeight:1.01 } as const;
    const root = fitRouteProp(await disk(ROUTE_PROP_URL + 'lunch-table.glb'), slot)!;
    setLunchTable(root,slot);
    const surface = new T.Group();
    surface.position.set(slot.x, slot.y+.735, slot.z);
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
    for (const seat of [1,2]) {
      const {table, view, track} = riceSeat(surface,seat);
      const eye = table.worldToLocal(view.eye.clone());
      expect(eye.y).toBeCloseTo(.391,4);
      expect(eye.z).toBeCloseTo(.343,4);
      const origin = view.eye.clone();
      track(.016,false,0,teaLean(.52));
      expect(table.worldToLocal(view.eye.clone()).z).toBeCloseTo(.234,4);
      track(.016,false,0,teaLean(sipAt));
      expect(view.eye.equals(origin)).toBe(true);
      track(.016,false,0);
      expect(view.eye.equals(origin)).toBe(true);
      const glass = new T.Group();
      dockTea(table,glass);
      ray.ray.origin.copy(glass.localToWorld(new T.Vector3(0,.5,0)));
      expect(ray.intersectObject(root)[0]?.point.y).toBeCloseTo(slot.y+.734,3);
      for (const x of [-.205,0,.155]) for (const z of [-.16,0,.14]) {
        ray.ray.origin.copy(table.localToWorld(new T.Vector3(x,1,z)));
        expect(ray.intersectObject(root)[0]?.point.y).toBeCloseTo(slot.y+.734,3);
      }
    }
    ray.ray.origin.set(slot.x, 1.8, slot.z+.68);
    expect(ray.intersectObject(root)).toHaveLength(0);
    disposeScene(root);
  });

  it('clears the real ceramic lip and steel tray through all six scoops and returns', async () => {
    const dish = makeRiceDish('pork', name=>disk(RICE_MODELS+name+'.glb'));
    expect(await dish.ready).toBe(true);
    const utensil = makeRiceSpoon(dish.portions);
    const parts = utensil.spoon.children.filter((obj): obj is T.Mesh => obj instanceof T.Mesh);
    expect(parts).toHaveLength(2); // pressed bowl and tang; not the lifted food
    const ray = new T.Ray(new T.Vector3(0,1,0),new T.Vector3(0,-1,0));
    const point = new T.Vector3(), hit = new T.Vector3(), mouth = new T.Vector3(.008,.298,.368);
    const cell = (n:number)=>Math.floor(n*100);
    const surfaces = ['porcelain','tray'].map(name=>{
      const root = dish.plate.getObjectByName(name)!;
      const box = new T.Box3().setFromObject(root,true);
      // Bin triangles by XZ only. Use their actual height at each test point,
      // not the AABB: the rice is below the rim and the plate slopes outward.
      const bins = new Map<number,T.Triangle[]>();
      root.traverse(obj=>{
        if (!(obj instanceof T.Mesh)) return;
        const positions = obj.geometry.attributes.position, index = obj.geometry.index;
        const v = (i:number)=>new T.Vector3().fromBufferAttribute(positions,index ? index.getX(i) : i)
          .applyMatrix4(obj.matrixWorld);
        for (let i=0;i<(index?.count ?? positions.count);i+=3) {
          const t=new T.Triangle(v(i),v(i+1),v(i+2));
          const {min,max}=new T.Box3().setFromPoints([t.a,t.b,t.c]);
          for (let x=cell(min.x);x<=cell(max.x);x++) for (let z=cell(min.z);z<=cell(max.z);z++) {
            const key = x*100+z;
            const bin = bins.get(key);
            if (bin) bin.push(t);
            else bins.set(key,[t]);
          }
        }
      });
      return {name,bins,box,clearance:Infinity};
    });
    for (const index of mouthfuls.keys()) {
      for (const phase of ['grasp','lower','scoop','lift','eat','chew','swallow','return'] as const) {
        for (let frame=0;frame<=24;frame++) {
          utensil.animate({index,phase,progress:frame/24},mouth);
          utensil.spoon.updateMatrixWorld(true);
          for (const part of parts) {
            const positions = part.geometry.attributes.position;
            for (let i=0;i<positions.count;i++) {
              point.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld);
              if (point.y > .025) continue;
              ray.origin.set(point.x,1,point.z);
              for (const surface of surfaces) {
                if (point.y > surface.box.max.y+.003) continue;
                const triangles = surface.bins.get(cell(point.x)*100+cell(point.z));
                if (!triangles) continue;
                for (const t of triangles) if (ray.intersectTriangle(t.a,t.b,t.c,false,hit))
                  surface.clearance = Math.min(surface.clearance,point.y-hit.y);
              }
            }
          }
        }
      }
    }
    for (const {name,clearance} of surfaces) {
      expect(clearance,name).toBeGreaterThan(0);
      expect(clearance,name).toBeLessThan(.002);
    }
    utensil.dispose(); disposeScene(utensil.spoon); dish.dispose(); disposeScene(dish.plate);
  },12000);

  it('keeps Alex’s original bone lengths, limits wrist folding and lifts two matching portions per bite', async () => {
    const source = await disk(ARMS_MODEL_PATH);
    let skin!: T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
    source.traverse(node => { if (node instanceof T.SkinnedMesh) skin = node; });
    const hand = rigRiceHand(skin);
    const dish = makeRiceDish('pork', name => disk(RICE_MODELS+name+'.glb'));
    expect(await dish.ready).toBe(true);
    const spoon = makeRiceSpoon(dish.portions);
    dish.plate.add(spoon.spoon);
    const {arm} = hand;
    const load = spoon.spoon.getObjectByName('alex-lifted-mouthful')!;
    const joint = (name:string) => arm.skeleton.bones.find(b=>b.name.startsWith('DEF-'+name+'R_'))!;
    const elbow = joint('forearm'), wrist = joint('hand'), mid = joint('f_middle01');
    const mouth = new T.Vector3(.008,.298,.368);
    const unique = [...new Set(arm.geometry.index!.array)];
    const p = new T.Vector3();
    const wristPosition = new T.Vector3(), forearm = new T.Vector3(), palm = new T.Vector3();
    let minimum = Infinity, maximum = -Infinity, tableClearance = Infinity, wristBend = 0;
    for (const [index, names] of mouthfuls.entries()) {
      const rice = dish.portions.get(names[0])!;
      for (const phase of ['grasp','lower','scoop','lift','eat','chew','swallow','return'] as const) {
        for (const progress of [0,.25,.5,.75,1]) {
          const frame = { index, phase, progress };
          spoon.animate(frame,mouth);
          hand.animate(frame,spoon.spoon);
          arm.updateMatrixWorld(true);
          wrist.getWorldPosition(wristPosition);
          elbow.getWorldPosition(forearm).sub(wristPosition).negate();
          mid.getWorldPosition(palm).sub(wristPosition);
          wristBend = Math.max(wristBend,forearm.angleTo(palm));
          minimum = Math.min(minimum,forearm.length());
          maximum = Math.max(maximum,forearm.length());
          for (const vertex of unique) {
            arm.getVertexPosition(vertex,p);
            if (p.z < .17 && Math.abs(p.x) < .49) tableClearance = Math.min(tableClearance,p.y);
          }
          if (phase === 'scoop' && progress === 1) {
            expect(spoon.spoon.position.x).toBeCloseTo(rice.position.x,5);
            expect(spoon.spoon.position.z).toBeCloseTo(rice.position.z,5);
          }
          if (phase === 'lift') {
            expect(load.visible).toBe(true);
            expect(load.children.map(child=>child.name)).toEqual(names);
          }
          if (phase === 'eat' && progress === 1) {
            expect(spoon.spoon.position.distanceTo(mouth)).toBeLessThan(.001);
            expect(load.visible).toBe(false);
          }
        }
      }
    }
    expect(maximum - minimum).toBeLessThan(.0001);
    expect(minimum).toBeGreaterThan(.23);
    expect(tableClearance).toBeGreaterThan(0);
    expect(T.MathUtils.radToDeg(wristBend)).toBeLessThan(36);
    hand.animate(null,spoon.spoon);
    expect(arm.visible).toBe(false);
    hand.dispose(); spoon.dispose(); dish.dispose();
    disposeScene(source); disposeScene(dish.plate);
  }, 12000);

  it('lifts the actual iced tea to the lips with five finger contacts, clearing the table and preserving food', async () => {
    const source = await disk(ARMS_MODEL_PATH);
    let skin!: T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
    source.traverse(node => { if (node instanceof T.SkinnedMesh) skin = node; });
    const hand = rigRiceHand(skin);
    const dish = makeRiceDish('chicken', name => disk(RICE_MODELS+name+'.glb'));
    expect(await dish.ready).toBe(true);
    const glass = dish.plate.getObjectByName('traDa')!;
    const glassSize = glass.scale.clone();
    const tableRoot = new T.Group();
    dockTea(tableRoot,glass);
    const bounds = new T.Box3().setFromObject(glass,true);
    expect(bounds.max.z).toBeLessThan(-.16);
    expect(bounds.min.y).toBeCloseTo(0,4);
    const dock = glass.position.clone();
    const surfaces = new Map<string, T.BufferAttribute>();
    glass.traverse(node => {
      if (node instanceof T.Mesh) surfaces.set(node.material.name,node.geometry.attributes.position);
    });
    const p = new T.Vector3(), mouth = new T.Vector3(.008,.298,.368);
    const read = (part:string) => {
      const attr=surfaces.get(part)!;
      return Array.from({length:attr.count},(_,i)=>p.fromBufferAttribute(attr,i).y);
    };
    const tea = read('Tea'), ice = read('Ice');
    const sample = teaMotion(glass);
    const arm = hand.arm;
    const joint = (name:string) => arm.skeleton.bones.find(b=>b.name.startsWith('DEF-'+name+'R_'))!;
    const forearm = new T.Vector3(), wrist = new T.Vector3(), middle = new T.Vector3();
    const {skinIndex,skinWeight} = arm.geometry.attributes;
    const digits = ['thumb','f_index','f_middle','f_ring','f_pinky'];
    const vertices = [...new Set(arm.geometry.index!.array)].map(i => {
      let top = 0;
      for (let j=1;j<4;j++) if (skinWeight.getComponent(i,j)>skinWeight.getComponent(i,top)) top=j;
      const bone = arm.skeleton.bones[skinIndex.getComponent(i,top)];
      return { i, digit:digits.findIndex(s=>bone.name.includes(s)) };
    });
    const inv = new T.Quaternion();
    const eye = new T.Vector3(0,.391,.343);
    const forward = new T.Vector3(0, Math.sin(-.826), -Math.cos(-.826));
    let nearest = Infinity, table = Infinity, bend = 0, eyeDepth = Infinity;
    for (let frame = 0; frame <= 60; frame++) {
      const t = frame*sipSeconds/60;
      const withdraw = sample(t,mouth);
      eye.set(0, .391 - .012*teaLean(t), .343 - .109*teaLean(t));
      hand.drink(glass,withdraw);
      arm.updateMatrixWorld(true);
      joint('hand').getWorldPosition(wrist);
      joint('forearm').getWorldPosition(forearm).sub(wrist).negate();
      joint('f_middle01').getWorldPosition(middle).sub(wrist);
      expect(forearm.length()).toBeCloseTo(.2495,3);
      bend = Math.max(bend,forearm.angleTo(middle));
      inv.copy(glass.quaternion).invert();
      const contact = [1,1,1,1,1];
      for (const {i,digit} of vertices) {
        arm.getVertexPosition(i,p);
        if (p.z < .18 && Math.abs(p.x)<.51) table=Math.min(table,p.y);
        p.sub(glass.position).applyQuaternion(inv);
        const y = p.y+.050375;
        if (y < .001 || y > .099) continue;
        // Measured outer radius along the authored taper (metres).
        const r = y<.003 ? .025 : y<.01 ? .0265 : y<.082
          ? .027+.003*(y-.01)/.072 : .030+.0016*(y-.082)/.015;
        const gap = Math.hypot(p.x,p.z)-r;
        nearest = Math.min(nearest,gap);
        if (digit>=0) contact[digit]=Math.min(contact[digit],gap);
      }
      if (!withdraw) expect(Math.max(...contact)).toBeLessThan(.0015);
      glass.updateMatrixWorld(true);
      for (const attr of surfaces.values()) for (let i=0; i<attr.count; ++i) {
        const d = p.fromBufferAttribute(attr,i).applyMatrix4(glass.matrixWorld).sub(eye).dot(forward);
        eyeDepth = Math.min(eyeDepth, d);
      }
      if (frame === 32) {
        expect(read('Tea')).not.toEqual(tea);
        expect(read('Ice')).not.toEqual(ice);
        const rim = surfaces.get('Meniscus')!;
        let atLip = Infinity;
        for(let i=0;i<rim.count;i++) atLip=Math.min(atLip, p.fromBufferAttribute(rim,i).applyMatrix4(glass.matrixWorld).distanceTo(mouth));
        expect(atLip).toBeLessThan(.002);
      }
    }
    expect(T.MathUtils.radToDeg(bend)).toBeLessThan(33);
    expect(table).toBeGreaterThan(.003);
    expect(eyeDepth).toBeGreaterThan(.05); // OpenWorldEngine near plane, stricter than lab
    expect(nearest).toBeGreaterThan(0);
    expect(glass.position.distanceTo(dock)).toBeLessThan(.00001);
    expect(glass.scale.equals(glassSize)).toBe(true);
    expect(read('Tea')).toEqual(tea);
    expect(read('Ice')).toEqual(ice);
    expect([...dish.portions.values()].every(p=>p.visible)).toBe(true);
    hand.dispose(); dish.dispose(); disposeScene(dish.plate); disposeScene(tableRoot); disposeScene(source);
  }, 12000);
});

it('supports the full iced-tea base on the actual recessed tray, clear of the plate and rim',async()=>{
  const dish=makeRiceDish('pork',name=>disk(RICE_MODELS+name+'.glb'));
  expect(await dish.ready).toBe(true);
  const tray=dish.plate.getObjectByName('tray')!;
  const glass=dish.plate.getObjectByName('traDa')!;
  glass.position.copy(teaTrayDock);
  dish.plate.updateMatrixWorld(true);
  const base=new T.Box3().setFromObject(glass).min.y;
  const ray=new T.Raycaster();
  for(let i=0;i<13;i++){
    const angle=i/12*Math.PI*2, radius=i===12?0:.025;
    ray.set(new T.Vector3(teaTrayDock.x+Math.cos(angle)*radius,.1,teaTrayDock.z+Math.sin(angle)*radius),new T.Vector3(0,-1,0));
    const [floor]=ray.intersectObject(tray,true);
    expect(floor).toBeDefined();
    expect(Math.abs(base-floor.point.y)).toBeLessThan(.0004);
    expect(ray.intersectObject(dish.plate.getObjectByName('porcelain')!,true)).toHaveLength(0);
  }
  disposeScene(dish.plate);
});
