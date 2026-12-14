// @vitest-environment node
import { expect,it } from 'vitest';
import {readFileSync} from 'node:fs';
import {Box3,Mesh,MeshStandardMaterial,Raycaster,Vector3} from 'three';
import {perforatedCaddy,riceTableware} from './riceTableware';
import {disposeScene} from './scene-kit';

it('uses open real holes, a rolled rim and actual utensils',()=>{
  const cup=perforatedCaddy();
  cup.updateMatrixWorld(true);
  const nearWall=(angle:number)=>{
    const direction=new Vector3(Math.sin(angle),0,Math.cos(angle));
    const eye=direction.clone().multiplyScalar(.058);eye.y=.008+.0166*.5;
    return new Raycaster(eye,direction.negate(),.001,.016).intersectObject(cup.children[0],false);
  };
  expect(nearWall(Math.PI*2*.50/18)).toHaveLength(0);
  expect(nearWall(Math.PI*2*.95/18).length).toBeGreaterThan(0);
  expect(new Box3().setFromObject(cup).max.y).toBeGreaterThan(.19);
  disposeScene(cup);
});
it('bundles static props by material and keeps them within the existing table',()=>{
  const group=riceTableware(.734);
  let meshes=0;
  group.traverse(node=>{if(node instanceof Mesh)meshes++;});
  const box=new Box3().setFromObject(group);
  expect(meshes).toBeLessThan(31);
  expect(box.min.y).toBeGreaterThan(.73);
  expect(box.max.x).toBeLessThan(.30);
  expect(box.min.x).toBeGreaterThan(-.35);
  disposeScene(group);
});

it('gives all three caddy spoons pressed steel bowls and a distinct reflective material',()=>{
  const cup=perforatedCaddy();
  const parts:Mesh[]=[];
  cup.traverse(node=>{
    if(node instanceof Mesh&&node.material.name==='inox-caddy-spoons')parts.push(node);
  });
  expect(parts).toHaveLength(6);
  expect(new Set(parts.map(part=>part.material)).size).toBe(1);
  const steel=parts[0].material as MeshStandardMaterial;
  expect(steel.metalness).toBeGreaterThan(.8);
  expect(steel.envMap).toBeNull(); // use the native atmospheric scene probe
  const head=parts[1].geometry;
  head.computeBoundingBox();
  const size=head.boundingBox!.getSize(new Vector3());
  expect(size.y).toBeGreaterThan(.05);
  expect(size.z).toBeLessThan(.011);
  expect(new Set(parts.map(part=>part.parent)).size).toBe(3);
  disposeScene(cup);
});

it('keeps every caddy utensil disjoint and inside the holder up to the lip',()=>{
  const cup=perforatedCaddy();
  cup.updateMatrixWorld(true);
  const items=cup.children.filter(node=>/^caddy-(chopstick|spoon)-/.test(node.name));
  expect(items).toHaveLength(13);
  const p=new Vector3();
  const boxes=items.map(item=>{
    const bounds:Box3[]=[];
    item.traverse(node=>{
      if(!(node instanceof Mesh))return;
      const vertices=node.geometry.attributes.position;
      for(let i=0;i<vertices.count;i++){
        p.fromBufferAttribute(vertices,i).applyMatrix4(node.matrixWorld);
        if(p.y<=.121)expect(Math.hypot(p.x,p.z),item.name+' at the rim').toBeLessThan(.047);
      }
      bounds.push(new Box3().setFromObject(node,true));
    });
    return bounds;
  });
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    for(const a of boxes[i])for(const b of boxes[j]){
      expect(a.intersectsBox(b),items[i].name+' versus '+items[j].name).toBe(false);
    }
  }
  disposeScene(cup);
});

it('ships a compressed Blender set with three separate films and visible fill volumes',()=>{
  const bytes=readFileSync('public/assets/chapter1/rice/table-accessories.glb');
  const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const materials=json.materials as {name:string;alphaMode?:string;normalTexture?: unknown;pbrMetallicRoughness?:{baseColorTexture?:unknown;metallicRoughnessTexture?:unknown}}[];
  expect(bytes.length).toBeLessThan(480_000);
  expect(json.extensionsUsed).toContain('EXT_meshopt_compression');
  expect(materials.filter(m=>m.name.startsWith('PET wall')&&m.alphaMode==='BLEND')).toHaveLength(3);
  expect(materials.filter(m=>m.name.startsWith('Condiment volume'))).toHaveLength(3);
  expect(materials.filter(m=>m.name.startsWith('Printed label')&&m.pbrMetallicRoughness?.baseColorTexture)).toHaveLength(3);
  expect(materials.find(m=>m.name.startsWith('Soft embossed'))?.normalTexture).toBeDefined();
  const solid=materials.find(m=>m.name.startsWith('Pulled mould'));
  expect(solid?.pbrMetallicRoughness?.metallicRoughnessTexture).toBeDefined();
});
