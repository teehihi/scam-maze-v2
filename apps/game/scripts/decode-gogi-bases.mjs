/** Recreate the two Blender inputs from the shipped, Meshopt/WebP NPCs.
 * Usage: node apps/game/scripts/decode-gogi-bases.mjs /absolute/output/dir
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
const game=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.resolve(process.argv[2]);
await fs.mkdir(dir,{recursive:true});
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
for(const name of ['yoshida','alice','arthur']){
  const source=path.join(game,`public/assets/testbus/ow/models/npc-${name}.optimized.glb`);
  const doc=await io.read(source);
  await doc.transform(dequantize());
  for(const t of doc.getRoot().listTextures()){
    const bytes=t.getImage();
    if(bytes&&t.getMimeType()==='image/webp'){
      t.setImage(new Uint8Array(await sharp(bytes).png().toBuffer())).setMimeType('image/png');
    }
  }
  for(const e of doc.getRoot().listExtensionsUsed()){
    if(e.extensionName==='EXT_meshopt_compression'||e.extensionName==='EXT_texture_webp')e.dispose();
  }
  await io.write(path.join(dir,name+'.glb'),doc);
}
