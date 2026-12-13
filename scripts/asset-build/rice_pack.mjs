// Pack original Blender models without joining portions across gameplay sockets.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

const req = createRequire(new URL('../../apps/game/package.json',import.meta.url));
const { NodeIO }=req('@gltf-transform/core');
const { ALL_EXTENSIONS }=req('@gltf-transform/extensions');
const { meshopt, dedup, prune }=req('@gltf-transform/functions');
const { MeshoptEncoder }=req('meshoptimizer');

const target = resolve(import.meta.dirname,'../../apps/game/public/assets/chapter1/rice');
await mkdir(target, {recursive: true});
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
for (const name of ['setting','pork','chicken','egg','braised']) {
  const file=name+'.glb';
  const doc=await io.read(resolve(process.argv[2],file));
  await doc.transform(dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14}));
  console.log(file,doc.getRoot().listNodes().map(n=>n.getName()),doc.getRoot().listTextures().length);
  await io.write(resolve(target,file),doc);
}
