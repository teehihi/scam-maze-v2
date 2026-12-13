import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { initialWaterAir, setWaterAir, WATER_IMPACTS, type WaterWeather } from "../testbus/openworld/world/waterWeather";
import { THI_NGHE_DECK } from "./cityThiNgheBridge";
import type { City, CityRect } from "./cityGen";

export const THI_NGHE_WATER_ID = "thi-nghe";
// Between the city ground (-.12) and every bridge driving surface (>= 0).
export const THI_NGHE_WATER_Y = -.10;

const MOVING_REFLECTION_INTERVAL_MS = 1000 / 15;
const MIN_MOVING_REFLECTION_FRAME_GAP = 3;
const IDLE_REFLECTION_INTERVAL_MS = 250;
const MAX_REFLECTION_COOLDOWN_MS = 500;
const REFLECTION_POSITION_EPSILON_SQ = .12 ** 2;
const REFLECTION_LOOK_DOT = Math.cos(.8 * Math.PI / 180);
const REFLECTION_RANGE_M = 85;

export function canalReflectionInRange(bounds: CityRect, eye: T.Vector3) {
  const dx = Math.max(bounds.x0-eye.x, 0, eye.x-bounds.x1);
  const dz = Math.max(bounds.z0-eye.z, 0, eye.z-bounds.z1);
  return eye.y > THI_NGHE_WATER_Y+.10 && eye.y < 25 && dx*dx+dz*dz <= REFLECTION_RANGE_M**2;
}

type CanalFrontage = Pick<City, "buildings" | "props">;

/**
 * Two horizontal scans of the actual north/south banks. One texel per metre,
 * four bytes for facade height, setback, foliage and lamp presence. Keep this
 * fallback for distant views and devices without a mirror pass.
 */
export function canalBankProfile(bounds: CityRect, city?: CanalFrontage) {
  const width = Math.ceil(bounds.x1 - bounds.x0);
  const data = new Uint8Array(width * 8);
  const scan = (from:number, to:number, z:number, height:number, kind:"building"|"tree"|"lamp") => {
    const south = z >= bounds.z1;
    const setback = south ? z - bounds.z1 : bounds.z0 - z;
    if (setback < 0 || setback > 50) return;
    const end = Math.min(width,Math.ceil(to-bounds.x0));
    for(let x=Math.max(0,Math.floor(from-bounds.x0));x<end;x++) {
      const i = 4 * (x + (south ? width : 0));
      if(kind === "building") {
        if(data[i] && data[i+1] < setback) continue;
        data[i] = Math.min(255, Math.round(height * 2));
        data[i+1] = Math.round(setback);
      } else if(kind === "tree") data[i+2] = 255;
      else data[i+3] = 255;
    }
  };
  if (city) {
    for(const b of city.buildings) if(!b.walkable)
      scan(b.x0,b.x1,b.z0 >= bounds.z1 ? b.z0 : b.z1,b.heightM,"building");
    for(const prop of city.props) if(prop.kind === "tree" || prop.kind === "lamp"){
      const half = prop.kind === "tree" ? 2 : .4;
      scan(prop.x-half,prop.x+half,prop.z,0,prop.kind);
    }
  }
  const map = new T.DataTexture(data,width,2);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Opaque canal surface. Close High-tier views can sample one small throttled mirror. */
export function mountThiNgheWater(
  root: T.Object3D,
  bounds: CityRect,
  canReflect?: () => boolean,
  primaryView?: T.PerspectiveCamera,
  city?: CanalFrontage,
) {
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, {
    air: { value: initialWaterAir() },
    bankX: { value: new T.Vector2(bounds.x0, 1/(bounds.x1-bounds.x0)) },
    bankZ: { value: new T.Vector2(bounds.z0,bounds.z1) },
    reflectionMap: { value: null }, reflectionMatrix: { value: new T.Matrix4() }, reflectionReady: { value: 0 },
    clock: { value: 0 }, night: { value: 0 }, rain: { value: 0 },
    sun: { value: new T.Vector3(.4,.7,-.6).normalize() },
  }]);
  const banks = canalBankProfile(bounds,city);
  uniforms.bankProfile = { value:banks };
  const material = new T.ShaderMaterial({
    name:"thi-nghe-alluvial-water",
    uniforms, fog:true,
    vertexShader: /* glsl */ `
      varying vec3 worldWater;
      varying vec4 reflectionUV;
      uniform mat4 reflectionMatrix;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position,1.0);
        vec4 mvPosition = viewMatrix * world;
        worldWater = world.xyz;
        reflectionUV = reflectionMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 worldWater;
      varying vec4 reflectionUV;
      uniform vec2 bankZ, bankX;
      uniform vec4 air;
      uniform sampler2D bankProfile;
      ${WATER_IMPACTS}
      uniform vec3 sun;
      uniform sampler2D reflectionMap;
      uniform float reflectionReady;
      uniform float clock, night, rain;
      #include <fog_pars_fragment>

      float rippleHash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031,.11369,.13787));
        q += dot(q,q.yzx + 19.19);
        return fract((q.x+q.y)*q.z);
      }
      // Analytic slope of a smooth value-noise heightfield, four samples
      // instead of recomputing the entire ripple function at offset points.
      vec2 rippleSlope(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 t = f*f*f*(f*(f*6.-15.)+10.);
        vec2 dt = 30.*f*f*(f-1.)*(f-1.);
        float a = rippleHash(i);
        float b = rippleHash(i+vec2(1.,0.));
        float c = rippleHash(i+vec2(0.,1.));
        float d = rippleHash(i+vec2(1.,1.));
        return dt*vec2(mix(b-a,d-c,t.y),mix(c-a,d-b,t.x));
      }

      void main() {
        vec2 p = worldWater.xz;
        vec3 eye = cameraPosition - worldWater;
        float dist = length(eye);
        vec3 V = eye / max(dist,.01);
        float nearDetail = 1. - smoothstep(20.,112.,dist);
        float fromBank = min(p.y-bankZ.x,bankZ.y-p.y);
        float openWater = smoothstep(.15,3.4,fromBank);
        // Carry suspended sediment downstream. Edge turbulence travels more
        // slowly in the sheltered strip parallel to the raised embankment.
        // Rotate the second scale so the layers never align into long bands.
        mat2 turn = mat2(.80,.60,-.60,.80);
        vec2 flow = p - vec2(.32,.022)*clock;
        float roof = 1.-smoothstep(12.15,12.35,abs(p.x-${((THI_NGHE_DECK.x0+THI_NGHE_DECK.x1)*.5).toFixed(1)}));
        float projectedX = p.x+sun.x*.54/max(.11,sun.y);
        float bridgeShade = 1.-smoothstep(11.72,12.93,abs(projectedX-560.));
        float footprint = length(fwidth(p));
        float baseKeep = 1.-smoothstep(.46,2.7,footprint);
        vec2 tilt = rippleSlope(flow*vec2(.96,1.48))*.087*baseKeep;
        float detailKeep = nearDetail*(1.-smoothstep(.13,.62,footprint));
        if(detailKeep > .001) {
          vec2 detail = turn * (flow*3.4) + vec2(.25,-.34)*clock;
          tilt += (transpose(turn)*rippleSlope(detail))*.055*detailKeep*(1.+rain*.52);
        }
        // Break up aligned crests with short waves driven by the same gusts
        // as the tree canopy. Anchor phase near the moving water, not the eye.
        float packet = .7+.3*sin(dot(flow,vec2(.94,.48))-.73*clock);
        float windCrest = dot(p - vec2(420.,-300.),air.xy)*8.8 - 5.4*clock;
        tilt += air.xy * (.067*air.z*packet*cos(windCrest+1.7*tilt.y))
          * (1.-smoothstep(.08,.38,footprint));
        tilt *= mix(.53,1.,openWater)*mix(.72,1.15,air.z);
        tilt += rainSlopes(p,clock,rain*(1.-roof),footprint);
        float cloudShadow = smoothstep(.18,.91,air.w);
        vec3 N = normalize(vec3(tilt.x,1.,tilt.y));
        vec3 R = reflect(-V,N);
        float fresnel = .0204+.9796*pow(1.-clamp(dot(V,N),0.,1.),5.);
        float altitude = smoothstep(-.12,.63,R.y);
        float dusk = (1.-smoothstep(.02,.29,sun.y))*(1.-night);
        float silt = .92+.08*sin(.09*flow.x+.43*flow.y+.43*sin(flow.x*.34));
        // Silt scatters warm light close to the revetment. The deep mid-channel
        // remains green-brown even when the reflected zenith turns blue.
        vec3 day = mix(vec3(.144,.106,.042),vec3(.061,.081,.048),openWater)*silt;
        vec3 dark = vec3(.013,.025,.022);
        vec3 horizon = mix(vec3(.30,.37,.40),vec3(.31,.25,.20),dusk*.76);
        vec3 zenith = vec3(.088,.204,.288);
        vec3 sky = mix(horizon,zenith,altitude);
        sky = mix(sky,vec3(.155,.196,.201),max(rain*.92,cloudShadow*.83));
        sky = mix(sky,mix(vec3(.056,.075,.086),vec3(.016,.030,.051),altitude),night);
        float glint = pow(max(dot(normalize(sun+V),N),0.),mix(97.,42.,rain));
        glint *= smoothstep(.01,.20,sun.y)*(1.-night)*(1.-cloudShadow*.96)*(1.-bridgeShade);
        // Intersect the reflected view with the bank, then with the facade
        // setback stored at that crossing. Blur silhouettes near grazing rays.
        float toBank = (R.z>0. ? bankZ.y-p.y : p.y-bankZ.x)/max(.08,abs(R.z));
        float bankU = (p.x+R.x*toBank-bankX.x)*bankX.y;
        vec4 profile = texture2D(bankProfile,vec2(clamp(bankU,0.,1.),R.z>0. ? .75 : .25));
        float facadeHeight = max(.0,R.y)*(toBank+profile.g*255./max(.08,abs(R.z)));
        float facade = smoothstep(.0,2.,profile.r*127.5-facadeHeight);
        float crown = profile.b*(1.-smoothstep(1.65,3.35,abs(R.y*toBank-4.)));
        float nearWall = 1.-smoothstep(.30,.72,R.y*toBank);
        float valid = smoothstep(.04,.24,abs(R.z))*smoothstep(0.,.015,min(bankU,1.-bankU));
        vec3 wall = mix(vec3(.152,.128,.099),vec3(.028,.024,.020),night);
        vec3 shade = mix(wall,mix(vec3(.023,.065,.028),vec3(.007,.014,.012),night),crown);
        sky = mix(sky,shade,valid*max(max(facade*.63,crown),nearWall*.86));
        sky += vec3(.88,.56,.18)*profile.a*night*valid*(1.-smoothstep(1.2,4.6,abs(R.y*toBank-5.5)));
        vec3 body = mix(day*(1.-cloudShadow*.31)*(1.-.58*bridgeShade),dark,night);
        if (reflectionReady > .5 && reflectionUV.w > .001) {
          vec2 uv = reflectionUV.xy/reflectionUV.w;
          uv += N.xz*vec2(.020,.025);
          vec2 border = min(uv,1.-uv);
          float edges = smoothstep(.005,.065,min(border.x,border.y));
          vec3 reflected = texture2D(reflectionMap,clamp(uv,.002,.998)).rgb;
          sky = mix(sky,reflected,.90*edges);
        }
        vec3 outgoing = mix(body,sky,.045+fresnel*.87);
        // Tighter bank shadow than the wide, uniform band on the original surface.
        outgoing *= mix(.58,1.,smoothstep(.03,1.65,fromBank));
        outgoing += mix(vec3(1.,.91,.73),vec3(1.,.71,.44),dusk)*glint*.30*openWater;
        gl_FragColor = vec4(outgoing,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  material.addEventListener("dispose",()=>banks.dispose());
  const mesh = new T.Mesh(new T.PlaneGeometry(bounds.x1-bounds.x0,bounds.z1-bounds.z0),material);
  mesh.name = "thi-nghe-canal-surface";
  mesh.rotation.x = -Math.PI/2;
  mesh.position.set((bounds.x0+bounds.x1)/2,THI_NGHE_WATER_Y,(bounds.z0+bounds.z1)/2);
  root.add(mesh);
  let mirror: Reflector | undefined;
  let lastCapture = -Infinity;
  let captureCooldownMs = 0;
  let lastVisibleFrame = -Infinity;
  let visibleFrameIntervalMs = 0;
  let framesSinceCapture = 0;
  let failed = false;
  const eye = new T.Vector3();
  const look = new T.Vector3();
  const capturedEye = new T.Vector3();
  const capturedLook = new T.Vector3();
  const capturedProjection = new T.Matrix4();
  mesh.onBeforeRender = (renderer, scene, camera, geometry, _material, group) => {
    // Rain/pool mirrors may see the canal too. Those cameras can sample the
    // current texture, but must never launch or invalidate another scene render.
    if (primaryView && camera !== primaryView) return;
    const perspective = camera as T.PerspectiveCamera;
    eye.setFromMatrixPosition(camera.matrixWorld);
    if (failed || !canReflect?.() || !perspective.isPerspectiveCamera || !canalReflectionInRange(bounds,eye)) {
      uniforms.reflectionReady.value=0;
      lastCapture=-Infinity;
      captureCooldownMs=0;
      lastVisibleFrame=-Infinity;
      visibleFrameIntervalMs=0;
      framesSinceCapture=0;
      return;
    }
    const now = performance.now();
    const visibleGap = now - lastVisibleFrame;
    lastVisibleFrame = now;
    framesSinceCapture++;
    // Ignore a visibility/tab-resume gap, but slow down capture when the
    // main render already struggles to deliver regularly spaced frames.
    if (visibleGap > 0 && visibleGap < IDLE_REFLECTION_INTERVAL_MS) {
      visibleFrameIntervalMs ||= visibleGap;
      visibleFrameIntervalMs += (visibleGap-visibleFrameIntervalMs)*.25;
    } else if (visibleGap >= IDLE_REFLECTION_INTERVAL_MS) {
      visibleFrameIntervalMs=0;
    }
    const sinceCapture = now - lastCapture;
    if (Number.isFinite(lastCapture) && framesSinceCapture < MIN_MOVING_REFLECTION_FRAME_GAP) return;
    const motionIntervalMs = Math.max(MOVING_REFLECTION_INTERVAL_MS,visibleFrameIntervalMs*MIN_MOVING_REFLECTION_FRAME_GAP);
    if (sinceCapture < Math.max(motionIntervalMs,captureCooldownMs)) return;
    look.setFromMatrixColumn(camera.matrixWorld, 2).normalize();
    const sameView = eye.distanceToSquared(capturedEye) <= REFLECTION_POSITION_EPSILON_SQ &&
      look.dot(capturedLook) >= REFLECTION_LOOK_DOT && capturedProjection.equals(camera.projectionMatrix);
    // Keep the water animation live every frame. Only the expensive second
    // scene render is less frequent while holding an almost identical view.
    if (sameView && sinceCapture < IDLE_REFLECTION_INTERVAL_MS) return;
    // Lazily allocate only after the canal has entered the player's frustum at High.
    mirror ??= new Reflector(mesh.geometry,{textureWidth:512,textureHeight:288,multisample:0,clipBias:.001});
    mirror.matrixWorld.copy(mesh.matrixWorld);
    const oldTarget=renderer.getRenderTarget(), oldFace=renderer.getActiveCubeFace(), oldMip=renderer.getActiveMipmapLevel();
    const oldShadowAuto=renderer.shadowMap.autoUpdate, oldShadowDirty=renderer.shadowMap.needsUpdate;
    const oldXr=renderer.xr.enabled, oldVisibility=mesh.visible;
    try {
      mesh.visible=false; // Avoid recursion; buildings and skinned pedestrians stay visible.
      renderer.shadowMap.needsUpdate=false;
      const mirrorMaterial = mirror.material as T.ShaderMaterial;
      mirror.onBeforeRender(renderer,scene,camera,geometry,mirrorMaterial,group);
      uniforms.reflectionMap.value=mirror.getRenderTarget().texture;
      uniforms.reflectionMatrix.value.copy(mirrorMaterial.uniforms.textureMatrix.value);
      uniforms.reflectionReady.value=1;
      lastCapture=now;
      framesSinceCapture=0;
      // An expensive submission should not cause back-to-back mirror renders
      // merely because that work already consumed the normal interval.
      captureCooldownMs=Math.min(MAX_REFLECTION_COOLDOWN_MS,(performance.now()-now)*4);
      capturedEye.copy(eye);
      capturedLook.copy(look);
      capturedProjection.copy(camera.projectionMatrix);
    } catch (error) {
      failed=true;
      uniforms.reflectionReady.value=0;
      console.warn("[saigon] Canal reflection skipped",error);
    } finally {
      mesh.visible=oldVisibility;
      renderer.xr.enabled=oldXr;
      renderer.shadowMap.autoUpdate=oldShadowAuto;
      renderer.shadowMap.needsUpdate=oldShadowDirty;
      renderer.setRenderTarget(oldTarget,oldFace,oldMip);
      if(perspective.viewport) renderer.state.viewport(perspective.viewport);
    }
  };
  return {
    mesh,
    disposeReflection() {
      mesh.onBeforeRender=()=>{};
      mirror?.dispose();
      mirror=undefined;
      uniforms.reflectionMap.value=null;
      uniforms.reflectionReady.value=0;
    },
    update(time:number, night:number, rain:number, sun?:T.Vector3, weather?:WaterWeather) {
      setWaterAir(uniforms.air.value,weather);
      uniforms.clock.value=time;
      uniforms.night.value=T.MathUtils.clamp(night,0,1);
      uniforms.rain.value=T.MathUtils.clamp(rain,0,1);
      if(sun) uniforms.sun.value.copy(sun);
    },
  };
}
