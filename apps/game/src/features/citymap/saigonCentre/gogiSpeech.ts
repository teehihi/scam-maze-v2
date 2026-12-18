import * as T from 'three';
import {
  createSpeechPose, sampleSpeechPose, type SpeechPose, type VisemeTrack,
} from '../../testbus/openworld/simulation/visemeSampler';

export const GOGI_SERVICE_SECONDS = 3.46;
export const GOGI_CUSTOMER_RANGE = 4.8;

// Timed to the existing greeting and table indication. These are authored
// silent cues rather than an audio asset, voice emitter or idle animation.
const serviceSpeech: VisemeTrack = {
  sha256: 'gogi-silent-service-v1',
  durationMs: 3460,
  keys: [
    [0,'-',0],[395,'-',0],
    // “Dạ, em chào anh chị.”
    [457,'A',73],[524,'-',0],[574,'E',65],[634,'m',82],
    [691,'x',54],[750,'A',75],[830,'O',62],
    [896,'A',62],[976,'t',50],[1028,'I',79],[1135,'-',0],
    // A listening beat and a turn to the table.
    [1786,'-',0],
    // “Mời anh chị qua bàn này.”
    [1855,'m',90],[1942,'Ơ',70],[2019,'I',48],
    [2078,'A',67],[2145,'t',54],[2210,'I',70],
    [2276,'U',66],[2349,'A',72],
    [2428,'m',92],[2504,'A',72],[2592,'t',58],
    [2684,'A',74],[2778,'I',58],[2912,'-',0],[3460,'-',0],
  ],
};

export function sampleGogiServiceSpeech(remaining: number, customerPresent: boolean, pose: SpeechPose) {
  const active = customerPresent && remaining > 0 && remaining <= GOGI_SERVICE_SECONDS;
  return sampleSpeechPose(active ? serviceSpeech : undefined, GOGI_SERVICE_SECONDS - remaining, pose);
}

// Single-surface HY3D scan, calibrated on the fitted runner mesh in unposed
// bind space. The four controls are applied before skinning so they follow
// the existing head/bow clip. The crown correction is independent of speech.
// Do not route these cues to the seated guests or other staff.
const shared = /* glsl */`
  varying vec3 vGogiMouth;
  uniform vec4 gogiSpeech; // opening, rounding, stretch, upper lift
  const vec3 gogiLipOrigin = vec3(.5, 713.4, 140.); // mm in the supplied mesh's bind space
  const float gogiLipHalfWidth = 31.;
`;

const deform = /* glsl */`
  vGogiMouth = position * 1000. - gogiLipOrigin;
  // The measured curl cap is at Y .925–1.000 in bind space. Lifting the
  // centre by .0116 local units rounds a flat crown by ~9 mm in the world.
  // Keep the fringe, ears and face (well below this band) fixed.
  if (position.y > .925) {
    float crownHeight = smoothstep(.925,.995,position.y);
    vec2 crownRadius = (position.xz - vec2(.002,.032)) / vec2(.126,.135);
    float crownProfile = 1. - smoothstep(.60,1.,length(crownRadius));
    transformed.y += .0116 * crownHeight * crownProfile;
  }
  if (dot(gogiSpeech, gogiSpeech) > .0001) {
    vec3 p = vGogiMouth;
    if (abs(p.x) < 48. && abs(p.y) < 38. && p.z > -28.) {
      float face = smoothstep(-28.,-16.,p.z);
      float lip = exp(-dot(p.xy/vec2(32.,11.),p.xy/vec2(32.,11.)));
      float lowerJaw = (1. - smoothstep(-4.,4.,p.y)) * smoothstep(-38.,-14.,p.y)
        * (1. - smoothstep(22.,45.,abs(p.x)));
      float upperLip = smoothstep(-2.,4.,p.y) * lip;
      vec3 delta = vec3(
        p.x * (.13 * gogiSpeech.z - .20 * gogiSpeech.y) * lip,
        -6.9 * gogiSpeech.x * lowerJaw + 1.65 * gogiSpeech.w * upperLip,
        2.0 * gogiSpeech.y * lip - 1.0 * gogiSpeech.x * lowerJaw
      );
      transformed += delta * face * .001;
    }
  }
`;

const shade = /* glsl */`
  void gogiOralAperture(inout vec3 rgb) {
    if (gogiSpeech.x < .025) return;
    vec3 p = vGogiMouth;
    if (abs(p.x) > 39. || abs(p.y) > 12. || p.z < -23.) return;
    float width = gogiLipHalfWidth * (.94 + .13 * gogiSpeech.z - .35 * gogiSpeech.y);
    float horizontal = clamp(1. - pow(p.x / width, 2.), 0., 1.);
    float centre = -1.15 * gogiSpeech.x - 1.4 * pow(p.x / width, 2.);
    float opening = horizontal * (3.8 * gogiSpeech.x + gogiSpeech.w);
    float amount = clamp((gogiSpeech.x - .025) * 19.,0.,1.)
      * smoothstep(0.,.86,opening - abs(p.y - centre));
    // Material color, not a floating overlay: stays attached to the lip
    // surface under brow and head motion and disappears at rest.
    vec3 cavity = vec3(.045,.015,.012);
    float rim = smoothstep(.55,1.65,p.y-centre) * smoothstep(.51,.82,gogiSpeech.x);
    rgb = mix(rgb,mix(cavity,vec3(.24,.16,.12),rim*.38),amount*.91);
  }
`;

export function createGogiMouth(root: T.Object3D) {
  const mesh = root.getObjectByProperty('name', 'GoGi_fitted_uniform_and_skin001');
  if (!(mesh instanceof T.SkinnedMesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return;
  // The imported shoes reuse the same material object. Only the body gets the
  // face shader. Cloning preserves map identity and the tuned anisotropy.
  const original = mesh.material;
  const material = original.clone();
  mesh.material = material;
  const speech = new T.Vector4(0,0,0,0);
  const pose = createSpeechPose();
  const key = original.customProgramCacheKey();
  const compile = original.onBeforeCompile;
  material.customProgramCacheKey = () => key + ':gogi-runner-silent-mouth-crown-1';
  material.onBeforeCompile = (s, renderer) => {
    compile.call(material, s, renderer);
    s.uniforms.gogiSpeech = { value: speech };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + shared)
      .replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n' + deform);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + shared + shade)
      .replace('#include <map_fragment>', '#include <map_fragment>\ngogiOralAperture(diffuseColor.rgb);');
  };
  return {
    tick(remaining: number, customerPresent: boolean, dt: number) {
      // Leaving the service beat is an immediate neutral, not a talking walk
      // or an expression frozen while the actor is out of view.
      if (!customerPresent || remaining <= 0) {
        speech.set(0,0,0,0);
        return;
      }
      sampleGogiServiceSpeech(remaining, customerPresent, pose);
      const ease = 1 - Math.exp(-Math.min(Math.max(dt,0),.1) * 34);
      speech.x = T.MathUtils.lerp(speech.x,pose.jawOpen*(1-pose.mouthClose),ease);
      speech.y = T.MathUtils.lerp(speech.y,Math.min(1,pose.mouthPucker+.27*pose.mouthFunnel),ease);
      speech.z = T.MathUtils.lerp(speech.z,pose.mouthStretch,ease);
      speech.w = T.MathUtils.lerp(speech.w,pose.upperLipRaise,ease);
    },
  };
}
