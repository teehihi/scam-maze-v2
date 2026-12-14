import * as T from "three";

/**
 * Rain streaks taken from the khupho neighborhood (`features/khupho/world/engine.ts`): one LineSegments draw call,
 * thin water threads that fall through a box around the camera. This version differs from the original in four
 * ways so it looks smoother in the open world:
 *  - the streak follows the fall direction (wind slants it), and its tail fades out like motion blur;
 *  - the amount of rain is a per-streak threshold, so changing the intensity adds and removes streaks gradually;
 *  - streaks fade in and out at the box edge and near the camera, so none pops in;
 *  - nothing falls inside the Room 6.07 box.
 */
export class KhuphoRain {
  readonly object: T.LineSegments;
  private readonly material: T.ShaderMaterial;
  private readonly count: number;
  private drawn = 0;
  private lastTime = -1;
  private readonly previousEye = new T.Vector3();
  private readonly cameraVelocity = new T.Vector3();

  constructor(count: number, roomMin: T.Vector3, roomMax: T.Vector3, roof?: {min:T.Vector3;max:T.Vector3}) {
    this.count = count;
    const pos = new Float32Array(count * 6);
    const seed = new Float32Array(count * 2);
    const end = new Float32Array(count * 2);
    // Fixed-seed sequence: the same box every run, and the density threshold rises with the index.
    let state = 7719;
    const rand = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const x = rand() * 40;
      const y = rand() * 26;
      const z = rand() * 40;
      pos.set([x, y, z, x, y, z], i * 6);
      const sd = i / count; // 0..1, used as the density threshold (and for speed variety)
      seed[i * 2] = sd;
      seed[i * 2 + 1] = sd;
      end[i * 2] = 0;
      end[i * 2 + 1] = 1;
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
    geometry.setAttribute("sd", new T.BufferAttribute(seed, 1));
    geometry.setAttribute("tail", new T.BufferAttribute(end, 1));
    this.material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uCam: { value: new T.Vector3() },
        uVelocity: { value: this.cameraVelocity },
        uRainLighting: { value: null as T.DataTexture | null },
        uRainDomain: { value: new T.Vector4() },
        uRainNight: { value: 0 },
        uRainSun: { value: new T.Vector3(0, 1, 0) },
        uWind: { value: new T.Vector2() },
        uDrift: { value: new T.Vector2() },
        uDensity: { value: 0 },
        uOpacity: { value: 0.8 },
        uTint: { value: new T.Color(0.78, 0.84, 0.9) },
        uRoomMin: { value: roomMin.clone() },
        uRoomMax: { value: roomMax.clone() },
        uShopMin: { value: roof?.min ?? new T.Vector3(1e9,0,1e9) },
        uShopMax: { value: roof?.max ?? new T.Vector3(-1e9,0,-1e9) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform vec3 uCam; uniform vec2 uWind, uDrift; uniform float uDensity;
        uniform vec3 uRoomMin, uRoomMax, uShopMin, uShopMax, uVelocity, uRainSun;
        uniform sampler2D uRainLighting;
        uniform vec4 uRainDomain;
        uniform float uRainNight;
        varying vec3 vDropLight;
        attribute float sd; attribute float tail;
        varying float vA;
        void main() {
          // Larger drops have greater terminal velocity. Trail length is speed times
          // the effective shutter, with less image motion for head-on trajectories.
          vec3 p = position;
          float size = fract(dot(p, vec3(.71,.32,.55)));
          float speed = 5.6 + size * 4.1;
          // Spend part of the same line budget close to the eye. Both
          // volumes wrap at fixed world coordinates, even while walking.
          float closeLayer = step(.54, fract(sd * 149.));
          float radius = mix(20., 6.5, closeLayer);
          float height = mix(23., 10.5, closeLayer);
          float below = mix(6., 2.7, closeLayer);
          float ty = mod(p.y * (height/26.) - uTime * speed - uCam.y + below, height);
          vec3 head;
          vec2 path = p.xz * (radius/20.) + uDrift + .07 * sin(p.yx + uTime * 2.);
          head.xz = uCam.xz + mod(path - uCam.xz + radius, 2.*radius) - radius;
          head.y = ty + uCam.y - below;
          vec3 velocity = vec3(uWind.x, -speed, uWind.y) - uVelocity;
          vec3 q = head - velocity * (.016 + .011 * size) * tail;
          vec2 e = abs(head.xz - uCam.xz) / radius;
          float edge = 1.0 - smoothstep(0.78, 1.0, max(e.x, e.y));
          float near = smoothstep(.8, 2.35, length(head - uCam));
          float h = smoothstep(0., 1.5, ty) * (1. - smoothstep(height-2., height, ty));
          float on = smoothstep(sd - .02, sd + .001, uDensity);
          float curtain = .79 + .21 * sin(dot(head.xz - uDrift * .5, vec2(.36,-.28)));
          float distanceFade = 1. - .74 * smoothstep(3., 18., length(head - uCam));
          on *= curtain * distanceFade * (.55 + .45 * size) * (1. - .18 * closeLayer);
          float forward = max(0., dot(normalize(head - uCam), uRainSun));
          vDropLight = vec3(1. + .42 * pow(forward, 6.) * (1.-uRainNight));
          vec2 field = (head.xz - uRainDomain.xy) * uRainDomain.z;
          if (uRainNight > .01 && uRainDomain.z > 0. && all(lessThan(abs(field-.5), vec2(.5)))) {
            vec2 lamp = texture2D(uRainLighting, field).ba;
            vDropLight += (lamp.x * vec3(2.2,1.4,.6) + lamp.y * vec3(.9,1.25,1.65))
                        * uRainNight * (1.-smoothstep(5.,8., head.y));
          }
          bool inRoom = all(greaterThan(q, uRoomMin)) && all(lessThan(q, uRoomMax));
          bool underCafe = all(greaterThan(q, uShopMin)) && all(lessThan(q, uShopMax));
          vA = (1.0 - tail * 0.92) * edge * near * h * on * ((inRoom || underCafe) ? 0.0 : 1.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTint; uniform float uOpacity; varying float vA; varying vec3 vDropLight;
        void main() {
          if (vA < 0.004) discard;
          gl_FragColor = vec4(uTint * vDropLight, vA * uOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.object = new T.LineSegments(geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 10;
    this.object.name = "KhuphoRain";
  }

  setLighting(field?: { texture: T.DataTexture; bounds: T.Vector4 }) {
    this.material.uniforms.uRainLighting.value = field?.texture ?? null;
    this.material.uniforms.uRainDomain.value = field?.bounds ?? new T.Vector4();
  }

  update(elapsed: number, camPos: T.Vector3, intensity: number, wind: T.Vector2, nightFactor: number,
    flash: number, drift?: T.Vector2, sun?: T.Vector3) {
    const u = this.material.uniforms;
    const dt = elapsed - this.lastTime;
    this.cameraVelocity.subVectors(camPos, this.previousEye);
    // Do not stretch a streak across a teleport or a saved camera cut.
    if (this.lastTime >= 0 && dt > 0 && dt < .25 && this.cameraVelocity.lengthSq() < (dt * 18) ** 2) {
      this.cameraVelocity.multiplyScalar(1 / dt);
    } else this.cameraVelocity.setScalar(0);
    this.previousEye.copy(camPos);
    this.lastTime = elapsed;
    u.uRainNight.value = nightFactor;
    if (sun) u.uRainSun.value.copy(sun);
    u.uTime.value = elapsed;
    if (drift) u.uDrift.value.copy(drift);
    (u.uCam.value as T.Vector3).copy(camPos);
    (u.uWind.value as T.Vector2).copy(wind);
    // Reserve the extra close-range samples for the storm core. Keep the
    // number of lines proportional to the shader's actual visibility cut.
    u.uDensity.value = Math.min(1, intensity * (.64 + .41 * intensity));
    // Lines catch less light at night; lightning flashes light them up.
    const day = 1 - nightFactor * 0.79;
    (u.uTint.value as T.Color).setRGB(0.78 * day + flash * 0.2, 0.84 * day + flash * 0.2, 0.9 * day + flash * 0.25);
    u.uOpacity.value = 0.62 + 0.3 * intensity;
    // Draw only the streaks that can pass the threshold.
    const drawn = Math.max(2, Math.ceil(Math.min(1, u.uDensity.value + .02) * this.count) * 2);
    if (drawn !== this.drawn) {
      this.drawn = drawn;
      this.object.geometry.setDrawRange(0, drawn);
    }
  }

  dispose() {
    this.object.geometry.dispose();
    this.material.dispose();
  }
}
