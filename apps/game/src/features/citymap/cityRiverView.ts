import * as T from "three";
import { initialWaterAir, setWaterAir, type WaterWeather } from "../testbus/openworld/world/waterWeather";
import type { CityRect } from "./cityGen";

export const SAIGON_RIVER_ID = "saigon-river";
export const SAIGON_RIVER_Y = -.13;
const DAY = new T.Color("#606e64");
const NIGHT = new T.Color("#172329");
const SKY = new T.Color("#8baab4");

/** Cheap opaque water for the far river: one plane and no reflection capture. */
export function mountCityRiverView(root: T.Object3D, bounds: CityRect, software = false) {
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, {
    dayWater: { value: DAY }, nightWater: { value: NIGHT }, skyTone: { value: SKY },
    riverAir: { value:initialWaterAir() }, riverSun: { value:new T.Vector3(0,1,0) },
    riverTime: { value: 0 }, riverNight: { value: 0 },
  }]);
  const material = new T.ShaderMaterial({
    fog: true,
    uniforms,
    defines: software ? { STATIC_RIVER: 1 } : {},
    vertexShader: /* glsl */ `
      varying vec3 worldWater;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position,1.0);
        vec4 mvPosition = viewMatrix * world;
        worldWater = world.xyz;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth *= .76;
        #endif
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 worldWater;
      uniform vec4 riverAir;
      uniform vec3 riverSun;
      uniform vec3 dayWater, nightWater, skyTone;
      uniform float riverTime, riverNight;
      #include <fog_pars_fragment>
      void main() {
        vec3 viewRay = cameraPosition - worldWater;
        float distanceToEye = length(viewRay);
        float elevation = abs(viewRay.y) / max(distanceToEye,.01);
        float skyReflection = .045 + .15 * pow(1. - clamp(elevation,0.,1.), 4.);
        vec3 water = mix(dayWater, nightWater, riverNight);
        float clouds = smoothstep(.22,.93,riverAir.w);
        vec3 sky = mix(skyTone,vec3(.15,.17,.19),clouds);
        vec3 outgoing = mix(water*(1.-.25*clouds), mix(sky,nightWater,riverNight), skyReflection);
        #ifndef STATIC_RIVER
          vec2 p = worldWater.xz;
          float phase = dot(p,vec2(.21,.075));
          float keep = (1. - smoothstep(.18,.95,fwidth(phase))) * (1. - smoothstep(120.,570.,distanceToEye));
          // World-space gentle chop fades with distance and pixel footprint; no tiled blue streaks.
          float current = sin(phase-riverTime*.42) * sin(dot(p,vec2(-.027,.13))+riverTime*.23);
          float cross = dot(p-vec2(760.,-75.),riverAir.xy);
          float slope = cos(cross*2.37-riverTime*2.83+current) * riverAir.z;
          slope *= 1.-smoothstep(.14,.84,fwidth(cross));
          vec3 N = normalize(vec3(riverAir.x*slope*.095,1.,riverAir.y*slope*.095+current*.052));
          vec3 R = reflect(-normalize(viewRay),N);
          float glint = pow(max(0.,dot(R,riverSun)),98.)*(1.-clouds)*smoothstep(.01,.2,riverSun.y);
          outgoing *= 1.0 + (.063 * current + .16*slope) * keep * (1.0-riverNight*.65);
          outgoing += vec3(.52,.45,.31)*glint*keep*(1.-riverNight);
        #endif
        gl_FragColor = vec4(outgoing,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  material.name = "saigon-river-alluvial-distance";
  const mesh = new T.Mesh(new T.PlaneGeometry(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0), material);
  mesh.name = "saigon-river-distant-surface";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((bounds.x0+bounds.x1)/2, SAIGON_RIVER_Y, (bounds.z0+bounds.z1)/2);
  root.add(mesh);
  return {
    mesh,
    setNight(value:number, elapsed=0, weather?:WaterWeather, sun?:T.Vector3) {
      uniforms.riverNight.value = T.MathUtils.clamp(value,0,1);
      uniforms.riverTime.value = elapsed;
      setWaterAir(uniforms.riverAir.value,weather);
      if (sun) uniforms.riverSun.value.copy(sun);
    },
  };
}
