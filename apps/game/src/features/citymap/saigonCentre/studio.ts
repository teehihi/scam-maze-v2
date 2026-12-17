import * as T from 'three';
import type { Studio } from './atelier';
import { campaignLibrary } from './campaigns';
import { printFolio } from './folio';
import { printDining } from './diningPrint';
import { printTrack } from './trackPrint';
import { gardenCrowns } from './terraceGarden';
import { usesHallLightField } from './hallLighting';
import { printGogi } from './gogiArt';
import { checkoutPrint } from './gogiCheckoutPrint';
import { gogiLightField } from './gogiLighting';
import { gogiHouseUnit } from './gogiPlan';
import { makePrintRoom } from './printRoom';
import { ENTRANCES, GROUND, ORIGIN_X, ORIGIN_Z, type Deck } from './plan';
import { point } from './geometry';
import { programme } from './programme';
import { barInset, barShape, waveUnit } from './sushiPlan';
import { leLoiProbe, type StreetContext } from './streetProbe';
import streetShader from './street.frag.glsl?raw';
import vertexShader from './finish.vert.glsl?raw';
import lighting from './light.frag.glsl?raw';
import solid from './finish.frag.glsl?raw';
import flooring from './flooring.glsl?raw';
import clear from './glass.frag.glsl?raw';
import shadow from './shade.frag.glsl?raw';
import diningFoodColourRough from './art/gogi-food-color-rough.png';
import diningFoodNormal from './art/gogi-food-normal.png';
import gogiCutleryNormal from './art/gogi-cutlery-normal.png';
import gogiCutlerySurface from './art/gogi-cutlery-surface.png';
import diningColour from './art/gogi-dining-color.png';
import diningNormal from './art/gogi-dining-normal.png';
import diningSurface from './art/gogi-dining-surface.png';

/** Periodic mineral height, grain derivatives and aggregate in one RGBA tile. */
function makeGrain(){
  const n=256,texels=new Uint8Array(n*n*4);
  let seed=7281;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const heights=new Float32Array(n*n);
  for(let step=64;step>=1;step>>=1){
    const w=n/step;
    const knots=Float32Array.from({length:w*w},random);
    const at=(x:number,y:number)=>knots[(y%w)*w+x%w];
    const fade=(x:number)=>x*x*(3-2*x);
    for(let j=0;j<n;j++){
      const z=Math.floor(j/step),v=fade(j/step-z);
      for(let i=0;i<n;i++){
        const x=Math.floor(i/step),u=fade(i/step-x);
        const a=at(x,z)*(1-u)+at(x+1,z)*u;
        const b=at(x,z+1)*(1-u)+at(x+1,z+1)*u;
        heights[j*n+i]+=(a*(1-v)+b*v)*Math.sqrt(step);
      }
    }
  }
  const at=(x:number,z:number)=>heights[((z+n)%n)*n+(x+n)%n];
  const byte=(x:number)=>Math.max(0,Math.min(255,Math.round(x)));
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const i=4*(z*n+x);
    texels[i]=byte(at(x,z)*10.24);
    texels[i+1]=byte(128+(at(x+1,z)-at(x-1,z))*65);
    texels[i+2]=byte(128+(at(x,z+1)-at(x,z-1))*65);
    texels[i+3]=byte(255*random());
  }
  const tile=new T.DataTexture(texels,n,n,T.RGBAFormat);
  tile.name='Saigon Centre • mineral grain';
  tile.generateMipmaps=true;tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter;tile.needsUpdate=true;
  return tile;
}

export function makeStudio(){
  const print=makePrintRoom(),grain=makeGrain(),campaigns=campaignLibrary();
  const folio=campaignLibrary(printFolio,'Saigon Centre • L4 book jackets and drinks');
  const sport=campaignLibrary(printTrack,'Saigon Centre • L3 track launch');
  const dining=campaignLibrary(printDining,'Saigon Centre • L5 menus and dish cards');
  const till={value:null as T.CanvasTexture|null};
  const grillArt=campaignLibrary(c=>{
    printGogi(c);
    till.value=checkoutPrint(c.canvas);
    return ()=>{till.value?.dispose();till.value=null;};
  },'Saigon Centre • L5-11 menu and ingredients');
  const common={
    uNoise:{value:grain},uType:{value:print.sheet},uTenantArtwork:print.tenantArtwork,uOrigin:{value:new T.Vector3(ORIGIN_X,0,ORIGIN_Z)},
    uSun:{value:new T.Vector3(-.5,.79,.21)},uCloud:{value:0},uNight:{value:0},uTime:{value:0},uRain:{value:0},
    uHall:{value:null as T.DataTexture|null},
    uMirror:{value:null as T.Texture|null},uMirrorMatrix:{value:new T.Matrix4()},uReflect:{value:0},
    uReflectY:{value:GROUND.y as number},
  };
  const entrance=ENTRANCES.find(e=>e.id==='le-loi')!.line;
  const street={
    uStreetLine:{value:new T.Vector4(entrance.x,entrance.z,entrance.dx,entrance.dz)},
    uStreetPlanes:{value:new T.Vector4(0,0,0,0)},
    uStreet:{value:null as T.DataTexture|null},
    uWet:{value:0},
  };
  let surveyed=false;
  function prepareStreet(city:StreetContext,compact:boolean){
    if(surveyed)return;
    surveyed=true;
    const probe=leLoiProbe(city,compact);
    if(!probe)return;
    street.uStreet.value=probe.map;
    street.uStreetPlanes.value.copy(probe.planes);
  }
  const materials:T.ShaderMaterial[]=[];
  let grillLights: T.DataTexture | undefined;
  let cutlery: readonly [T.Texture, T.Texture] | undefined, cutleryLoads = 0;
  const cutleryReady = {value: 0};
  function loadCutlery() {
    if (cutlery) return cutlery;
    const loader = new T.TextureLoader();
    const load = (url:string, name:string) => {
      const tex = loader.load(url, () => { if (++cutleryLoads === 2) cutleryReady.value = 1; });
      tex.name=name;
      tex.colorSpace=T.NoColorSpace;
      tex.wrapS=T.RepeatWrapping; tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=4;
      return tex;
    };
    return cutlery=[load(gogiCutleryNormal,'GoGi brushed steel · normal'),load(gogiCutlerySurface,'GoGi brushed steel · roughness and colour')];
  }
  let furniture: readonly [T.Texture,T.Texture,T.Texture] | undefined, furnitureLoads=0;
  const furnitureReady={value:0};
  function loadFurniture() {
    if(furniture)return furniture;
    const loader=new T.TextureLoader();
    const load=(url:string,name:string)=>{
      const t=loader.load(url,()=>{if(++furnitureLoads===3)furnitureReady.value=1;});
      t.name=name;t.colorSpace=T.NoColorSpace;t.anisotropy=4;
      return t;
    };
    return furniture=[load(diningColour,'GoGi dining colour'),load(diningNormal,'GoGi dining normals'),load(diningSurface,'GoGi dining roughness and AO')];
  }
  let food: readonly [T.Texture,T.Texture] | undefined, foodLoads=0;
  const foodReady={value:0};
  function loadDiningFood() {
    if(food)return food;
    const loader=new T.TextureLoader();
    const load=(url:string,name:string)=>{
      const t=loader.load(url,()=>{if(++foodLoads===2)foodReady.value=1;});
      t.name=name;t.colorSpace=T.NoColorSpace;t.anisotropy=4;
      t.premultiplyAlpha=false;
      return t;
    };
    return food=[load(diningFoodColourRough,'Dining food colour and roughness'),load(diningFoodNormal,'Dining food normals')];
  }
  function studio(deck:Deck,exterior=false):Studio {
    const gallery=usesHallLightField(deck);
    const local:Record<string,T.IUniform>=gallery?{
      uInsert:deck.label==='L5'?dining.sampler:deck.label==='L4'?folio.sampler:deck.label==='L3'?sport.sampler:campaigns.sampler,
      uHall:{value:null},uMirror:{value:null},uMirrorMatrix:{value:new T.Matrix4()},
      uReflect:{value:0},uReflectY:{value:deck.y},
    }:{};
    if(!exterior && deck.label==='L5'){
      const units = programme(deck);
      const grill = units.find(s => s.id === gogiHouseUnit)!;
      local.uGoGiArt = grillArt.sampler;
      local.uGoGiTill = till;
      const [normal,surface]=loadCutlery();
      local.uGoGiCutleryNormal={value:normal};
      local.uGoGiCutlerySurface={value:surface};
      local.uGoGiCutleryReady=cutleryReady;
      const [colour,detail,traits]=loadFurniture();
      local.uGoGiFurnitureColour={value:colour};
      local.uGoGiFurnitureNormal={value:detail};
      local.uGoGiFurnitureSurface={value:traits};
      local.uGoGiFurnitureReady=furnitureReady;
      const [foodColour,foodNormal]=loadDiningFood();
      local.uDiningFoodColourRough={value:foodColour};
      local.uDiningFoodNormal={value:foodNormal};
      local.uDiningFoodReady=foodReady;
      local.uGoGiLayout = { value: new T.Vector4(grill.front.x, grill.front.z, grill.width, grill.depth) };
      local.uGoGiField = { value: grillLights ??= gogiLightField(grill) };
      const wave=units.find(s=>s.id===waveUnit)!;
      const [x,z]=point(wave.front,0,wave.depth-barInset);
      local.uBarFrame={value:new T.Vector4(x,z,wave.front.dx,wave.front.dz)};
      local.uBarShape={value:new T.Vector4(...barShape)};
      local.uOakBay={value:new T.Vector3(wave.width*.5,barInset-wave.depth,barInset)};
    }
    if(!exterior && deck.label==='L4'){
      const rooms=programme(deck);
      for(const [key,id] of [['uPorcelain','L4-12'],['uBooks','L4-14'],['uLounge','L4-15'],['uBrew','L4-16']]){
        const s=rooms.find(room=>room.id===id)!;
        local[key]={value:new T.Vector4(s.front.x,s.front.z,s.width,s.depth)};
      }
    }
    function surface(name:string,body:string,transparent=false){
      const mat=new T.ShaderMaterial({
        name:'Saigon Centre • '+(exterior?'envelope':deck.label)+' '+name,
        uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...common,...local,
          ...(exterior ? {...street,uCrowns:{value:gardenCrowns}} : {}),
          uFloor:{value:new T.Vector2(deck.y,deck.soffit)},uExterior:{value:exterior?1:0}},
        defines:exterior?{SC_GROUND:1,SC_CROWNS:gardenCrowns.length/4}:deck===GROUND?{SC_GROUND:1}:deck.label==='L5'?{SC_GALLERY:1,SC_DINING:1}:
          deck.label==='L4'?{SC_GALLERY:1,SC_WEST_HALL:1}:gallery?{SC_GALLERY:1}:{},
        vertexShader,fragmentShader:lighting+'\n'+(exterior?streetShader+'\n':'')+body,
        side:T.DoubleSide,transparent,depthWrite:!transparent,fog:true,
      });
      mat.forceSinglePass=true;
      materials.push(mat);
      return mat;
    }
    const flooringPass=!exterior && (deck===GROUND || deck.label==='L4' || deck.label==='L5');
    const finish=flooringPass ? flooring+'\n'+solid : solid;
    return {solid:surface('finish',finish),clear:surface('laminated glass',clear,true),shadow:surface('ambient',shadow,true)};
  }
  const exterior=studio(GROUND,true);
  const decks=new Map<number,Studio>();
  function floor(deck:Deck) {
    let s=decks.get(deck.index);
    if(!s){s=studio(deck);decks.set(deck.index,s);}
    return s;
  }
  function update(time:number,night:number,rain:number,cloud:number,sun?:T.Vector3,wetness=rain) {
    street.uWet.value=wetness;
    common.uTime.value=time;common.uNight.value=night;common.uCloud.value=cloud;common.uRain.value=rain;
    if(sun&&sun.lengthSq()>.001)common.uSun.value.copy(sun).normalize();
  }
  function dispose(){
    grillLights?.dispose();
    cutlery?.forEach(tex=>tex.dispose());
    furniture?.forEach(tex=>tex.dispose());
    food?.forEach(tex=>tex.dispose());
    grillArt.dispose();
    street.uStreet.value?.dispose();street.uStreet.value=null;
    print.dispose();grain.dispose();campaigns.dispose();folio.dispose();sport.dispose();dining.dispose();
    for(const m of materials)m.dispose();
    materials.length=0;decks.clear();
  }
  return {print,campaigns,folio,sport,dining,grillArt,exterior,floor,common,prepareStreet,update,dispose};
}
export type Mill=ReturnType<typeof makeStudio>;
