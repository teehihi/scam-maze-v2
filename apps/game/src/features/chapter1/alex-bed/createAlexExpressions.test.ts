import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SkinnedMesh, Texture, Vector3 } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { createHauTrack, HAU_VISEME_NAMES, type HauViseme } from "../../citymap/saigonCentre/hauVisemes";
import { expressionDemo, expressionDemoDuration, thesisExpression } from "./expressionBeats";
import { alexEmotions, type AlexExpression } from "./createAlexExpressions";
import { ALEX_THESIS_START_VI } from "./alexSpeech";
import { createAlexBedPresentation, type AlexBedPresentation } from "./createAlexBedPresentation";

let model: GLTF;
let body: SkinnedMesh;
let presentation: AlexBedPresentation;
const jaw = () => body.morphTargetInfluences![1];
const find = (name: string) => model.scene.getObjectByName(name);
const speech = (seconds: number) => presentation.setSpeech(ALEX_THESIS_START_VI, seconds);
const sample = (v: HauViseme) => presentation.setSpeech(
  createHauTrack(200, [[0, "SIL"], [100, v], [200, "SIL"]]), .1,
);

beforeAll(async () => {
  const bytes = new Uint8Array(readFileSync(resolve(import.meta.dirname, "alex-607.glb")));
  const loader = new GLTFLoader().register(() => ({ name: "OmitImages", loadTexture: async () => new Texture() }));
  model = await loader.parseAsync(bytes.buffer, "");
  body = find("Body") as SkinnedMesh;
});

function open() {
  presentation = createAlexBedPresentation({ actor: model.scene, clip: model.animations[0],
    onDone: vi.fn(), onSkip: vi.fn() });
}
afterEach(() => presentation.dispose());

function point(i: number, mesh = body) {
  return mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld)
    .applyMatrix4(find("head")!.matrixWorld.clone().invert()).multiplyScalar(1000);
}
const fixed = [281, 321, 320, 315, 5859, 326, 3877, 150, 398, 728, 513, 701, 706];
const brows = () => find("Brows") as SkinnedMesh;
const eyes = () => find("Eyes") as SkinnedMesh;
const lashes = () => find("Lashes") as SkinnedMesh;
const lid = () => body.morphTargetInfluences![0];
const stamp = () => [point(0, brows()), point(12, brows()), point(9403), point(5977),
  point(446), point(1068, eyes()), point(536, eyes()), lid(), jaw()];
const cue = (t: number, pause = false) => {
  presentation.setSpeech(ALEX_THESIS_START_VI, t, pause);
  presentation.setExpression(thesisExpression(t));
  return stamp();
};

describe("Alex's expression layer", () => {
  it("lifts, gathers and narrows independently without changing the rest pose", () => {
    const original = body.geometry;
    open();
    const neutral = stamp(), inside = point(0, brows()), outside = point(12, brows());
    const lip = point(5977), cheek = point(9403);
    const apply = (mix?: AlexExpression) => presentation.setExpression(mix);
    apply({ brows: { sadness: 1 } });
    expect(point(0, brows()).y - inside.y).toBeGreaterThan(3);
    expect(point(12, brows()).y).toBeLessThan(outside.y);
    expect(point(5977)).toEqual(lip);
    apply({ cheeks: { joy: 1 } });
    expect(point(9403).y).toBeGreaterThan(cheek.y);
    expect(point(0, brows())).toEqual(inside);
    expect(lid()).toBeGreaterThan(.1);
    apply({ anger: 1 });
    expect(point(0, brows()).y - inside.y).toBeLessThan(-2);
    expect(point(0, brows()).x).toBeLessThan(inside.x);
    expect(lid()).toBeGreaterThan(.15);
    apply({ surprise: 1 });
    expect(lid()).toBeLessThan(0);
    expect(point(12, brows()).y - outside.y).toBeGreaterThan(3);
    apply({ joy: 1 });
    expect(point(5977).y - lip.y).toBeGreaterThan(3);
    expect(point(5977).x - lip.x).toBeGreaterThan(2);
    const first = stamp();
    apply({ joy: 8, anger: NaN, surprise: -1 });
    expect(stamp()).toEqual(first);
    apply();
    expect(stamp()).toEqual(neutral);
    expect(body.geometry).toBe(original);
  });

  it("retains both lip edges, corrected nose and iris aim across every viseme and expression", () => {
    open();
    for (const viseme of HAU_VISEME_NAMES) {
      sample(viseme);
      const expected = fixed.map(i => point(i));
      const opening = jaw();
      const aim = [point(1068, eyes()), point(536, eyes())];
      for (const name of alexEmotions) {
        presentation.setExpression({ [name]: 1 });
        expect(jaw()).toBe(opening);
        expect(fixed.map(i => point(i))).toEqual(expected);
        expect([point(1068, eyes()), point(536, eyes())]).toEqual(aim);
        expect(lashes().morphTargetInfluences![0]).toBe(lid());
        expect(point(5977).y).not.toBeNaN();
        if (viseme === "PP" || viseme === "SIL") expect(jaw()).toBe(0);
      }
    }
    presentation.setMouthOpen(1);
    const openNose = fixed.map(i => point(i));
    presentation.setExpression({ joy: 1 });
    expect(fixed.map(i => point(i))).toEqual(openNose);
  });

  it("keeps the recessed lower lining off the moving corner across the full set", () => {
    open();
    // Inner lower arch and folded seam. Stretching these with a smile puts
    // the lining through the bottom teeth even when the central lip is still.
    const lower = [619, 620, 646, 647, 655, 658, 669, 674, 675, 679, 6142, 6143, 6166,
      6167, 6174, 6176, 6186, 6190, 6191, 6194, 652, 678, 3462, 6171, 6193, 8942];
    for (const viseme of HAU_VISEME_NAMES) {
      sample(viseme);
      const inside = lower.map(i => point(i));
      for (const name of alexEmotions) {
        presentation.setExpression({ [name]: 1 });
        expect(lower.map(i => point(i))).toEqual(inside);
      }
    }
  });

  it("keeps full blink closures and the M seals through pause, seek, reset and replay", () => {
    const original = body.geometry;
    open();
    const initial = stamp();
    for (const t of [.8, 3.26]) {
      speech(t);
      presentation.setExpression({ surprise: 1 });
      expect(lid()).toBe(1);
      expect(lashes().morphTargetInfluences![0]).toBe(1);
    }
    cue(4.26);
    for (const t of [2.22, 3.64, 3.92, 4.14]) {
      cue(t);
      expect(jaw()).toBe(0);
      expect(find("AlexOral")?.visible).toBe(false);
    }
    const first = cue(4.26);
    expect(jaw()).toBeGreaterThan(.8);
    const paused = cue(4.26, true);
    expect(jaw()).toBe(0);
    expect(paused.slice(5, 8)).toEqual(first.slice(5, 8));
    expect(cue(4.26, true)).toEqual(paused);
    cue(2.8);
    expect(cue(4.26)).toEqual(first);
    presentation.setSpeech();
    expect(stamp()).toEqual(initial);
    expect(body.geometry).toBe(original);
    expect(cue(4.26)).toEqual(first);
  });

  it("returns to neutral between four poses and bounds every step on both timelines", () => {
    open();
    const base = body.geometry;
    for (const [i, name] of alexEmotions.entries()) {
      const t = i * 2.6;
      expect(expressionDemo(t + 1.2).name).toBe(name);
      presentation.setExpression(expressionDemo(t + 1.2).pose);
      expect(body.geometry).not.toBe(base);
      presentation.setExpression(expressionDemo(t + 2.5).pose);
      expect(body.geometry).toBe(base);
    }
    for (const [duration, sampler] of [
      [expressionDemoDuration, (s: number) => expressionDemo(s).pose],
      [5, thesisExpression],
    ] as const) {
      let last = [point(0, brows()), point(12, brows()), point(5977), point(9403)];
      let delta = 0;
      for (let frame = 0; frame <= duration * 30; ++frame) {
        presentation.setExpression(sampler(frame / 30));
        const now = [point(0, brows()), point(12, brows()), point(5977), point(9403)];
        for (const [i, p] of now.entries()) delta = Math.max(delta, p.distanceTo(last[i]));
        last = now;
      }
      expect(delta).toBeGreaterThan(.1);
      expect(delta).toBeLessThan(.56); // millimetres per 30 Hz sample
      expect(body.geometry).toBe(base);
    }
  });

  it("releases overlays on bed playback, skip and disposal, including after speech", () => {
    const original = body.geometry, originalBrows = brows().geometry;
    open();
    cue(4.26);
    presentation.setSpeech();
    presentation.setExpression({ anger: 1 });
    presentation.update(.13);
    expect(body.geometry).toBe(original);
    expect(brows().geometry).toBe(originalBrows);
    const bed = stamp();
    presentation.setExpression({ joy: 1 });
    expect(stamp()).toEqual(bed);
    presentation.dispose();
    open();
    cue(4.26);
    presentation.skip();
    expect(body.geometry).toBe(original);
    expect(brows().geometry).toBe(originalBrows);
    expect(jaw()).toBe(0);
    presentation.dispose();
    open();
    cue(4.26);
    presentation.dispose();
    expect(body.geometry).toBe(original);
    expect(brows().geometry).toBe(originalBrows);
  });
});
