import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url));
const from=resolve(process.env.MAP_EDITOR_STATIC??resolve(dir,'../dist-map-editor'));
const out=resolve(process.argv[2]??resolve(dir,'../dist-map-editor-worker'),'server/index.js');
const assets=new Map();
const types={'.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
for(const name of readdirSync(from,{recursive:true})){
  const type=types[extname(name)];
  if(type){const binary=/^(image|model)\//.test(type);assets.set(name,{type,body:readFileSync(resolve(from,name),binary?'base64':'utf8'),binary});}
}
if(!assets.has('map-editor.html')||!assets.has('map-editor/saigon-v2.json'))throw Error('Incomplete map editor build');
mkdirSync(dirname(out),{recursive:true});
writeFileSync(out,readFileSync(resolve(dir,'worker.mjs'),'utf8')+'\nexport default {fetch:handler(new Map('+JSON.stringify([...assets])+'))};\n');
