import {
  CustomBlending, OneFactor, OneMinusDstColorFactor, ZeroFactor, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute,
  InstancedBufferGeometry, MathUtils, Mesh, ShaderMaterial, Vector4,
} from "three";
import { AIR_FRAGMENT, AIR_SAMPLES, AIR_VERTEX, type StreetAir } from "./streetAir";
import type { CanopyProjection } from "./canopyProjection";
import type { StreetCrown } from "./streetIrradiance";
import type { CityRect } from "./cityGen";
import type { FlatRainCover } from "../testbus/openworld/world/cityRainShelterField";
import type { WaterWeather } from "../testbus/openworld/world/waterWeather";

interface Block extends CityRect { heightM: number }

/** Intersect the ray from the ground toward the sun with walls and overhead
 * sheets. This check is independent of the directional shadow map and also
 * works when a building is behind a tree as viewed from the street. */
export function reachesSun(
  x: number, z: number, dx: number, dz: number,
  walls: readonly Block[], sheets: readonly FlatRainCover[],
) {
  const invX = Math.abs(dx) < 1e-7 ? 0 : 1 / dx;
  const invZ = Math.abs(dz) < 1e-7 ? 0 : 1 / dz;
  for (const wall of walls) {
    let entry = 0, exit = wall.heightM;
    if (invX) {
      const a = (x - wall.x0) * invX, b = (x - wall.x1) * invX;
      entry = Math.max(entry, Math.min(a,b));
      exit = Math.min(exit, Math.max(a,b));
      if (entry >= exit) continue;
    } else if (x < wall.x0 || x > wall.x1) continue;
    if (invZ) {
      const a = (z - wall.z0) * invZ, b = (z - wall.z1) * invZ;
      entry = Math.max(entry, Math.min(a,b));
      exit = Math.min(exit, Math.max(a,b));
    } else if (z < wall.z0 || z > wall.z1) continue;
    if (entry < exit) return false;
  }
  for (const sheet of sheets) {
    const u = x - sheet.roofY * dx;
    if (u < sheet.x0 || u > sheet.x1) continue;
    const v = z - sheet.roofY * dz;
    if (v >= sheet.z0 && v <= sheet.z1) return false;
  }
  return true;
}

export function shaftStrength(y: number, cloud: number, humidity: number, rain: number) {
  const {smoothstep} = MathUtils;
  const air = .137 + .159 * smoothstep(humidity, .42, .94);
  return air * smoothstep(y,.095,.37) * (1 - smoothstep(y,.7,.965))
    * (1 - smoothstep(cloud,.22,.72)) * (1 - smoothstep(rain,0,.32));
}

const LIMIT = 512;

/**
 * Single-scattering approximation through small openings in the native trees.
 * A projected profile represents a narrow column of lit air. Its width is in
 * metres, perpendicular to the solar ray and the viewer. Opaque geometry
 * clips the columns with the normal depth test. There is no screen ray pass.
 */
export class CanopyScatter {
  private readonly root = new InstancedBufferAttribute(new Float32Array(LIMIT * 4), 4).setUsage(DynamicDrawUsage);
  private readonly flux = new InstancedBufferAttribute(new Float32Array(LIMIT), 1).setUsage(DynamicDrawUsage);
  private readonly sky = new Vector4();
  private readonly geometry = new InstancedBufferGeometry();
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  readonly air?: StreetAir;
  constructor(air?: StreetAir) {
    this.air=air;
    this.geometry.setAttribute("position", new Float32BufferAttribute([-1,0,0, 1,0,0, -1,1,0, 1,1,0],3));
    this.geometry.setIndex([0,1,2, 1,3,2]);
    this.geometry.setAttribute("opening", this.root);
    this.geometry.setAttribute("transmitted", this.flux);
    this.geometry.instanceCount = 0;
    const material = new ShaderMaterial({
      uniforms: {
        uBeam: { value: this.sky },
        uAirGrid: { value: air?.texture ?? null },
        uAirBounds: { value: air?.bounds ?? new Vector4() },
      },
      name: "street-airlight",
      transparent: true, depthWrite: false, depthTest: true,
      // Attenuate radiance already in the air along overlapping paths.
      // With scattering fraction a the new colour is dst + a * (1 - dst).
      // Bright sky stays bounded even when several gaps line up in projection.
      toneMapped: false, side: DoubleSide, blending: CustomBlending,
      blendSrc: OneMinusDstColorFactor, blendDst: OneFactor,
      blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      vertexShader: /* glsl */ `
        attribute vec4 opening;
        attribute float transmitted;
        uniform vec4 uBeam;
        uniform vec4 uAirBounds;
        varying vec3 profile, airPoint;
        void main() {
          vec3 axis = vec3(-uBeam.x, 1., -uBeam.y);
          vec3 sun = normalize(axis);
          if (opening.z < 0.) {
            ${AIR_VERTEX}
            return;
          }
          airPoint = vec3(0.);
          float t = position.y;
          vec3 foot = vec3(opening.x, .045, opening.y);
          vec3 middle = foot + axis * opening.z * .5;
          vec3 eyeRay = middle - cameraPosition;
          float distanceM = max(.001, length(eyeRay));
          vec3 view = eyeRay / distanceM;
          vec3 across = cross(sun, view);
          float sine = max(length(across), .001);
          across /= sine;
          // Small penumbra from the finite solar disc at the bottom.
          float width = opening.w + .007 * opening.z * (1. - t);
          vec3 point = foot + axis * opening.z * t + position.x * width * across;
          gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
          float phase = smoothstep(.12, .93, dot(sun,view)) / (.68 + .60 * sine);
          float weight = smoothstep(1.1, 3.3, distanceM) * (1. - smoothstep(15.,25.,distanceM));
          profile = vec3(position.x,t,uBeam.z * transmitted * phase * weight);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec4 uBeam;
        uniform sampler2D uAirGrid;
        varying vec3 profile, airPoint;
        void main() {
          float amount;
          if (profile.z < 0.) {
            ${AIR_FRAGMENT}
          } else {
            float section = max(0., exp2(-6.1 * profile.x * profile.x) - .014);
            float fade = smoothstep(.035,.51,profile.y) * (1.-smoothstep(.81,1.,profile.y));
            amount = profile.z * section * fade;
          }
          vec3 tint = mix(vec3(1.,.485,.125), vec3(1.,.724,.336), uBeam.w);
          gl_FragColor = vec4(tint, 0.);
          #include <colorspace_fragment>
          gl_FragColor.rgb *= amount;
        }
      `,
    });
    material.forceSinglePass = true;
    this.mesh = new Mesh(this.geometry, material);
    this.mesh.name = "street-canopy-airlight";
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.raycast = () => {};
  }

  /** Only re-evaluate openings when the solar chart or resident tile changes. */
  rebuild(
    atlas: CanopyProjection, trees: readonly StreetCrown[], walls: readonly Block[],
    sheets: readonly FlatRainCover[], sunY: number,
  ) {
    this.geometry.instanceCount = 0;
    if (sunY <= .095 || sunY >= .965 || !atlas.hasLeaves) return;
    const { x: dx, y: dz } = atlas.ray;
    this.sky.x = dx;
    this.sky.y = dz;
    let count = 0;
    if (this.air?.active) {
      this.air.finish(atlas);
      for (const [depth,weight] of AIR_SAMPLES) {
        this.root.setXYZW(count,0,0,-depth,0);
        this.flux.setX(count++,weight);
      }
    }
    for (const tree of trees) {
      if (!tree.shape?.cards.length || !tree.sprays) continue;
      for (const tip of tree.sprays) {
        const bx = tip.x + tip.height * dx, bz = tip.z + tip.height * dz;
        for (let k = 0; k < 8; k++) {
          const phase = tip.x * 3.71 + tip.z * 1.49 + k * 2.39996;
          const x = bx + Math.cos(phase) * tip.rx * (.19 + k * .098);
          const z = bz + Math.sin(phase) * tip.rz * (.19 + k * .098);
          const light = atlas.opening(x,z);
          if (light <= .028 || !reachesSun(x,z,dx,dz,walls,sheets)) continue;
          const broad = k % 2 === 0;
          this.root.setXYZW(count, x, z, tip.height + .1, broad ? 1.18 : .22 + .265 * light);
          this.flux.setX(count, light * (broad ? .41 : .82));
          if (++count === LIMIT) break;
        }
        if (count === LIMIT) break;
      }
      if (count === LIMIT) break;
    }
    this.geometry.instanceCount = count;
    this.root.needsUpdate = true;
    this.flux.needsUpdate = true;
  }

  update(y: number, weather?: WaterWeather) {
    this.sky.z = shaftStrength(y, weather?.cloudCover ?? 1, weather?.humidity ?? .7, weather?.rainIntensity ?? 0);
    this.sky.w = MathUtils.smoothstep(y,.25,.83);
    this.mesh.visible = this.geometry.instanceCount > 0 && this.sky.z > .0005;
  }
}
