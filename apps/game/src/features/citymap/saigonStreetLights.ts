import { MathUtils, Vector2 } from "three";
import type { VehicleAgent } from "../testbus/openworld/traffic/types";

/** A point on the actual lamp or illuminated display. Negative output encodes cool LEDs. */
export interface StreetSource {
  x: number;
  z: number;
  height: number;
  output: number;
  /** Restrict low interior fixtures to the opening they can illuminate. */
  bounds?: Readonly<{ x0: number; x1: number; z0: number; z1: number; fade: number }>;
}
const SLOTS = 4;

// Stable, bounded nearest-source selection. Fade near the fifth candidate to
// prevent a bright wet streak disappearing the instant two lights trade rank.
class Nearest<T> {
  private readonly distances = new Float32Array(SLOTS + 1);
  readonly items: T[] = [];

  reset() {
    this.distances.fill(42 * 42);
    this.items.length = 0;
  }

  add(item: T, distanceSq: number) {
    if (distanceSq >= this.distances[SLOTS]) return;
    let i = SLOTS;
    while (i && distanceSq < this.distances[i - 1]) {
      this.distances[i] = this.distances[i - 1];
      if (i <= this.items.length) this.items[i] = this.items[i - 1];
      i--;
    }
    this.distances[i] = distanceSq;
    this.items[i] = item;
  }

  weight(i: number) {
    const d = Math.sqrt(this.distances[i]);
    const cutoff = Math.sqrt(this.distances[SLOTS]);
    return (1 - MathUtils.smoothstep(d, 26, 42)) * MathUtils.smoothstep(cutoff - d, 0, 3);
  }
}

type Vehicle = Pick<VehicleAgent, "x" | "z" | "yaw" | "rig" | "category" | "halfWidth" | "halfLength" | "brakeLevel">;

export class StreetNightLights {
  readonly sources: StreetSource[] = [];
  private readonly lamps = new Nearest<StreetSource>();
  private readonly traffic = new Nearest<Vehicle>();
  readonly uniforms = {
    uStreetLight: { value: new Vector2() },
    uWetLamps: { value: new Float32Array(SLOTS * 4) },
    uRoadCars: { value: new Float32Array(SLOTS * 4) },
    uCarLamps: { value: new Float32Array(SLOTS * 4) },
  };

  update(x: number, z: number, night: number, film: number, vehicles: readonly Vehicle[]) {
    const u = this.uniforms;
    const active = MathUtils.smoothstep(night, .12, .68);
    u.uStreetLight.value.set(active, film);
    if (!active) return; // The shader also gates every read of the two emitter lists.
    this.lamps.reset();
    this.traffic.reset();
    u.uWetLamps.value.fill(0);
    u.uCarLamps.value.fill(0);
    if (film > .01) for (const light of this.sources) {
      const b = light.bounds;
      if (b && (x < b.x0 - b.fade || x > b.x1 + b.fade || z < b.z0 - b.fade || z > b.z1 + b.fade)) continue;
      this.lamps.add(light, (light.x - x) ** 2 + (light.z - z) ** 2);
    }
    for (const car of vehicles) {
      if (!car.rig?.root.visible) continue;
      this.traffic.add(car, (car.x - x) ** 2 + (car.z - z) ** 2);
    }
    for (let i = 0; i < SLOTS; i++) {
      const lamp = this.lamps.items[i], car = this.traffic.items[i];
      const j = i * 4;
      if (lamp) {
        const p = u.uWetLamps.value;
        p[j] = lamp.x; p[j+1] = lamp.height; p[j+2] = lamp.z;
        p[j+3] = lamp.output * this.lamps.weight(i);
      }
      if (car) {
        const p = u.uRoadCars.value, data = u.uCarLamps.value;
        p[j] = car.x; p[j+1] = car.z; p[j+2] = Math.sin(car.yaw); p[j+3] = Math.cos(car.yaw);
        data[j] = car.halfLength;
        data[j+1] = car.category === "moto" ? 0 : car.halfWidth * .73;
        data[j+2] = this.traffic.weight(i) * (car.category === "moto" ? .54 : 1);
        data[j+3] = car.brakeLevel;
      }
    }
  }
}

export const streetLightUniforms = /* glsl */`
  uniform vec2 uStreetLight;
  uniform vec4 uWetLamps[${SLOTS}];
  uniform vec4 uRoadCars[${SLOTS}];
  uniform vec4 uCarLamps[${SLOTS}];

  // The specular image lies along the view-to-emitter line. Broader across a
  // damp rough film, narrower and stronger in the low points of the asphalt.
  float streetHighlight(vec3 L, vec3 V, vec3 N, float gloss) {
    float inv = inversesqrt(max(.01, dot(L,L)));
    vec3 H = normalize(V + L * inv);
    float n = clamp(dot(N, H), 0., 1.);
    float rough = mix(42., 215., gloss);
    return pow(n, rough) * min(1., inv * 14.) * (.16 + .84 * gloss);
  }
`;

export const streetLightFinish = /* glsl */`
  if (uStreetLight.x > .001 && weight > .001) {
    vec3 wetEye = normalize(cameraPosition - vStreetPoint);
    vec3 streetN = inverseTransformDirection(normal, viewMatrix);
    float film = uStreetLight.y, depth = 0.;
    #ifdef SAIGON_ROAD_FINISH
      film = roadFilm;
      depth = roadPuddle;
    #elif defined(SAIGON_GROUND_SHELTER)
      if (film > .001) film *= groundExposure(vStreetPoint);
    #endif
    float sheen = film * (.22 + .78 * depth);
    float grazing = 1. - clamp(dot(streetN,wetEye),0.,1.);
    vec3 streetLight = skySample.b * vec3(.88,.49,.23) + skySample.a * vec3(.58,.73,.86);
    vec3 glints = vec3(0.);
    for (int i=0; i<${SLOTS}; ++i) {
      vec4 lamp = uWetLamps[i];
      if (abs(lamp.w) > .001 && sheen > .001) {
        vec3 L = lamp.xyz - vStreetPoint;
        vec3 tint = lamp.w > 0. ? vec3(1.,.54,.24) : vec3(.65,.83,1.);
        glints += tint * abs(lamp.w) * streetHighlight(L,wetEye,streetN,depth);
      }
      vec4 params = uCarLamps[i];
      if (params.z < .001) continue;
      vec4 car = uRoadCars[i];
      vec2 offset = vStreetPoint.xz - car.xy;
      float ahead = dot(offset,car.zw);
      vec2 across = vec2(-car.w,car.z);
      float lateral = dot(offset,across);
      float side = abs(lateral) - params.y;
      float reach = abs(ahead) - params.x;
      if (reach < -.15 || reach > 16.) continue;
      bool front = ahead > 0.;
      float spread = front ? .72 + .24*reach : .62 + .18*reach;
      float cone = (1.-smoothstep(.0,spread,abs(side))) * smoothstep(-.15,.68,reach)
                 * (1.-smoothstep(1.,front ? 15. : 3.4,reach));
      vec3 tint = front ? vec3(.94,.90,.72) : vec3(.84,.042,.015) * (.3+params.w);
      streetLight += tint * (params.z * cone * (front ? .87 : .42));
      if (sheen > .001) {
        vec2 delta = across * (sign(lateral)*params.y) + car.zw*(sign(ahead)*params.x) - offset;
        vec3 L = vec3(delta.x, .74, delta.y);
        glints += tint * params.z * streetHighlight(L,wetEye,streetN,depth);
      }
    }
    float localLight = uStreetLight.x * weight * max(0.,streetN.y) * (1.-.72*skySample.g);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * streetLight * localLight;
    reflectedLight.indirectSpecular += localLight * glints * sheen * (.08+.74*grazing*grazing);
  }
`;
