import { noRoofline, reflectedSkyGLSL, rooflineGLSL, shadeFacade, type Roofline } from "./cityRoofline";
import * as THREE from "three";
import type { TowerFinish } from "./cityBuildingCharacter";

function paintTowerAtlas(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const albedo = document.createElement("canvas");
  const emission = document.createElement("canvas");
  albedo.width = emission.width = 512;
  albedo.height = emission.height = 512;
  const c = albedo.getContext("2d")!;
  const light = emission.getContext("2d")!;
  // Eight cells in the same two 512-square textures; 32 texels per floor vertically.
  c.scale(1,.5); light.scale(1,.5);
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
  // Three original contemporary vernaculars: cool office glazing, occupied concrete apartments,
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
  // Alternate façades are structured differently, not recoloured copies of the three above.
  // 4: bright vertical fins and dark slot windows; 5: concrete gallery balconies;
  // 6: warm aggregate piers with alternating full windows and shaded vents.
  for(let tile=4;tile<=6;tile++){
    const ox=(tile%2)*256, oy=Math.floor(tile/2)*256;
    const bases=["#99aab0","#9a826e","#a59079"];
    c.fillStyle=bases[tile-4]; c.fillRect(ox,oy,256,256);
    light.fillStyle="#000"; light.fillRect(ox,oy,256,256);
    const bays=tile===4?8:tile===5?4:6, step=256/bays;
    for(let row=0;row<4;row++){
      const y=oy+row*64;
      for(let bay=0;bay<bays;bay++){
        const x=ox+bay*step, n=(tile*19+row*11+bay*7+row*bay*5)%31;
        if(tile===4){
          c.fillStyle="#526777"; c.fillRect(x+4,y+3,step-7,57);
          c.fillStyle=n%3===0?"#79939e":"#637b8d"; c.fillRect(x+6,y+4,step-10,43);
          c.fillStyle="#d0d6d3"; c.fillRect(x+1,y,3,64);
          c.fillStyle="#515c61"; c.fillRect(x+4,y+53,step-5,4);
          if(n<5){ light.fillStyle="#c1b891"; light.fillRect(x+7,y+5,step-13,33); }
        }else if(tile===5){
          c.fillStyle="#544c45"; c.fillRect(x+5,y+6,step-10,43);
          c.fillStyle=n%3===0?"#858b80":"#626e69"; c.fillRect(x+9,y+11,step*.53,24);
          c.fillStyle="#847664"; c.fillRect(x+step*.62,y+13,step*.22,25);
          c.fillStyle="#b7a892"; c.fillRect(x+3,y+39,step-6,5);
          c.fillStyle="#8d7965"; c.fillRect(x+3,y+44,step-6,8);
          for(let k=1;k<8;k++){c.fillStyle="#ad9f89";c.fillRect(x+6+k*6,y+43,1,8);}
          if(n<5){ light.fillStyle="#a7865e"; light.fillRect(x+11,y+12,step*.31,20); }
        }else{
          const large=(row+bay)%4!==0;
          c.fillStyle="#706656"; c.fillRect(x+6,y+7,step-12,47);
          c.fillStyle=large?"#6b8186":"#7d8377"; c.fillRect(x+8,y+10,step-16,large?39:22);
          c.fillStyle="#c0a68b"; c.fillRect(x+2,y,4,63);
          if(!large) for(let k=0;k<5;k++){ c.fillStyle="#56584f"; c.fillRect(x+9,y+11+k*4,step-18,1); }
          if(large&&n<4){ light.fillStyle="#c2ad89"; light.fillRect(x+11,y+12,step-24,27); }
        }
      }
      if(tile!==4){ c.fillStyle=tile===5?"#b6a58e":"#85765f"; c.fillRect(ox,y+55,256,tile===5?5:3); }
    }
  }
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

export function makeCityTowerSkin(
  night: THREE.IUniform<number> = {value:0},
  wetness: THREE.IUniform<number> = {value:0},
  roofline?: Roofline,
): THREE.MeshStandardMaterial {
  const [map, emissiveMap] = paintTowerAtlas();
  const material = new THREE.MeshStandardMaterial({
    map, emissiveMap, emissive: "#fff2dc", emissiveIntensity: 0,
    color: "#f2f4f4", roughness: 0.69, metalness: 0.025,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms,roofline ?? noRoofline);
    shader.uniforms.uTowerNight = night;
    shader.uniforms.uTowerWetness = wetness;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
      varying vec2 vTowerTile;
      varying float vTowerPhase;
      #ifdef USE_INSTANCING
      attribute float aTowerFinish;
      #endif
    `).replace("#include <uv_vertex>", `#include <uv_vertex>
      vTowerTile = vec2(0.0,.75);
      vTowerPhase = 0.0;
      #ifdef USE_INSTANCING
      float towerX = length(instanceMatrix[0].xyz);
      float towerY = length(instanceMatrix[1].xyz);
      float towerZ = length(instanceMatrix[2].xyz);
      float span = aTowerFinish < .5 ? 12.8 : aTowerFinish < 1.5 ? 11.6 :
        aTowerFinish < 3.5 ? 15.8 : aTowerFinish < 4.5 ? 19.4 : aTowerFinish < 5.5 ? 14.2 : 17.1;
      // Whole horizontal repeats close the cylinder seam. Keep the story pitch proportional to world height.
      vec2 towerRepeat = vec2(max(1.0, floor(3.06 * (towerX + towerZ) / span + 0.5)),
        max(0.5, floor(towerY / 3.15 + 0.5) * 0.25));
      vMapUv *= towerRepeat;
      vEmissiveMapUv *= towerRepeat;
      vTowerTile = vec2(mod(aTowerFinish,2.0),3.0-floor(aTowerFinish*.5))*vec2(.5,.25);
      // Rotate occupancy by complete floors, not fractional rows. A different shaft offset does not
      // turn its window pattern upside down or cut a new floor through the top of the podium.
      vTowerPhase = step(.5,aTowerFinish) * mod(floor(abs(instanceMatrix[3].x) * .19 + abs(instanceMatrix[3].z) * .11),4.0) * .25;
      #endif
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vTowerTile;
      varying float vTowerPhase;
      uniform float uTowerNight, uTowerWetness;
      ${rooflineGLSL}
      vec4 sampleTower(sampler2D atlas, vec2 uv){
        vec2 p = (vec2(1.5)+fract(uv+vec2(0.0,vTowerPhase))*vec2(253.0,125.0))/512.0;
        return textureGrad(atlas,vTowerTile+p,dFdx(uv)*vec2(.49414,.24414),dFdy(uv)*vec2(.49414,.24414));
      }
    `).replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace(
      "texture2D( map, vMapUv )", "sampleTower( map, vMapUv )"
    )).replace("#include <emissivemap_fragment>", THREE.ShaderChunk.emissivemap_fragment.replace(
      "texture2D( emissiveMap, vEmissiveMapUv )", "sampleTower( emissiveMap, vEmissiveMapUv )"
    )).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      // Rectangles measured in the same 256 x 64 pixel units as paintTowerAtlas.
      // Keep balcony parapets and structural piers diffuse at grazing angles.
      float finish = vTowerTile.x*2. + (3.-4.*vTowerTile.y)*2.;
      float n = finish < 1.5 || finish == 4. ? 8. : finish == 2. || finish == 5. ? 4. : 6.;
      vec2 cells = (vMapUv + vec2(0.,vTowerPhase))*vec2(n,4.);
      vec2 span = vec2(256./n,64.);
      vec2 local = vec2(fract(cells.x),1.-fract(cells.y))*span;
      vec2 footprint = max(vec2(.55),fwidth(cells)*span*.60);
      vec4 rect = finish < .5 ? vec4(3,6,29,51) :
                  finish < 1.5 ? vec4(4,7,28,51) :
                  finish < 2.5 ? vec4(10,12,54,39) :
                  finish < 3.5 ? vec4(7,12,36,48) :
                  finish < 4.5 ? vec4(6,4,28,47) :
                  finish < 5.5 ? vec4(9,11,43,35) : vec4(8,10,35,48);
      vec2 glassExtent = smoothstep(-footprint,footprint,min(local-rect.xy,rect.zw-local));
      float towerGlass = glassExtent.x*glassExtent.y;
      roughnessFactor = mix(.69-.13*uTowerWetness,.20-.06*uTowerWetness,towerGlass);
      diffuseColor.rgb *= 1.-.58*towerGlass;
    `).replace("#include <aomap_fragment>",shadeFacade("uTowerNight")).replace("#include <opaque_fragment>", `
      vec3 toEye = normalize(vViewPosition);
      vec3 direction = inverseTransformDirection(reflect(-toEye,normal),viewMatrix);
      float coat = .13+.75*pow(1.-clamp(dot(normal,toEye),0.,1.),5.);
      vec3 horizon = mix(vec3(.093,.092,.085),vec3(.70,.78,.82),smoothstep(-.18,.25,direction.y));
      horizon = mix(horizon,vec3(.20,.36,.53),smoothstep(.20,.92,direction.y));
      horizon = mix(horizon,vec3(.026,.030,.041),uTowerNight);
      if(towerGlass>.01) {
        ${reflectedSkyGLSL}
      }
      // Stagger light levels over complete floors even where the atlas repeats.
      float occupancy = fract(dot(floor(cells),vec2(.173,.612))+vTowerPhase);
      float suite = mix(.29,1.,smoothstep(.16,.59,occupancy));
      outgoingLight -= totalEmissiveRadiance*(1.-suite)*(1.-smoothstep(5.,16.,footprint.y));
      outgoingLight = mix(outgoingLight,horizon,coat*towerGlass);
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => "saigon-tower-curtain-wall-district-v5";
  return material;
}
