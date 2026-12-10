import { copyFileSync, cpSync, createReadStream, mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { isHouseType } from './src/features/map-editor/houses';

const root=dirname(fileURLToPath(import.meta.url));
const snapshot=resolve(root,'public/map-editor/saigon-v2.json');
const output=resolve(root,'dist-map-editor');
export default defineConfig({
  root, base:'./', publicDir:false,
  plugins:[{
    name:'private-saigon-map-snapshot',
    configureServer(server){
      server.middlewares.use('/houses',(req,res,next)=>{
        const name=req.url?.slice(1).split('?')[0];
        const asset=name?.match(/^([a-z0-9-]+)\.(jpg|glb)$/);
        if(!name||!asset||!isHouseType(asset[1])){next();return;}
        const file=resolve(root,'map-editor-assets/houses',name);
        res.setHeader('Content-Type',name.endsWith('.jpg')?'image/jpeg':'model/gltf-binary');createReadStream(file).pipe(res);
      });
      server.middlewares.use('/game-reference/pasteur.jpg',(_req,res)=>{res.setHeader('Content-Type','image/jpeg');createReadStream(resolve(root,'map-editor-assets/game-reference/pasteur.jpg')).pipe(res);});
      server.middlewares.use('/map-editor/saigon-v2.json',(_req,res)=>{
        try{const size=statSync(snapshot).size;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Content-Length',String(size));createReadStream(snapshot).pipe(res);}
        catch{res.statusCode=404;res.end('Bộ hình học v2 chưa được tạo.');}
      });
    },
    closeBundle(){cpSync(resolve(root,'map-editor-assets/houses'),resolve(output,'houses'),{recursive:true});cpSync(resolve(root,'map-editor-assets/game-reference'),resolve(output,'game-reference'),{recursive:true});mkdirSync(resolve(output,'map-editor'),{recursive:true});copyFileSync(snapshot,resolve(output,'map-editor/saigon-v2.json'));}
  }],
  server:{host:'127.0.0.1',port:5194,strictPort:true},
  build:{outDir:output,emptyOutDir:true,rollupOptions:{input:resolve(root,'map-editor.html')}},
});
