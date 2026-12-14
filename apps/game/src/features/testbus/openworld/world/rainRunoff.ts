import * as T from "three";
import { ROUTE } from "../simulation/transit";
import { BUS_SHELTER_ROOF } from "../simulation/busShelterRoof";
import type { FlatRainCover } from "./cityRainShelterField";

/** Low edge of the sloped 19.2 by 7.6 m boarding-house roof and the two vaulted bus stops.
 * Never use whole building lots for shelter: their light wells and yards are open. */
export const streetRainRoofs: FlatRainCover[] = [
  { x0: 12.9, x1: 32.1, z0: -19.45, z1: -11.85, roofY: 6.1, surface: "tin" },
  ...[ROUTE.originZ, ROUTE.destinationZ].map(z => {
    const { x0, x1, centerZ, depth } = BUS_SHELTER_ROOF;
    return { x0, x1, z0: z + centerZ - depth / 2, z1: z + centerZ + depth / 2, roofY: 2.63 };
  }),
];

/** Emit from the low eave of the tin roof and stops, and the long edges of other
 * collected canopies. Scatter in world coordinates, never relative to the camera. */
export function eaveOutlets(covers: readonly FlatRainCover[]) {
  const outlets: T.Vector3[] = [];
  for (const roof of covers) {
    const { x0, x1, z0, z1, roofY } = roof;
    const alongX = x1 - x0 > z1 - z0;
    const length = alongX ? x1 - x0 : z1 - z0;
    if (!(length > .5 && length < 120 && roofY > 1 && roofY < 10)) continue;
    const count = Math.ceil(length / 1.22);
    for (let i = 0; i < count; i++) {
      const t = (i + .5 + .29 * Math.sin(i * 2.7 + x0 * 1.3 + z0)) / count;
      for (const side of [-1, 1]) {
        if (side === -1 && streetRainRoofs.includes(roof)) continue;
        const x = alongX ? x0 + t * length : side === 1 ? x1 + .035 : x0 - .035;
        const z = alongX ? side === 1 ? z1 + .035 : z0 - .035 : z0 + t * length;
        outlets.push(new T.Vector3(x, roofY, z));
      }
    }
  }
  return outlets;
}

/** One optional, fixed-size draw near dripping roofs. Gravity accelerates the drops,
 * breaking streams into shorter separated threads as the supply runs out. */
export class RainRunoff {
  private outlets: T.Vector3[] = [];
  private readonly positions: T.BufferAttribute;
  private readonly uniforms = {
    uTime: {value: 0}, uFeed: {value: 0}, uNight: {value: 0}, uWind: {value: new T.Vector2()},
  };
  readonly object: T.LineSegments<T.BufferGeometry, T.ShaderMaterial>;

  constructor(software: boolean) {
    const geometry = new T.BufferGeometry();
    this.positions = new T.BufferAttribute(new Float32Array((software ? 48 : 128) * 6 * 2 * 3), 3);
    this.positions.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute("position", this.positions);
    const material = new T.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime, uFeed;
        uniform vec2 uWind;
        varying float vAlpha;
        void main() {
          float strand = float((gl_VertexID / 2) % 6);
          float tail = float(gl_VertexID % 2);
          float seed = fract(dot(position.xz, vec2(.317, .619)));
          float rate = inversesqrt(2. * position.y / 9.81);
          float cycle = fract(uTime * rate + seed + strand / 6.);
          float supply = smoothstep(.0, .12, uFeed - .79 * seed);
          float t = max(cycle - (.018 + .072 * supply) * tail, 0.);
          vec3 p = position;
          p.y *= 1. - t * t;
          p.xz += t * t * (.12 * uWind + .044 * vec2(sin(strand), cos(strand)));
          vAlpha = supply * (.53 - .29 * tail) * (1. - smoothstep(8., 16., distance(position,cameraPosition)));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(mix(vec3(.63,.71,.76),vec3(.23,.24,.28),uNight),vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.object = new T.LineSegments(geometry, material);
    this.object.name = "Saigon roof runoff";
    this.object.frustumCulled = false;
    this.object.renderOrder = 10;
    this.object.visible = false;
  }

  setOutlets(outlets: T.Vector3[]) {
    this.outlets = outlets;
    this.object.geometry.setDrawRange(0, 0);
  }

  /** Only refill on shelter tile changes, never per frame. */
  move(camera: T.Vector3) {
    let n = 0;
    for (const p of this.outlets) {
      if (p.distanceToSquared(camera) > 28 * 28) continue;
      for (let i = 0; i < 12; i++) this.positions.setXYZ(n++, p.x, p.y, p.z);
      if (n >= this.positions.count) break;
    }
    this.positions.needsUpdate = true;
    this.object.geometry.setDrawRange(0, n);
  }

  update(time: number, rain: number, film: number, wind: T.Vector2, night: number) {
    const feed = Math.min(1, rain * .78 + film * .32);
    this.object.visible = feed > .025 && this.object.geometry.drawRange.count > 0;
    this.uniforms.uTime.value = time;
    this.uniforms.uFeed.value = feed;
    this.uniforms.uNight.value = night;
    this.uniforms.uWind.value.copy(wind);
  }

  dispose() {
    this.object.geometry.dispose();
    this.object.material.dispose();
  }
}
