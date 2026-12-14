import * as T from "three";
import { describe, expect, it } from "vitest";
import { addDistantFacadeLayer, distantFacadeFor, thiNgheFacadeBank, thiNghePlasterPlan, withDistantFacadeData } from "./cityDistantFacades";
import { generateCity, type CityBuilding, type CityStreet } from "./cityGen";
import { SAIGON_GAMEPLAY_LAYOUT_OPTIONS } from "./cityLayoutData";
import { buildCitySurface } from "./citySurface";
import { buildCityMesh, type Part } from "./cityMesh";
import { THI_NGHE_NORTH_ID } from "./cityThiNgheNorthCollector";
import { THI_NGHE_COLLECTOR_ID } from "./cityThiNgheSouthCollector";

const lot: CityBuilding = { id:"test", district:"test",x0:-2,x1:2,z0:-3,z1:3,floors:3,heightM:9,
  kind:"house",facing:"s",on:"street" };
const box: Part = { x:0, y:0, z:0, sx:4, sy:9, sz:6, color:"#b9b0a5" };

describe("coarse residential walls", () => {
  it("keeps a stable atlas row on ordinary wall shells without painting protected anchors or utilities", () => {
    expect(distantFacadeFor(lot,9,3)).toEqual({facing:"s",tile:3});
    expect(distantFacadeFor(lot,9,8)).toEqual({facing:"s",tile:5});
    for (const excluded of [{...lot,anchor:"bitexco"},{...lot,walkable:true},{...lot,kind:"market"},{...lot,kind:"metro-site"}]) {
      expect(distantFacadeFor(excluded,9,3)).toBeUndefined();
    }
    expect(distantFacadeFor(lot,1.2,1)).toBeUndefined();
  });

  it("selects the canal face independently of entrances, within both collector frontages only", () => {
    const streets: CityStreet[] = [
      { id:THI_NGHE_NORTH_ID,name:"North",klass:"street",widthM:8,points:[[322,-322],[560,-322]] },
      { id:THI_NGHE_COLLECTOR_ID,name:"South",klass:"street",widthM:8,points:[[267,-279],[660,-279]] },
    ];
    const north: CityBuilding = {...lot,id:"bd-1",facing:"w",x0:395,x1:405,z0:-348,z1:-335};
    const south: CityBuilding = {...lot,id:"bd-2",facing:"e",x0:395,x1:405,z0:-269,z1:-257};
    const select = thiNgheFacadeBank(streets);
    expect(select(north,0)).toEqual({side:"s",tile:1,plaster:"#e9e4dc"});
    expect(select(south,1)).toEqual({side:"n",tile:2,plaster:"#c7d3d0"});
    for (const excluded of [{...north,id:"authored-house"},{...north,anchor:"bitexco"},
      {...north,kind:"market"},{...north,walkable:true},{...north,x0:280,x1:290},
      {...north,z0:-368,z1:-359},{...south,z0:-280}]) expect(select(excluded,0)).toBeUndefined();
    expect(thiNgheFacadeBank([])(north,0)).toBeUndefined();
  });

  it("selects the matte finish on both banks and the bridge sightline, but not Canal utilities", () => {
    const streets: CityStreet[] = [
      { id:THI_NGHE_NORTH_ID,name:"North",klass:"street",widthM:8,points:[[322,-322],[560,-322]] },
      { id:THI_NGHE_COLLECTOR_ID,name:"South",klass:"street",widthM:8,points:[[267,-279],[660,-279]] },
    ];
    const north = {...lot,id:"bd-5077",x0:546,x1:556,z0:-342,z1:-336,on:"court" as const };
    const plaster = thiNghePlasterPlan(streets);
    expect(plaster(north)).toBe(true);
    expect(plaster({...north,x0:630,x1:639,z0:-328,z1:-321})).toBe(true);
    expect(plaster({...north,x0:282,x1:290,z0:-267,z1:-250})).toBe(true);
    for (const excluded of [{...north,id:"authored-house"},{...north,anchor:"bitexco"},
      {...north,walkable:true},{...north,kind:"market"},{...north,x0:210,x1:220},
      {...north,z0:-420,z1:-407},{...north,z0:-300,z1:-288}]) expect(plaster(excluded)).toBe(false);
    expect(thiNghePlasterPlan([])(north)).toBe(false);
  });

  it("keeps wall geometry and every district descriptor while switching only matte materials", () => {
    const city=generateCity(undefined,SAIGON_GAMEPLAY_LAYOUT_OPTIONS);
    const surface=buildCitySurface(city,{coreAttached:true});
    const baseline=buildCityMesh(city,{surface,thiNghePlaster:false});
    const actual=buildCityMesh(city,{surface});
    const stripPlaster=(p:Part) => {
      if (!p.distantFacade?.plaster) return p;
      const {plaster:_, ...facade} = p.distantFacade;
      return {...p,distantFacade:facade};
    };
    expect(actual.boxes.map(stripPlaster)).toEqual(baseline.boxes);
    expect(actual.facadePanels).toEqual(baseline.facadePanels);
    expect(actual.prisms).toEqual(baseline.prisms);
    expect(actual.corridorFrontage).toEqual(baseline.corridorFrontage);
    const walls=actual.boxes.filter(p=>p.y===0 && p.distantFacade?.plaster);
    expect(walls.filter(p=>p.z < -322).length).toBeGreaterThan(10);
    expect(walls.filter(p=>p.z > -279).length).toBeGreaterThan(10);
    expect(walls.some(p=>p.distantFacade?.tubeCharacter !== undefined || p.distantFacade?.midriseCharacter !== undefined)).toBe(true);
  },20000);

  it("preserves grouped wall and roof draw indices and uploads only static instance flags", () => {
    const geometry = new T.BoxGeometry();
    const qualified = withDistantFacadeData(geometry, [
      box, {...box,distantFacade:{facing:"w",tile:4}}, {...box,distantFacade:{facing:"n",tile:2}},
      {...box,distantFacade:{facing:"w",tile:3,canalFacing:"s"}},
      {...box,distantFacade:{facing:"e",tile:5,canalFacing:"n"}},
      {...box,distantFacade:{facing:"e",tile:5,canalFacing:"n",upperOnly:true}},
    ]);
    expect(qualified.groups).toEqual(geometry.groups);
    expect(qualified.index?.array).toEqual(geometry.index?.array);
    expect(geometry.getAttribute("aCityDistantFacade")).toBeUndefined();
    const flags = qualified.getAttribute("aCityDistantFacade");
    expect(flags).toBeInstanceOf(T.InstancedBufferAttribute);
    expect(flags.array).toEqual(new Float32Array([0,0,0,-1,0,4,0,-1,2,-1,0,15,1,0,11,1,0,23]));
    geometry.dispose();
    qualified.dispose();
  });

  it("composes with the wall UV patch and the actual Standard shader without an extra material", () => {
    const material = new T.MeshStandardMaterial();
    const atlas = new T.Texture();
    const ready = {value: 0};
    let previous = false;
    material.onBeforeCompile = () => {previous=true;};
    addDistantFacadeLayer(material,atlas,ready);
    const shader = {
      ...T.ShaderLib.standard, uniforms: {},
    } as unknown as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader, {} as T.WebGLRenderer);
    expect(previous).toBe(true);
    expect(shader.uniforms.uCityDistantAtlas.value).toBe(atlas);
    expect(shader.uniforms.uCityDistantReady).toBe(ready);
    expect(shader.vertexShader).toContain("distance(cameraPosition,boxCenter)");
    expect(shader.vertexShader).toContain("abs(normal.y)");
    expect(shader.vertexShader).toContain("max(canalFront,canalFlank)");
    expect(shader.vertexShader).toContain("dot(normal.xz,frontage) < -.5");
    expect(shader.fragmentShader).toContain("vCityTubeStyle < -1.5");
    expect(shader.fragmentShader).toContain("paneMask = includeBay*pane.x*pane.y");
    expect(shader.fragmentShader).toContain("vec2(1.0,yScale)");
    expect(shader.fragmentShader).toContain("lowerBand && vCityCanalFacade > 1.5");
    expect(shader.fragmentShader).toContain("textureGrad(uCityDistantAtlas");
    expect(shader.fragmentShader).not.toContain("#include <map_fragment>");
    expect(shader.fragmentShader).not.toContain("#ifdef USE_INSTANCING");
    material.dispose();
    atlas.dispose();
  });
  it("keeps distinct shader cache entries and samples the same façade atlas in the matte variant", () => {
    const material = new T.MeshStandardMaterial();
    const normal = new T.MeshStandardMaterial();
    const atlas = new T.Texture();
    addDistantFacadeLayer(material,atlas,{value:1},true);
    addDistantFacadeLayer(normal,atlas,{value:1});
    const shader = {...T.ShaderLib.standard,uniforms:{}} as unknown as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader,{} as T.WebGLRenderer);
    expect(material.customProgramCacheKey()).not.toBe(normal.customProgramCacheKey());
    expect(shader.fragmentShader).toContain("facadeBlend *= mix(1.0,.48,wallMask)");
    expect(shader.fragmentShader).toContain("sampledDiffuseColor.rgb,faceAlbedo,facadeBlend");
    expect(shader.fragmentShader.match(/textureGrad\(uCityDistantAtlas/g)).toHaveLength(1);
    atlas.dispose();
    material.dispose();
    normal.dispose();
  });

});
