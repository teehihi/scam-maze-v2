import * as T from "three";
import { addCityLayer } from "../../src/features/citymap/cityLayer";
import { buildSaigonLayout } from "../../src/features/citymap/cityLayoutData";
import { buildCitySurface } from "../../src/features/citymap/citySurface";
import { buildCityMesh } from "../../src/features/citymap/cityMesh";

const params = new URLSearchParams(location.search);
const before = params.has("before");
const midrise = params.get("view") === "midrise";
const street = params.get("view") === "street" || midrise;
const night = params.has("night");
const city = buildSaigonLayout([]);
const surface = buildCitySurface(city, {coreAttached:true});
const probe = buildCityMesh(city, {surface});
const variants = [1,2,3].map(finish=>probe.prisms.filter(p=>p.towerFinish===finish && p.y<19 && p.sy>18));
const groups = variants[0].flatMap(a=> {
  const dist=(p:typeof a)=>Math.hypot(p.x-a.x,p.z-a.z);
  const b=variants[1].filter(p=>dist(p)>25).sort((l,r)=>dist(l)-dist(r))[0];
  const c=variants[2].filter(p=>dist(p)>22 && Math.hypot(p.x-b.x,p.z-b.z)>22).sort((l,r)=>dist(l)-dist(r))[0];
  return [{x:(a.x+b.x+c.x)/3,z:(a.z+b.z+c.z)/3, parts:[a,b,c], score:dist(b)+dist(c)}];
}).sort((a,b)=>a.score-b.score);
const homeCandidates=probe.boxes.filter(p=>p.y===0 && (midrise ? p.distantFacade?.midriseCharacter!==undefined && !p.distantFacade.frontOnly : p.distantFacade?.tubeHouse && p.sy>=6 && p.sy<=15) && p.x > -120 && p.x < 1100 && p.z > -880 && p.z < 700);
const selectedHomes=homeCandidates.map(a=>{
  const side=a.distantFacade!.facing;
  const same=homeCandidates.filter(p=>p!==a && p.distantFacade?.facing===side &&
    (side==="n"||side==="s" ? Math.abs(p.z-a.z)<4 && Math.abs(p.x-a.x)<20 : Math.abs(p.x-a.x)<4 && Math.abs(p.z-a.z)<20));
  const vector=side==="n"?[0,-1]:side==="s"?[0,1]:side==="w"?[-1,0]:[1,0];
  const distance=(side==="n"||side==="s"?a.sz:a.sx)/2;
  const streetScore=[3,6,9,12].filter(d=>surface.onSurface(a.x+vector[0]*(distance+d),a.z+vector[1]*(distance+d),"asphalt")).length;
  const focusStyle = params.get("style");
  const exactStyle = focusStyle!==null && (midrise?a.distantFacade?.midriseCharacter:a.distantFacade?.tubeCharacter)===Number(focusStyle);
  return {a, same, vector, distance, score:same.length+streetScore+(exactStyle?25:0)};
}).sort((a,b)=>b.score-a.score);

const testGroup = groups[Number(params.get("group"))||0];
const home = selectedHomes[Number(params.get("home"))||0];
const focus=street?home.a:params.has("group")?testGroup:{x:345.46156693308126,z:-137.26303425779102};
const local = (x:number,z:number)=>Math.hypot(x-focus.x,z-focus.z) < (street?120:230);
const slice = {...city,buildings:city.buildings.filter(b=>local((b.x0+b.x1)/2,(b.z0+b.z1)/2)),
  props:city.props.filter(p=>local(p.x,p.z))};
const meshData=buildCityMesh(slice,{surface, districtCharacter:midrise || !before, midriseCharacter:midrise ? !before : !params.has("legacyMidrise"), podiumCharacter:!params.has("plainPodiums")});
const scene=new T.Scene();
scene.background=new T.Color(night?"#25374c":"#b7c7cf"); scene.fog=new T.FogExp2(scene.background,street?.004:.0025);
const camera=new T.PerspectiveCamera(street?60:46,innerWidth/innerHeight,.1,770);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.18;
document.body.append(renderer.domElement);
const hemi=new T.HemisphereLight(night?"#9daed8":"#e8f2f8", "#989181",night?.66:1.65);
const sun=new T.DirectionalLight(night?"#91acfb":"#ffecd5",night?.72:2.05);
sun.position.set(focus.x+95,80,focus.z+(street?home.vector[1]*100:110));
if(street && home.vector[0])sun.position.x=focus.x+home.vector[0]*100;
sun.target.position.set(focus.x,8,focus.z);
sun.castShadow=true; sun.shadow.bias=-.00023; sun.shadow.normalBias=.045; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-145,right:145,top:145,bottom:-145,near:1,far:420});
scene.add(sun,sun.target,hemi);
if(street){
  const [dx,dz]=home.vector;
  const along = Number(params.get("shift")??9);
  const distance=home.distance+Number(params.get("out")??(midrise?28:13));
  camera.position.set(focus.x+dx*distance-dz*along,Number(params.get("y")??(midrise?4:2.1)),focus.z+dz*distance+dx*along);
  camera.lookAt(focus.x,midrise?9:4.5,focus.z);
} else {
  const angle = Number(params.get("angle")??1.16), distance=Number(params.get("out")??131);
  camera.position.set(focus.x+Math.cos(angle)*distance,Number(params.get("y")??45),focus.z+Math.sin(angle)*distance);
  camera.lookAt(focus.x,35,focus.z);
}
const layer=addCityLayer(scene,slice,{software:true,coreAttached:true, meshData});
const draw=()=>{
  layer.update(camera.position.x,camera.position.z,night?.94:0);
  renderer.render(scene,camera);
  Object.assign(window,{__buildingCheck:{...renderer.info.render,focus, camera:camera.position.toArray(),
    sourceBuildings:slice.buildings.length, testedHouses:meshData.boxes.filter(p=>p.distantFacade?.tubeHouse).length,
    midriseBlocks:meshData.boxes.filter(p=>p.y===0 && p.distantFacade?.midriseCharacter!==undefined).length}});
};
draw();
for (const ms of [200,650,1400,2600,4300])setTimeout(draw,ms);
setTimeout(()=>{document.body.dataset.ready="true";},4700);
