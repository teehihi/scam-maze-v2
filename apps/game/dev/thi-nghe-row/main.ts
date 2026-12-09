import {fitAlleyLighting} from './alleyLight';
import * as T from 'three';
import {addCityLayer} from '../../src/features/citymap/cityLayer';
import {buildSaigonLayout} from '../../src/features/citymap/cityLayoutData';
import {buildCitySurface} from '../../src/features/citymap/citySurface';
import {selectThiNgheFrontage} from '../../src/features/citymap/thiNgheStreetArt/plan';
const all=buildSaigonLayout([]), surface=buildCitySurface(all,{coreAttached:true});
const plans=selectThiNgheFrontage(all,surface);
const p=new URLSearchParams(location.search), area=p.get('area')==='hem', dusk=p.get('dusk')==='1', before=p.get('before')==='1';
const scene=new T.Scene();scene.background=new T.Color(dusk?'#798997':'#adbfca');scene.fog=new T.Fog(scene.background,78,160);
const camera=new T.PerspectiveCamera(53,innerWidth/innerHeight,.08,240),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.20;
document.body.append(renderer.domElement);
scene.add(new T.HemisphereLight(dusk?'#aab9cf':'#e2edf1','#9c8c7a',dusk?1.63:1.52));
const sun=new T.DirectionalLight(dusk?'#ffbf89':'#ffdfbb',dusk?.81:2.42);
sun.castShadow=true;sun.shadow.bias=-.00022;sun.shadow.normalBias=.025;
const extra=p.get('cluster');
const focus=extra==='east'?[638,-352]:extra==='west'?[393,-397]:extra==='opposite'?[559,-358]:area?[426,-351]:p.get('wide')==='1'?[574,-367]:[561,-365];
if(p.get("alleySun")==="1"){
 sun.position.set(430.5,dusk?13:33,-305);
 sun.color.set(dusk?'#ffd1a2':'#fff0de');
 sun.intensity=dusk?2.00:2.42;
} else sun.position.set(focus[0]+41,dusk?15:34,focus[1]+27);
sun.target.position.set(focus[0],1.5,focus[1]);
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:140});scene.add(sun,sun.target);
const scope=(x:number,z:number)=>Math.abs(x-focus[0])<84&&Math.abs(z-focus[1])<76;
const city={...all, buildings:all.buildings.filter(b=>scope((b.x0+b.x1)/2,(b.z0+b.z1)/2)),props:all.props.filter(b=>scope(b.x,b.z))};
const layer=addCityLayer(scene,city,{software:true,coreAttached:true,thiNgheArt:!before,thiNgheAlleyFinish:p.get("road")==="1",reserveVinfastShowroom:true});
const ahead=p.get('oblique')==='1';
if(extra==='east'){camera.position.set(634.25,1.66,-348.6);camera.lookAt(638.0,2.97,-355.2);}
else if(extra==='west'){camera.position.set(384.7,1.66,-394.05);camera.lookAt(394.8,3.7,-396.05);}
else if(extra==='opposite'){camera.position.set(549.0,1.67,-365.1);camera.lookAt(564.6,3.15,-360.55);}
else if(area){camera.position.set(433.2,1.66,ahead?-342:-347.4);camera.lookAt(430.1,2.8,ahead?-351:-351.0);}
else if(p.get('wide')==='1'){camera.position.set(554.3,4.25,-338.5);camera.lookAt(574,3.5,-367);}
else if(p.get('ca')==='1'){camera.position.set(548.5,1.67,-359.6);camera.lookAt(548.3,2.60,-366.0);}
else {camera.position.set(547.4,1.66,-359.5);camera.lookAt(565.8,2.94,-367);}
let alleyLight:ReturnType<typeof fitAlleyLighting>|undefined;
const draw=()=>{
 layer.update(camera.position.x,camera.position.z,dusk?(p.get('alleySun')==='1'?.29:.84):0);
 if(p.get('relight')==='1'&&!alleyLight&&scene.getObjectByName('thi-nghe-art-4')?.visible&&scene.getObjectByName('thi-nghe-art-5')?.visible)
   alleyLight=fitAlleyLighting(scene,sun);
 renderer.render(scene,camera);
 const rows=plans.map(s=>({id:s.id,lot:s.lot.id,sidewalkDistance:s.sidewalkDistance,kinds:s.kinds,visible:!!scene.getObjectByName(s.id)?.visible}));
 Object.assign(window,{__thiRow:{rows,stats:{...renderer.info.render},camera:camera.position.toArray(),before,alleyLight}});
};
draw();for(const ms of [100,400,1200,2000,3200,4400])setTimeout(draw,ms);
document.body.dataset.ready='true';
