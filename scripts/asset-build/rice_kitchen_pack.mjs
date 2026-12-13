// Kitchen-display LOD built from the same Blender dishes used by the eater.
// Bake repeated servings offline; do not issue additional game-time meal loads.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {workSurface,printWrap} from './rice_kitchen_finish.mjs';
import {cookerSurfaces} from './rice_cooker_finish.mjs';
import {weatherGrill,seasonPork,chops} from './rice_grill_finish.mjs';
const req=createRequire(new URL('../../apps/game/package.json',import.meta.url));
const {NodeIO}=req('@gltf-transform/core');
const {ALL_EXTENSIONS}=req('@gltf-transform/extensions');
const {dedup,meshopt,prune,dequantize,simplify,weld,mergeDocuments,join,joinPrimitives,flatten,unpartition,transformPrimitive}=req('@gltf-transform/functions');
const {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier}=req('meshoptimizer');
const sharp=req('sharp');
const destination=resolve(import.meta.dirname,'../../apps/game/public/assets/chapter1/rice');
await mkdir(destination,{recursive:true});
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const glb=await io.read(resolve(process.argv[2],'kitchen.glb'));
const stage=glb.getRoot().listScenes()[0];
await workSurface(glb,sharp);
await printWrap(glb,sharp,process.argv[3]??destination);
await weatherGrill(glb,sharp);
await cookerSurfaces(glb,sharp);
// The four matte garnish colours should not cost four submissions. Convert
// only the cart's small, untextured inserts; never merge moving utensil nodes.
const structure=stage.listChildren().find(n=>n.getName()==='RiceKitchen').getMesh();
const inserts=structure.listPrimitives().filter(p=>['Pickled carrot','Melamine','Scallion','Scallion oil'].includes(p.getMaterial().getName()));
const insertMaterial=glb.createMaterial('S06 garnish').setRoughnessFactor(.44).setMetallicFactor(0).setDoubleSided(true);
for(const part of inserts) {
  const rgb=part.getMaterial().getBaseColorFactor().slice(0,3);
  const colors=new Float32Array(3*part.getAttribute('POSITION').getCount());
  for(let i=0;i<colors.length;i+=3) colors.set(rgb,i);
  part.setAttribute('COLOR_0',glb.createAccessor().setBuffer(glb.getRoot().listBuffers()[0]).setType('VEC3').setArray(colors));
  part.setMaterial(insertMaterial);
}
structure.addPrimitive(joinPrimitives(inserts));
for(const part of inserts) structure.removePrimitive(part);
for (const [dish,x,z] of [['pork',.343,-.144],['braised',.616,-.144],['chicken',.343,.127],['egg',.616,.127]]) {
  const source=await io.read(resolve(process.argv[3]??destination,dish+'.glb'));
  const scene=source.getRoot().listScenes()[0];
  for(const m of source.getRoot().listMaterials()) m.setNormalTexture(null);
  await source.transform(prune(),dequantize(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.103,error:.045}),join());
  for(const texture of source.getRoot().listTextures()) {
    const jpeg=await sharp(texture.getImage()).resize(192,192,{fit:'inside'}).jpeg({quality:83}).toBuffer();
    texture.setImage(jpeg).setMimeType('image/jpeg');
  }
  const copies=[[-.041,-.022,0,-.21],[.04,.025,.016,.2],[-.007,-.011,.039,-.82]];
  // Three cuts of the same ingredient. 5 mm wire crown at about .796 m.
  if(dish==='pork') for (const [dx,dz,a] of chops) {
    copies.push([-1.067+dx-x,.012+dz-z,-.052,a]);
  }
  const originals=scene.listChildren();
  for(const [dx,dz,dh,yaw] of copies) {
    const stack=source.createNode().setTranslation([x+dx,.85+dh,z+dz])
       .setRotation([0,Math.sin(yaw/2),0,Math.cos(yaw/2)]);
    const anchor=source.createNode().setTranslation([-.046,-.005,-.018]);
    for (const piece of originals) anchor.addChild(source.createNode().setMesh(piece.getMesh()).setMatrix(piece.getMatrix()));
    scene.addChild(stack.addChild(anchor));
  }
  for(const original of originals) original.dispose();
  await source.transform(flatten(),join(),prune());
  if(dish==='pork') {
    // join() preserves the first destination transform. Bake this isolated
    // copy before sampling the pan and grate locations in metre space.
    for(const node of scene.listChildren()) if(node.getMesh()) {
      for(const prim of node.getMesh().listPrimitives()) transformPrimitive(prim,node.getMatrix());
      node.setTranslation([0,0,0]).setRotation([0,0,0,1]).setScale([1,1,1]);
    }
    seasonPork(source,scene);
  }
  const incoming=mergeDocuments(glb,source).get(scene);
  let stockIndex=0;
  for(const node of incoming.listChildren()) {
    stage.addChild(node);
    node.setName('stock-'+dish+(stockIndex++?'-'+stockIndex:''));
  }
  incoming.dispose();
}
await glb.transform(unpartition(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:15}));
// Restore a physical edge pivot after meshopt recentres the cover.
const lid=stage.listChildren().find(n=>n.getName()==='RiceLid');
const pivot=[-.464,.53,.12];
lid.setTranslation(lid.getTranslation().map((v,i)=>v-pivot[i]));
stage.removeChild(lid);
stage.addChild(glb.createNode('RiceLidPivot').setTranslation(pivot).addChild(lid));
await io.write(resolve(destination,'kitchen.glb'),glb);
