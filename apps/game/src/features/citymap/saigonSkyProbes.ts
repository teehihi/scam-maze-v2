import {
  CubeUVReflectionMapping, MathUtils, Mesh, NoBlending, OrthographicCamera, PlaneGeometry,
  ShaderMaterial, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from "three";

const STEPS = 96;
export const BAKED_AZIMUTH = Math.atan2(.55, -.65);

/**
 * One axis through the three prefiltered sky atlases, in order from night to day.
 * Quantizing a smooth curve bounds the number of updates on accelerated clocks.
 * The two halves meet at the *same* atlas, with zero derivative at the join.
 */
export function skyProbeStep(elevation: number) {
  const twilight = MathUtils.smoothstep(elevation, -.18, .03);
  const daytime = MathUtils.smoothstep(elevation, .03, .39);
  return Math.round((twilight + daytime) * STEPS);
}

/**
 * Three's PMREMs contain the same linear radiance layout at each roughness.
 * Blend the two adjacent atlases directly. This avoids both a new probe bake
 * and a second environment lookup in every physical material in the city.
 * No extra target at noon or at night. Reuse the scratch target once allocated.
 */
export class SaigonSkyProbes {
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthWrite: false, depthTest: false, toneMapped: false, blending: NoBlending,
    uniforms: {
      earlier: { value: null as Texture | null }, later: { value: null as Texture | null },
      fraction: { value: 0 }, cloud: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 coord;
      void main() { coord = uv; gl_Position = vec4(position.xy, 0., 1.); }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 coord;
      uniform sampler2D earlier, later;
      uniform float fraction, cloud;
      void main() {
        vec3 sky = mix(texture2D(earlier, coord).rgb, texture2D(later, coord).rgb, fraction);
        // Suppress the golden lobe under a storm deck. The world light balance
        // already accounts for the drop in overall incident energy.
        float luminance = dot(sky, vec3(.2126,.7152,.0722));
        gl_FragColor = vec4(mix(sky, luminance * vec3(.91,1.,1.09), cloud), 1.);
      }
    `,
  }));
  private target?: WebGLRenderTarget;
  private lastStep = -1;
  private lastCloud = -1;
  private updates = 0;
  private readonly renderer: WebGLRenderer;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.quad.frustumCulled = false;
    this.quad.name = "Saigon twilight irradiance";
  }

  mix(elevation: number, cover: number, night: Texture, sunset: Texture, day: Texture) {
    const step = skyProbeStep(elevation);
    if (step === 0) return night;
    if (step === STEPS * 2) return day;
    // Fade to neutral only with the sunset contribution, including at the endpoints.
    const warmth = 1 - Math.abs(step / STEPS - 1);
    const cloud = Math.round(48 * warmth * MathUtils.smoothstep(cover, .36, .93));
    if (step === STEPS && !cloud) return sunset;
    if (!this.target) {
      const { type, format, colorSpace, minFilter, magFilter } = sunset;
      this.target = new WebGLRenderTarget(sunset.image.width, sunset.image.height, {
        type, format, colorSpace, minFilter, magFilter, generateMipmaps: false, depthBuffer: false,
      });
      this.target.texture.name = "Saigon twilight CubeUV";
      this.target.texture.mapping = CubeUVReflectionMapping;
    }
    if (this.lastStep === step && this.lastCloud === cloud) return this.target.texture;
    const u = this.quad.material.uniforms;
    u.earlier.value = step < STEPS ? night : sunset;
    u.later.value = step < STEPS ? sunset : day;
    u.fraction.value = step < STEPS ? step / STEPS : step / STEPS - 1;
    u.cloud.value = cloud / 48;
    const r = this.renderer;
    const target = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
    const xr = r.xr.enabled, auto = r.shadowMap.autoUpdate, dirty = r.shadowMap.needsUpdate;
    try {
      r.xr.enabled = false;
      r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
      r.setRenderTarget(this.target);
      r.render(this.quad, this.camera);
      this.lastStep = step;
      this.lastCloud = cloud;
      this.updates++;
    } finally {
      r.xr.enabled = xr;
      r.shadowMap.autoUpdate = auto;
      r.shadowMap.needsUpdate = dirty;
      r.setRenderTarget(target, face, mip);
    }
    return this.target.texture;
  }

  owns(texture: Texture) { return this.target?.texture === texture; }
  get draws() { return this.updates; }

  dispose() {
    this.quad.geometry.dispose();
    this.quad.material.dispose();
    this.target?.dispose();
    this.target = undefined;
    this.lastStep = -1;
  }
}
