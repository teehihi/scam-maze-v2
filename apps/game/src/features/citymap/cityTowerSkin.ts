import * as THREE from "three";
import type { TowerFinish } from "./cityBuildingCharacter";

function paintTowerAtlas(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const albedo = document.createElement("canvas");
  const emission = document.createElement("canvas");
  albedo.width = emission.width = 512;
  albedo.height = emission.height = 512;
  const c = albedo.getContext("2d")!;
  const light = emission.getContext("2d")!;
  c.fillStyle = "#8a8c89";
  light.fillStyle = "#000";
  c.fillRect(0, 0, 256, 256);
  light.fillRect(0, 0, 256, 256);
  // Four stories and eight mullion bays per repeat. Only occasional interior windows emit.
  for (let row = 0; row < 4; row++) {
    for (let bay = 0; bay < 8; bay++) {
      const x = bay * 32, y = row * 64;
      const seed = (bay * 19 + row * 11 + bay * row * 7 + 3) % 23;
      const lit = seed < 4;
      c.fillStyle = "#3f474d";
      c.fillRect(x + 1, y + 4, 30, 49);
      const glass = c.createLinearGradient(0, y + 6, 0, y + 49);
      glass.addColorStop(0, lit ? "#8b8271" : seed % 4 === 0 ? "#95a6ab" : "#7e919a");
      glass.addColorStop(1, lit ? "#5c5146" : "#374955");
      c.fillStyle = glass;
      c.fillRect(x + 3, y + 6, 26, 45);
      c.fillStyle = "rgba(20,27,32,.36)";
      c.fillRect(x + 3, y + 37, 26, 1);
      if (lit) {
        light.fillStyle = seed % 2 === 0 ? "#dbb387" : "#c2c3b6";
        light.fillRect(x + 4, y + 9, 24, 36);
        light.fillStyle = "#756557";
        light.fillRect(x + 5, y + 10, 5, 34);
      }
    }
    c.fillStyle = "#626760";
    c.fillRect(0, row * 64 + 54, 256, 2);
    c.fillStyle = "#a2a499";
    c.fillRect(0, row * 64 + 62, 256, 2);
  }
  // Three contemporary vernaculars: cool office glazing, occupied concrete apartments,
  // and pale screened blocks. No baked full-scene reflections or exterior photographs.
  const finishes = [
    { shell:"#55616a", frame:"#37434b", top:"#849aa4", bottom:"#435762", cap:"#626d73", bays:8 },
    { shell:"#a49b8e", frame:"#585953", top:"#8c9796", bottom:"#465256", cap:"#817c70", bays:4 },
    { shell:"#a5aaa6", frame:"#505b58", top:"#8d9b99", bottom:"#435552", cap:"#838d87", bays:6 },
  ];
  finishes.forEach((finish,index) => {
    const tile=index+1, ox=(tile%2)*256, oy=Math.floor(tile/2)*256;
    c.fillStyle=finish.shell; c.fillRect(ox,oy,256,256);
    light.fillStyle="#000"; light.fillRect(ox,oy,256,256);
    const step=256/finish.bays;
    for(let row=0;row<4;row++){
      const floor=oy+row*64;
      c.fillStyle=finish.cap; c.fillRect(ox,floor+55,256,5);
      c.fillStyle="rgba(16,20,21,.27)"; c.fillRect(ox,floor+60,256,2);
      for(let bay=0;bay<finish.bays;bay++){
        const x=ox+bay*step, seed=(row*31+bay*17+tile*11+row*bay*3)%29;
        const margin=tile===1?2:tile===2?8:5, width=step-margin*2;
        const top=floor+(tile===1?5:10), height=tile===1?48:40;
        c.fillStyle=finish.frame; c.fillRect(x+margin,top,width,height);
        const glass=c.createLinearGradient(0,top,0,top+height);
        glass.addColorStop(0,seed%4===1?"#a4afb0":finish.top);
        glass.addColorStop(1,finish.bottom);
        c.fillStyle=glass; c.fillRect(x+margin+2,top+2,width-4,height-4);
        if(seed%5===2){
          c.fillStyle=tile===2?"rgba(191,181,155,.55)":"rgba(179,186,182,.42)";
          c.fillRect(x+margin+3,top+3,width*.37,height-6);
        }
        c.fillStyle=finish.frame; c.fillRect(x+step*.51,top+1,1.5,height-2);
        if(seed<4){
          light.fillStyle=seed%2===0?"#baa17c":"#afb9ad";
          light.fillRect(x+margin+3,top+4,width*(seed%2===0?.44:.62),height-10);
        }
        if(tile===2){
          c.fillStyle="#6a6660"; c.fillRect(x+margin-2,floor+39,width+4,13);
          c.fillStyle="#aaa398"; c.fillRect(x+margin-2,floor+39,width+4,2);
          c.fillStyle="rgba(44,42,39,.32)"; c.fillRect(x+margin-2,floor+51,width+4,3);
          if(seed%3===1){ c.fillStyle="#667269"; c.fillRect(x+step*.67,floor+35,6,5); }
        } else if(tile===3) {
          c.fillStyle="#8d9590";
          for(let fin=0;fin<3;fin++) c.fillRect(x+margin+width*(.61+fin*.12),top-1,2,height+2);
        }
      }
    }
  });
  return [albedo, emission].map((canvas) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }) as [THREE.CanvasTexture, THREE.CanvasTexture];
}

/** Turn the legacy octagonal drum into a rectangular shaft with shallow chamfers.
 * Change the actual geometry so shadow silhouettes, frustum bounds and visible walls agree.
 * Both meshes retain the same triangle count and wall/cap material groups. */
export function makeChamferedShaft(prism: THREE.BufferGeometry): THREE.BufferGeometry {
  const shaft = prism.clone();
  const pos = shaft.getAttribute("position");
  for (let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i);
    if(Math.abs(x) < .01 && Math.abs(z) < .01) continue; // The cap's centre.
    if(Math.abs(x) < Math.abs(z)) pos.setX(i,Math.sign(x)*.782);
    else pos.setZ(i,Math.sign(z)*.782);
    const uv=shaft.getAttribute("uv"), ny=shaft.getAttribute("normal").getY(i);
    if(Math.abs(ny)>.5){
      uv.setXY(i,.5+pos.getX(i)*.5,.5+pos.getZ(i)*.5*ny);
    } else {
      const vertex=Math.round(uv.getX(i)*8);
      const bevel=.20065, side=1.564, perimeter=4*(bevel+side);
      // The rotated prism starts on the +Z side, then traverses a narrow chamfer.
      const run=Math.floor(vertex/2)*(bevel+side)+(vertex%2?bevel:0);
      uv.setX(i,run/perimeter);
    }
  }
  // Shared ring normals rounded the glass even with very straight side faces.
  const faceted = shaft.toNonIndexed();
  faceted.computeVertexNormals();
  faceted.computeBoundingBox();
  faceted.computeBoundingSphere();
  shaft.dispose();
  return faceted;
}

export function withTowerFinishes(geometry: THREE.BufferGeometry, parts: readonly { towerFinish?: TowerFinish }[]) {
  const result = geometry.clone();
  result.setAttribute("aTowerFinish", new THREE.InstancedBufferAttribute(
    Float32Array.from(parts, ({towerFinish}) => towerFinish ?? 0), 1));
  return result;
}

export function makeCityTowerSkin(): THREE.MeshStandardMaterial {
  const [map, emissiveMap] = paintTowerAtlas();
  const material = new THREE.MeshStandardMaterial({
    map, emissiveMap, emissive: "#fff2dc", emissiveIntensity: 0,
    color: "#f2f4f4", roughness: 0.63, metalness: 0.12,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
      varying vec2 vTowerTile;
      varying float vTowerPhase;
      #ifdef USE_INSTANCING
      attribute float aTowerFinish;
      #endif
    `).replace("#include <uv_vertex>", `#include <uv_vertex>
      vTowerTile = vec2(0.0,0.5);
      vTowerPhase = 0.0;
      #ifdef USE_INSTANCING
      float towerX = length(instanceMatrix[0].xyz);
      float towerY = length(instanceMatrix[1].xyz);
      float towerZ = length(instanceMatrix[2].xyz);
      float span = mix(12.8, mix(11.6, 15.8, step(1.5,aTowerFinish)), step(.5,aTowerFinish));
      // Whole horizontal repeats close the cylinder seam. Keep the story pitch proportional to world height.
      vec2 towerRepeat = vec2(max(1.0, floor(3.06 * (towerX + towerZ) / span + 0.5)),
        max(0.5, floor(towerY / 3.15 + 0.5) * 0.25));
      vMapUv *= towerRepeat;
      vEmissiveMapUv *= towerRepeat;
      vTowerTile = vec2(mod(aTowerFinish,2.0),1.0-floor(aTowerFinish*.5))*.5;
      // Rotate occupancy by complete floors, not fractional rows. A different shaft offset does not
      // turn its window pattern upside down or cut a new floor through the top of the podium.
      vTowerPhase = step(.5,aTowerFinish) * mod(floor(abs(instanceMatrix[3].x) * .19 + abs(instanceMatrix[3].z) * .11),4.0) * .25;
      #endif
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vTowerTile;
      varying float vTowerPhase;
      vec4 sampleTower(sampler2D atlas, vec2 uv){
        vec2 p = (vec2(1.5)+fract(uv+vec2(0.0,vTowerPhase))*253.0)/512.0;
        return textureGrad(atlas,vTowerTile+p,dFdx(uv)*.49414,dFdy(uv)*.49414);
      }
    `).replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace(
      "texture2D( map, vMapUv )", "sampleTower( map, vMapUv )"
    )).replace("#include <emissivemap_fragment>", THREE.ShaderChunk.emissivemap_fragment.replace(
      "texture2D( emissiveMap, vEmissiveMapUv )", "sampleTower( emissiveMap, vEmissiveMapUv )"
    ));
  };
  material.customProgramCacheKey = () => "saigon-tower-curtain-wall-v2";
  return material;
}
