#!/usr/bin/env node
// Native /saigon stills only. Walk the real route separately with
// qa-saigon-centre.mjs --mode=l1 --probe --software.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const {values:opt}=parseArgs({options:{
  views:{type:'string'},out:{type:'string'},match:{type:'string'},software:{type:'boolean'},
  width:{type:'string',default:'3840'},source:{type:'string'},resume:{type:'boolean'},
}});
const width=Number(opt.width),height=width*9/16;
assert(Number.isInteger(height)&&height>=180&&width<=3840,'Use a 16:9 viewport up to 3840 × 2160');
const poses=JSON.parse(fs.readFileSync(new URL('./saigon-l1/cameras.json',import.meta.url)));
const ids=opt.views?.split(',')??Object.keys(poses);
assert(ids.length&&new Set(ids).size===ids.length);
for(const id of ids)assert(Object.hasOwn(poses,id)&&/^[a-zA-Z0-9-]+$/.test(id),'Unknown view '+id);
assert(opt.out && opt.source && /^[a-f0-9]{40}$/.test(opt.source),'Provide --out and --source with the full source commit');
const out=path.resolve(opt.out);
const base=new URL(process.env.BASE||'http://127.0.0.1:4312').origin;
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname));
fs.mkdirSync(out,{recursive:true});
const digest=buf=>createHash('sha256').update(buf).digest('hex');
function prior(dir,id){
  const file=path.join(dir,id), info=JSON.parse(fs.readFileSync(file+'.json','utf8'));
  assert.equal(info.id,id);
  assert.deepEqual(info.pose,poses[id]);
  assert.equal(info.width,width);
  assert.equal(info.height,height);
  assert.equal(info.sha256,digest(fs.readFileSync(file+'.png')));
  return info;
}
const remaining=ids.filter(id=>{
  if(!opt.resume || !fs.existsSync(path.join(out,id+'.json')))return true;
  const info=prior(out,id);
  assert.equal(info.source,opt.source);
  assert.equal(info.matched,opt.match?prior(opt.match,id).sha256:undefined);
  return false;
});
if(!remaining.length)process.exit(0);
const [sx,sz,heading,pitch]=poses[remaining[0]];
const entry=base+'/saigon?debug=1&hud=0&t='+(sx+509.5)+','+(sz-33)+'&ty=.72&yaw='+heading+'&pitch='+pitch+'&hour=13&weather=clear';
const mod=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const chromium=mod.chromium??mod.default.chromium;
const args=opt.software?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--no-zygote','--single-process','--in-process-gpu','--disable-dev-shm-usage',
  '--disable-features=UseSkiaRenderer,CanvasOopRasterization','--disable-accelerated-2d-canvas',
  '--renderer-process-limit=1','--js-flags=--max-old-space-size=2100']:[];
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:640,height:360},deviceScaleFactor:1});
  const error=msg=>{errors.push(msg);console.error(msg.slice(0,490));};
  page.on('pageerror',e=>error(e.message));
  page.on('console',m=>{
    if(m.type()==='error'&&!m.text().includes('Failed to load resource'))error(m.text());
    if(m.text().startsWith('L1 settling'))console.log(m.text());
  });
  page.on('requestfailed',r=>{
    const url=new URL(r.url());
    console.warn(r.failure()?.errorText,url.origin+url.pathname);
    if(url.origin===base)error('Failed local request '+url.pathname);
  });
  page.on('response',r=>{
    const url=new URL(r.url());
    if(url.origin===base && r.status()>=400)error(r.status()+' '+url.pathname);
  });
  await page.goto(entry,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__saigonEngine?.engine&&window.__saigonWorld&&
    (!window.__saigonEngine.performance||window.__saigonEngine.performance.report().marks
      .some(m=>m.label==='first expansion update after spawn preparation')),null,{timeout:240000,polling:500});
  console.log('Ready',browser.version(),entry);
  for(const id of remaining){
    const file=path.join(out,id),match=opt.match?prior(opt.match,id):null;
    assert(!fs.existsSync(file+'.png')&&!fs.existsSync(file+'.json'),'Refusing to overwrite '+file);
    const {png,...info}=await page.evaluate(async({id,pose,width,height,match})=>{
      const api=window.__saigonEngine,world=window.__saigonWorld,e=api.engine;
      const {camera:cam,renderer:r,scene}=e;
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const [x,z,yaw,pitch]=pose;
      world.setPos(x+509.5,.72,z-33,yaw,pitch);
      world.setTime(13);
      e.atmosphere.setWeather('clear',{immediate:true});
      let settled=false,sheets,visible;
      const material=()=>scene.getObjectByName('L1 slab and cores-solid')?.material?.uniforms;
      for(let i=0;i<190;i++){
        await frame();
        const stats=api.getCentreStats(),uniforms=material();
        sheets=uniforms?.uL1MaterialReady?.value;
        visible=scene.getObjectByName('L1 architectural detail')?.children.filter(
          g=>g.visible&&g.name.startsWith('L1 fit-out ')).length;
        if(i>0&&i%20===0)console.info('L1 settling',id,i,stats.queued,stats.retail.waiting,String(stats.detail),sheets);
        if(i>=5&&uniforms&&sheets!==0&&uniforms.uFinishReady?.value!==0&&stats.queued<0
          &&!stats.retail.waiting&&stats.detail.includes('L1')){settled=true;break;}
      }
      if(!settled)throw Error('Unsettled detail '+id+', materials '+sheets);
      await document.fonts.ready;
      const floor=id==='floor',before=scene.onBeforeRender;
      const pos=cam.position.clone(),rot=cam.quaternion.clone(),near=cam.near,far=cam.far;
      const originalDpr=r.getPixelRatio(),w=r.domElement.width/originalDpr,h=r.domElement.height/originalDpr;
      const changed=new Map();
      const show=object=>{
        if(object&&!object.visible){changed.set(object,object.visible);object.visible=true;}
      };
      scene.onBeforeRender=function(renderer,s,c,target){
        before.call(this,renderer,s,c,target);
        if(c!==cam||r!==renderer)return;
        if(floor){
          // Diagnostic cut through the complete live level. The player stays on L1.
          const group=scene.getObjectByName('L1 architectural detail');
          show(group);show(scene.getObjectByName('L1 slab and cores'));
          const fitted=new Set(group.children.filter(g=>g.visible&&g.name.startsWith('L1 fit-out ')).map(g=>g.name.split(' ').pop()));
          for(const g of group.children)if(g.name.startsWith('L1 concourse ')&&!fitted.has(g.name.split(' ').pop()))show(g);
          cam.position.set(509.5-34.85,86,-33+1.5);cam.rotation.set(-Math.PI/2,0,0,'YXZ');
          cam.near=86-3.63;cam.far=86-.6;cam.updateProjectionMatrix();
        }else cam.position.y=.72+1.62;
        cam.updateMatrixWorld();
        if(match){
          r.toneMappingExposure=match.exposure;
          if(e.postPass&&e.composer)e.postPass.uniforms.uExposure.value=match.exposure;
        }
      };
      try{
        r.setDrawingBufferSize(width,height,1);
        if(e.composer){e.composer.setPixelRatio(1);e.composer.setSize(width,height);}
        await frame();
        const canvas=r.domElement,gl=r.getContext();
        if(gl.isContextLost()||gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height||
          canvas.width!==width||canvas.height!==height)throw Error('Wrong native dimensions for '+id);
        const state=world.getState();
        return {png:canvas.toDataURL('image/png'),width,height,id,pose,sheets,visible,
          view:cam.matrixWorldInverse.toArray(),projection:cam.projectionMatrix.toArray(),
          eye:cam.position.toArray(),fov:cam.fov,exposure:r.toneMappingExposure,toneMapping:r.toneMapping,
          colorSpace:r.outputColorSpace,hour:state.timeOfDay,weather:state.weather,zone:state.zone.zone,
          feet:[state.feet.x,state.feet.y,state.feet.z],cutaway:floor};
      }finally{
        scene.onBeforeRender=before;
        for(const [g,old] of changed)g.visible=old;
        cam.position.copy(pos);cam.quaternion.copy(rot);cam.near=near;cam.far=far;
        cam.updateProjectionMatrix();cam.updateMatrixWorld();
        r.setDrawingBufferSize(w,h,originalDpr);
        if(e.composer){e.composer.setPixelRatio(originalDpr);e.composer.setSize(w,h);}
      }
    },{id,pose:poses[id],width,height,match});
    if(errors.length)throw Error(errors.join('\n').slice(0,950));
    assert.equal(info.zone,'Saigon Centre · L1');
    assert.equal(info.weather,'clear');
    assert.equal(info.hour,13);
    assert.equal(info.cutaway,id==='floor');
    if(match){
      assert.equal(match.browser,browser.version());
      for(const k of ['view','projection','eye','feet','fov','exposure']){
        const a=[info[k]].flat(),b=[match[k]].flat();
        assert(a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=1e-7),id+' changed '+k);
      }
    }
    const buf=Buffer.from(png.split(',')[1],'base64');
    assert.equal(buf.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(buf.readUInt32BE(16),width);assert.equal(buf.readUInt32BE(20),height);
    const sha256=digest(buf);
    const details={...info,entry,browser:browser.version(),sha256,matched:match?.sha256,source:opt.source};
    fs.writeFileSync(file+'.png',buf,{flag:'wx'});
    fs.writeFileSync(file+'.json',JSON.stringify(details,null,2)+'\n',{flag:'wx'});
    console.log(id,width,height,info.eye,sha256);
  }
}finally{
  if(errors.length)fs.writeFileSync(path.join(out,'errors-'+Date.now()+'.json'),JSON.stringify(errors,null,2));
  await browser.close().catch(()=>{});
}
