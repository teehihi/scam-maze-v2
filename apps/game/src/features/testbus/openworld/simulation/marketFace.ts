import { porterShade } from "./porterSurface";
import * as T from "three";
import { mission02VoiceUrl } from "../../../chapter1/voice/mission02Voice";
import type { lineVoiceClock } from "../../../chapter1/device/lineVoice";
import { cubDeform, cubShade, cubCoarticulation } from "./cubFace";
import { cubTracks } from "./cubTracks.generated";
import { marketTracks } from "./marketTracks.generated";
import { createSpeechPose, sampleSpeechPose } from "./visemeSampler";

export type MarketClip = ReturnType<typeof lineVoiceClock>;
type Role = "fish_vendor" | "delivery" | "coba" | "driver";

/** Per-scan calibration, measured on orthographic projections of the actual
 * GLB UVs in bind space. Scale converts local units into working millimetres;
 * the mouth centre is the origin. The eyes are not mirror-symmetric. */
const scans = {
  driver: { scale: 845, x: 0, y: 618, z: 112, eyes: [-30, 69, 29, 69], width: 32, bend: 5, offset: 1.18 },
  fish_vendor: { scale: 1350, x: -3, y: 1384, z: 114, eyes: [-28.5, 69, 30.5, 70], width: 23, bend: -2, offset: .41 },
  delivery: { scale: 860, x: 1.5, y: 653, z: 94, eyes: [-37, 70, 38.5, 68], width: 28, bend: 2, offset: 1.8 },
  coba: { scale: 790, x: -.5, y: 597, z: 77, eyes: [-35.5, 66, 32, 66], width: 31, bend: 5, offset: 2.63 },
} as const;

export function marketTake(role: Role, id: string | null, clock: MarketClip) {
  if (!id?.includes("." + role + ".") || !clock?.clipUrl) return;
  for (const lang of ["vi", "en"] as const) {
    if (clock.clipUrl === mission02VoiceUrl(id, lang)) return (role === "driver" ? cubTracks : marketTracks)[lang + ":" + id];
  }
}

// A compact bind-space facial rig for these single-surface scans (no
// jaw/eye bones). Apply before skinning so the jaw moves with the head. No
// per-vertex CPU upload, cloned mesh or extra draw calls. The same uniforms
// drive the oral aperture, lids and pupil direction on the albedo layer.
const shared = /* glsl */`
  varying vec3 vMarketFace;
  uniform vec4 marketOrigin; // center, units
  uniform vec4 marketEyes;
  uniform vec4 marketSpeech; // opening, roundness, stretch, upper lip
  uniform vec4 marketMood;   // width, lip curve, smile, brow
  uniform vec3 marketLook;   // lids, horizontal, vertical attention
  vec2 marketEyeDelta(vec3 p) {
    return p.xy - (p.x < 0. ? marketEyes.xy : marketEyes.zw);
  }
`;
const deform = /* glsl */`
  vec3 pMarket = position * marketOrigin.w - marketOrigin.xyz;
  vMarketFace = pMarket;
  if (pMarket.z > -58. && abs(pMarket.x) < 80. && pMarket.y > -65. && pMarket.y < 114.) {
    vec3 p = pMarket;
    float side = abs(p.x);
    float jaw = (1.-smoothstep(-8.,10.,p.y)) * smoothstep(-64.,-39.,p.y)
      * (1.-smoothstep(24.,63.,side)) * smoothstep(-53.,-15.,p.z);
    float lips = exp(-dot(p.xy/vec2(26.,12.),p.xy/vec2(26.,12.)));
    float corner = exp(-pow(abs(side-marketMood.x)*.072,2.)-p.y*p.y*.004);
    vec2 eye = marketEyeDelta(p);
    float lids = exp(-dot(eye/vec2(15.,8.),eye/vec2(15.,8.)));
    float brow = exp(-eye.x*eye.x*.002 - (eye.y-16.)*(eye.y-16.)*.006);
    vec3 delta = vec3(p.x*(marketSpeech.z*.18-marketSpeech.y*.26)*lips,
      -12.*marketSpeech.x*jaw + 4.*marketSpeech.w*lips + 3.8*marketMood.z*corner
      + 3.4*brow*marketMood.w - lids*marketLook.x*clamp(eye.y,-2.,4.),
      4.*marketSpeech.y*lips-2.4*marketSpeech.x*jaw);
    transformed += delta * smoothstep(-58.,-29.,p.z)/marketOrigin.w;
  }
`;
const shade = /* glsl */`
  void applyMarketFace(inout vec3 albedo) {
    vec3 p = vMarketFace;
    if (abs(p.x)>62. || p.z < -47. || p.y < -22. || p.y>88.) return;
    vec2 q = marketEyeDelta(p);
    if (abs(q.y) < 9. && abs(q.x) < 17.) {
      float arch = 1.-q.x*q.x/208.;
      float height = (1.-marketLook.x)*4.0;
      q.y -= .7*arch - 1.;
      float aperture = smoothstep(0.,1.4,arch*4.4-abs(q.y));
      float inside = smoothstep(-.65,.75,arch*height-abs(q.y)-.7*marketLook.x);
      vec2 iris = q - marketLook.yz;
      vec3 dark = vec3(.026,.015,.010);
      vec3 eye = mix(dark,vec3(.45,.367,.29),smoothstep(4.4,5.4,length(iris)));
      eye += .20*(1.-smoothstep(.1,1.25,length(iris-vec2(-1.25,1.35))));
      vec3 lid = mix(albedo, vec3(.37,.20,.135), marketLook.x*.5);
      lid *= 1.-.68*(1.-smoothstep(.4,1.5,abs(q.y)));
      albedo = mix(albedo,mix(lid,eye,inside),aperture*.92);
    }
    if (abs(p.y)>19. || p.z < -23.) return;
    float u = p.x/(marketMood.x*(1.+.13*marketSpeech.z-.27*marketSpeech.y));
    float centre = marketMood.y*u*u - 2.8*marketSpeech.x;
    float opening = max(0., (1.-u*u))*(7.*marketSpeech.x+1.4*marketSpeech.w);
    float mask = smoothstep(0.,1.2,opening-abs(p.y-centre));
    vec3 inside = mix(vec3(.046,.011,.009), vec3(.30,.229,.169),
      smoothstep(1.4,2.6,p.y-centre)*smoothstep(.38,.7,marketSpeech.x));
    albedo = mix(albedo,inside,mask);
  }
`;

/** Clip-independent direction: no audio energy is ever routed into head motion. */
export function cubExpression(id: string | null, speaking: boolean) {
  if (!id?.includes(".driver.")) return { smile: -.50, brow: .02 };
  const dispute = /\.(stop|walk|pay_extra|16|17|19|20|22|23|24|25)$/.test(id ?? "");
  const invite = /\.(ambient|opening|board|01|02|18|21)$/.test(id ?? "");
  if (!speaking) return { smile: dispute ? -.88 : -.46, brow: dispute ? -.23 : .12 };
  if (dispute) return { smile: -.96, brow: -.65 };
  return invite ? { smile: .46, brow: .49 } : { smile: .01, brow: .28 };
}

/** One invitation / fare beat on the free arm; no loop while waiting for Alex. */
export function cubOfferBeat(id: string | null, clock: MarketClip) {
  if (!clock || !marketTake("driver",id,clock)) return 0;
  const invite = id === "m02.driver.ambient" || id === "m02.driver.opening";
  if (!invite && id !== "m02.driver.ask_fare" && id !== "m02.driver.board") return 0;
  const t = clock.time - (invite ? .26 : .08);
  return (invite ? .72 : .46) * (T.MathUtils.smoothstep(t,0,.45) - T.MathUtils.smoothstep(t,.91,1.56));
}

/** S02 is a three-way conversation. A listener can react to what was said,
 * but only their own recorded take controls the lips. */
export function fishMarketReaction(role: Role, id: string | null) {
  if (!id?.startsWith("m02.s02.")) return;
  const beat = id.slice("m02.s02.".length);
  if (role === "coba") {
    if (beat === "coba.01" || beat === "fish_vendor.02") return { smile:.03, brow:.57 };
    if (beat === "coba.02" || beat === "alex.04" || beat === "coba.04") return { smile:.69, brow:.27 };
    if (beat === "delivery.01" || beat === "fish_vendor.05") return { smile:.01, brow:-.11 };
    return { smile:.28, brow:.09 };
  }
  if (role === "fish_vendor") {
    if (beat === "fish_vendor.02") return { smile:-.39, brow:-.48 };
    if (beat === "fish_vendor.03" || beat === "coba.02") return { smile:.33, brow:.71 };
    if (beat === "alex.01" || beat === "fish_vendor.07" || beat === "alex.04") return { smile:.67, brow:.18 };
    if (beat === "fish_vendor.04") return { smile:-.13, brow:.51 };
    return { smile:.02, brow:-.18 };
  }
  if (role === "delivery") {
    if (beat === "delivery.01") return { smile:.15, brow:.56 };
    if (beat === "fish_vendor.06") return { smile:.36, brow:.14 };
    return { smile:.01, brow:beat === "fish_vendor.05" ? -.37 : .05 };
  }
}

export function createMarketFace(root: T.Object3D, role: Role, mountedCub = false) {
  const mesh = root.getObjectByProperty("isSkinnedMesh",true);
  if (!(mesh instanceof T.SkinnedMesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return;
  const m = mesh.material;
  const cfg = scans[role];
  const sampleCub = role === "driver" ? cubCoarticulation() : null;
  const speech = new T.Vector4(0,0,0,0), look = new T.Vector3();
  const mood = new T.Vector4(cfg.width,cfg.bend,0,0);
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  const variant = mountedCub ? ":cub-mounted-face-1" : ":cub-face-2";
  m.customProgramCacheKey = () => key + (sampleCub ? variant : role === "delivery" ? ":porter-face-1" : ":market-face-1");
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    Object.assign(shader.uniforms,{
      marketOrigin:{ value:new T.Vector4(cfg.x,cfg.y,cfg.z,cfg.scale) },
      marketEyes:{ value:new T.Vector4(...cfg.eyes) },
      marketSpeech:{ value:speech }, marketLook:{ value:look }, marketMood:{ value:mood },
    });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n"+shared)
      .replace("#include <morphtarget_vertex>","#include <morphtarget_vertex>\n"+(sampleCub ? cubDeform(mountedCub) : deform));
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\n"+shared+(sampleCub ? cubShade : role === "delivery" ? porterShade : shade))
      .replace("#include <map_fragment>","#include <map_fragment>\napplyMarketFace(diffuseColor.rgb);");
  };
  m.needsUpdate = true;
  const { smoothstep, damp, clamp } = T.MathUtils;
  const marketPose = createSpeechPose(), local = new T.Vector3();
  const head = root.getObjectByName("Head") ?? root.getObjectByName("head");
  const cycle = [2.25,5.9,10.61,13.48,18.22];
  return (dt: number, t: number, id: string | null, clock: MarketClip, focus?: T.Vector3 | null) => {
    const take = marketTake(role,id,clock);
    const pose = sampleCub ? sampleCub(take,clock?.time) : sampleSpeechPose(take,clock?.time,marketPose);
    const ease = sampleCub && !take ? 1 : 1 - Math.exp(-dt*(sampleCub && pose.mouthClose<.1 ? 22 : 30));
    speech.x += (pose.jawOpen*(1-pose.mouthClose)-speech.x)*ease;
    speech.y += (pose.mouthPucker + pose.mouthFunnel*.27 - speech.y)*ease;
    speech.z += (pose.mouthStretch-speech.z)*ease;
    speech.w += (pose.upperLipRaise-speech.w)*ease;
    const phase = (t+cfg.offset)%20;
    look.x = 0;
    for (const start of cycle) {
      const age = phase-start;
      if (age >= 0 && age < .22) look.x = smoothstep(age,0,.072)-smoothstep(age,.09,.22);
    }
    const asking = role === "delivery" || id?.endsWith(".03") || id?.endsWith(".01");
    const warm = role === "coba" || id?.endsWith("fish_vendor.07");
    const reaction = role === "driver" ? cubExpression(id,!!take) : fishMarketReaction(role,id);
    mood.z = damp(mood.z,reaction?.smile ?? (warm ? .62 : .04),5,dt);
    mood.w = damp(mood.w,reaction?.brow ?? (take && asking ? .82 : take ? -.25 : .12),6,dt);
    local.set(0,0,1);
    if (focus && head) head.worldToLocal(local.copy(focus));
    look.y = damp(look.y,clamp(7*Math.atan2(local.x,local.z),-3,3),14,dt);
    look.z = damp(look.z,clamp(6*Math.atan2(local.y,Math.hypot(local.x,local.z)),-2,1.7),14,dt);
  };
}
