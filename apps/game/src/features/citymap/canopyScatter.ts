import {
  CustomBlending, OneFactor, OneMinusDstColorFactor, ZeroFactor, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute,
  InstancedBufferGeometry, MathUtils, Mesh, ShaderMaterial, Vector2, Vector4,
} from "three";
import { AIR_FRAGMENT, AIR_SAMPLES, AIR_VERTEX, type StreetAir } from "./streetAir";
import type { CanopyProjection } from "./canopyProjection";
import type { StreetCrown } from "./streetIrradiance";
import type { CityRect } from "./cityGen";
import type { FlatRainCover } from "../testbus/openworld/world/cityRainShelterField";
import type { WaterWeather } from "../testbus/openworld/world/waterWeather";

interface Block extends CityRect { heightM: number }

/** Height of the last opaque intersection walking up a sun ray from its
 * ground intercept. Air above an awning can still be lit. Obstacles above
 * the crown suppress transmission along the entire column. */
export function sunExitHeight(
  x: number, z: number, dx: number, dz: number,
  walls: readonly Block[], sheets: readonly FlatRainCover[],
) {
  let top = 0;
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
    if (entry < exit) top = Math.max(top,exit);
  }
  for (const sheet of sheets) {
    const u = x - sheet.roofY * dx;
    if (u < sheet.x0 || u > sheet.x1) continue;
    const v = z - sheet.roofY * dz;
    if (v >= sheet.z0 && v <= sheet.z1) top = Math.max(top,sheet.roofY);
  }
  return top;
}

export function reachesSun(...ray: Parameters<typeof sunExitHeight>) {
  return sunExitHeight(...ray) === 0;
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
  // Current flux, preceding flux and change in radius for the same gap.
  private readonly flux = new InstancedBufferAttribute(new Float32Array(LIMIT * 3), 3).setUsage(DynamicDrawUsage);
  private readonly lower = new InstancedBufferAttribute(new Float32Array(LIMIT), 1).setUsage(DynamicDrawUsage);
  private readonly sky = new Vector4();
  private readonly cast = new Vector2();
  private readonly geometry = new InstancedBufferGeometry();
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  readonly air?: StreetAir;
  constructor(air?: StreetAir) {
    this.air=air;
    this.geometry.setAttribute("position", new Float32BufferAttribute([-1,0,0, 1,0,0, -1,1,0, 1,1,0],3));
    this.geometry.setIndex([0,1,2, 1,3,2]);
    this.geometry.setAttribute("opening", this.root);
    this.geometry.setAttribute("transmitted", this.flux);
    this.geometry.setAttribute("exitHeight", this.lower);
    this.geometry.instanceCount = 0;
    const material = new ShaderMaterial({
      uniforms: {
        uBeam: { value: this.sky },
        uCast: { value: this.cast },
        uCoverFade: { value: 1 },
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
        attribute float exitHeight;
        attribute vec3 transmitted;
        uniform float uCoverFade;
        uniform vec4 uBeam;
        uniform vec4 uAirBounds;
        uniform vec2 uCast;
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
          float span = opening.z - exitHeight;
          // Keep the top locked to the leaf gap as the solar angle changes.
          vec2 intercept = opening.xy + (uBeam.xy-uCast) * (opening.z-.1);
          vec3 foot = vec3(intercept.x, 0., intercept.y) + axis * exitHeight;
          vec3 middle = foot + axis * span * .5;
          vec3 eyeRay = middle - cameraPosition;
          float distanceM = max(.001, length(eyeRay));
          vec3 view = eyeRay / distanceM;
          vec3 across = cross(sun, view);
          float sine = max(length(across), .001);
          across /= sine;
          // Angular half-width of the sun is .00465 rad. The emitter
          // widens with distance below the leaves, along the sloped path.
          float width = opening.w + transmitted.z * (1. - uCoverFade)
                        + .00465 * span * length(axis) * (1. - t);
          vec3 point = foot + axis * span * t + position.x * width * across;
          gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
          float phase = smoothstep(.08, .89, dot(sun,view)) / (.64 + .57 * sine);
          float weight = smoothstep(1.1, 3.3, distanceM) * (1. - smoothstep(15.,25.,distanceM));
          float flux = mix(transmitted.y, transmitted.x, uCoverFade);
          profile = vec3(position.x,t,uBeam.z * flux * phase * weight * smoothstep(.1,1.8,span));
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
            // Narrow direct core with a much dimmer envelope of scattered
            // light. Filter small openings across a pixel at long range.
            float dx = fwidth(profile.x);
            float variance = 1. + 8. * dx * dx;
            float x2 = profile.x * profile.x;
            float core = exp2(-74. * x2 / variance) * inversesqrt(variance);
            float section = .21 * max(0., exp2(-6.1*x2)-.014) + 1.04 * core;
            float fade = smoothstep(.008,.41,profile.y) * (1.-smoothstep(.83,1.,profile.y));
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

  follow(dx: number, dz: number) {
    this.sky.x = dx;
    this.sky.y = dz;
  }

  /** Only re-evaluate openings when the solar chart or resident tile changes. */
  rebuild(
    atlas: CanopyProjection, trees: readonly StreetCrown[], walls: readonly Block[],
    sheets: readonly FlatRainCover[], sunY: number,
  ) {
    this.geometry.instanceCount = 0;
    // The same grid shades planted foliage under roofs even with the
    // sun too high to produce visible shafts.
    if (this.air?.active) this.air.finish(atlas);
    if (!atlas.hasLeaves || sunY <= .095 || sunY >= .965) return;
    const { x: dx, y: dz } = atlas.ray;
    this.cast.set(dx, dz);
    this.follow(dx, dz);
    this.mesh.material.uniforms.uCoverFade = atlas.fade;
    const changing = atlas.fade.value < 1;
    let count = 0;
    if (this.air?.active) {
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
          const prior = changing ? atlas.opening(x,z,tip.height) : light;
          if (light <= .012 && prior <= .012) continue;
          const bottom = .045 + sunExitHeight(x,z,dx,dz,walls,sheets);
          if (bottom >= tip.height) continue;
          const width = .57 + .28 * light + .16 * Math.sin(phase * 1.63);
          this.root.setXYZW(count, x, z, tip.height + .1, width);
          this.lower.setX(count, bottom);
          this.flux.setXYZ(count, light * (1.03 + .17 * light), prior * (1.03 + .17 * prior), .28 * (prior - light));
          if (++count === LIMIT) break;
        }
        if (count === LIMIT) break;
      }
      if (count === LIMIT) break;
    }
    this.geometry.instanceCount = count;
    this.root.needsUpdate = true;
    this.flux.needsUpdate = true;
    this.lower.needsUpdate = true;
  }

  update(y: number, weather?: WaterWeather) {
    this.sky.z = shaftStrength(y, weather?.cloudCover ?? 1, weather?.humidity ?? .7, weather?.rainIntensity ?? 0);
    this.sky.w = MathUtils.smoothstep(y,.25,.83);
    this.mesh.visible = this.geometry.instanceCount > 0 && this.sky.z > .0005;
  }
}
