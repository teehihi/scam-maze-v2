import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, SkinnedMesh, Texture, Vector3 } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { createHauTrack, HAU_VISEME_NAMES, type HauViseme } from "../../citymap/saigonCentre/hauVisemes";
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

describe("Alex's speech on the existing playback clock", () => {
  it("seals at rest, between phrases, for M, on interruption and at the clip boundary", () => {
    const geometry = body.geometry;
    open();
    expect(find("AlexOral")).toBeUndefined();
    for (const t of [-1, 0, .05, .8, 1.2, 2.22, 2.61, 3.35, 3.64, 3.92, 4.14, 4.65, 4.833, 8, NaN]) {
      speech(4.255);
      expect(jaw()).toBeGreaterThan(.8);
      speech(t);
      expect(jaw()).toBe(0);
      expect(find("AlexOral")!.visible).toBe(false);
      expect((find("AlexTongue") as Mesh).morphTargetInfluences).toEqual([0, 0, 0]);
      expect(body.geometry).toBe(geometry);
    }
    speech(3);
    expect(jaw()).toBeGreaterThan(.1); // The breath on the original recording.
    presentation.setSpeech();
    expect(jaw()).toBe(0);
    expect(body.geometry).toBe(geometry);
  });

  it("samples in either direction without changing the authored blink, skeleton or wardrobe", () => {
    open();
    presentation.update(.35);
    const pose = body.skeleton.bones.map(b => b.matrixWorld.clone());
    const before = body.morphTargetInfluences![0];
    speech(3.788);
    const tongue = find("AlexTongue") as Mesh;
    const first = [jaw(), ...tongue.morphTargetInfluences!];
    expect(first[1]).toBeGreaterThan(.9);
    speech(1.4);
    expect(tongue.morphTargetInfluences![2]).toBe(1);
    speech(3.788);
    expect([jaw(), ...tongue.morphTargetInfluences!]).toEqual(first);
    expect(before).toBeGreaterThan(.97);
    expect(body.morphTargetInfluences![0]).toBe(before);
    expect(pose.every((m, i) => m.equals(body.skeleton.bones[i].matrixWorld))).toBe(true);
    presentation.setOutfit("campus");
    presentation.update(.1);
    expect(jaw()).toBe(first[0]);
    expect(find("AlexOral")!.visible).toBe(true);
  });

  it("keeps the tongue behind the lower lip and the dental arches apart for all 18 targets", () => {
    open();
    const v = new Vector3();
    for (const cue of HAU_VISEME_NAMES) {
      sample(cue);
      if (cue === "SIL" || cue === "PP") { expect(jaw()).toBe(0); continue; }
      model.scene.updateMatrixWorld(true);
      const oral = find("AlexOral")!;
      const fromWorld = oral.matrixWorld.clone().invert();
      const lipZ = body.getVertexPosition(701, v).applyMatrix4(body.matrixWorld).applyMatrix4(fromWorld).z;
      function bounds(name: string, axis: "y" | "z") {
        const part = find(name) as Mesh;
        const space = fromWorld.clone().multiply(part.matrixWorld);
        let low = Infinity, high = -Infinity;
        for (let i = 0; i < part.geometry.attributes.position.count; ++i) {
          const value = part.getVertexPosition(i, v).applyMatrix4(space)[axis];
          low = Math.min(low, value);
          high = Math.max(high, value);
        }
        return [low, high];
      }
      expect(lipZ - bounds("AlexTongue", "z")[1]).toBeGreaterThan(12);
      expect(bounds("AlexUpperTeeth", "y")[0] - bounds("AlexLowerTeeth", "y")[1]).toBeGreaterThan(1);
    }
  });

  it("distinguishes pucker and spread on the lip rolls and restores borrowed geometry", () => {
    const geometry = body.geometry;
    const original = geometry.attributes.position;
    open();
    sample("IH");
    const wide = body.geometry.attributes.position;
    let index = -1, max = 0, outside = 0;
    for (let i = 0; i < original.count; i++) {
      const delta = wide.getX(i) - original.getX(i);
      if (delta > max) { max = delta; index = i; }
      if (original.getY(i) > 1.57 || original.getY(i) < 1.542 || original.getZ(i) < .135) outside = Math.max(outside, Math.abs(delta));
    }
    expect(outside).toBe(0);
    expect(max).toBeGreaterThan(.001);
    const release = vi.spyOn(body.geometry, "dispose");
    sample("OU");
    expect(body.geometry.attributes.position.getX(index)).toBeLessThan(original.getX(index));
    presentation.skip();
    expect(jaw()).toBe(0);
    expect(find("AlexOral")!.visible).toBe(false);
    speech(4.255);
    expect(jaw()).toBe(0);
    presentation.dispose();
    presentation.dispose();
    expect(find("AlexOral")).toBeUndefined();
    expect(body.geometry).toBe(geometry);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("keeps the nose still in head space while the upper lip and cheek follow the full viseme set", () => {
    const original = body.geometry;
    const jawDelta = original.morphAttributes.position[1];
    const normalDelta = original.morphAttributes.normal[1];
    const delta = (i: number) => new Vector3().fromBufferAttribute(jawDelta, i);
    // These two underside vertices on the original asset moved 2.32 mm.
    expect(delta(315).length()).toBeGreaterThan(.0023);
    const before = delta(315);
    open();
    const point = (i: number) => body.getVertexPosition(i, new Vector3())
      .applyMatrix4(body.matrixWorld).applyMatrix4(find("head")!.matrixWorld.clone().invert());
    const nose = [281, 321, 320, 315, 5859, 326, 3877, 150]; // tip, underside, base and bridge
    const neutral = nose.map(point);
    const lip = point(398), cheek = point(9403), philtrum = point(387);
    function stableNose() {
      model.scene.updateMatrixWorld(true);
      for (const [j, i] of nose.entries()) expect(point(i).distanceTo(neutral[j])).toBeLessThan(1e-7);
    }
    for (const cue of HAU_VISEME_NAMES) {
      sample(cue);
      stableNose();
    }
    for (const amount of [.001, .35, 1]) {
      presentation.setMouthOpen(amount);
      stableNose();
      const originalTint = body.geometry.attributes.color === original.attributes.color;
      expect(originalTint).toBe(amount <= .003);
    }
    expect(point(398).distanceTo(lip)).toBeCloseTo(delta(398).length(), 7);
    expect(point(9403).distanceTo(cheek)).toBeCloseTo(delta(9403).length(), 7);
    expect(point(387).distanceTo(philtrum)).toBeCloseTo(delta(387).length(), 7);
    expect(point(398).distanceTo(lip)).toBeGreaterThan(.0017);
    expect(point(9403).distanceTo(cheek)).toBeGreaterThan(.0013);
    expect(new Vector3().fromBufferAttribute(body.geometry.morphAttributes.normal[1], 321).length()).toBe(0);
    expect(new Vector3().fromBufferAttribute(normalDelta, 321).length()).toBeGreaterThan(.1);
    presentation.setSpeech();
    expect(body.geometry).toBe(original);
    expect(delta(315)).toEqual(before);
    expect(point(398)).toEqual(lip);
    expect(point(9403)).toEqual(cheek);
  });

  it("looks away briefly during the breath, then refocuses with matched eye rotations", () => {
    open();
    const eyes = find("Eyes") as SkinnedMesh;
    const original = eyes.geometry;
    const iris = () => [1068, 536].map(i => new Vector3().fromBufferAttribute(eyes.geometry.attributes.position, i));
    const rest = iris();
    const head = find("head")!.matrixWorld.clone();
    speech(2.85);
    const away = iris();
    const travel = away.map((v, i) => v.clone().sub(rest[i]));
    expect(travel[0].x).toBeGreaterThan(.0018);
    expect(travel[0].x).toBeLessThan(.0025);
    expect(travel[0].y).toBeLessThan(-.0008);
    expect(travel[0].distanceTo(travel[1])).toBeLessThan(.0005);
    expect(away[0].distanceTo(rest[0])).toBeLessThan(.003);
    const turned = eyes.geometry;
    const release = vi.spyOn(turned, "dispose");
    speech(3.55);
    iris().forEach((v, i) => expect(v.distanceTo(rest[i])).toBeLessThan(.0004));
    speech(2.85);
    expect(iris()).toEqual(away);
    expect(find("head")!.matrixWorld.equals(head)).toBe(true);
    presentation.setSpeech();
    expect(eyes.geometry).toBe(original);
    expect(iris()).toEqual(rest);
    speech(2.85);
    presentation.dispose();
    presentation.dispose();
    expect(eyes.geometry).toBe(original);
    expect(iris()).toEqual(rest);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("keys the lids and lashes to pauses without a timer, drift or a stale look on reset", () => {
    open();
    const eyes = find("Eyes") as SkinnedMesh;
    const original = eyes.geometry;
    const lashes = find("Lashes") as SkinnedMesh;
    function frame(t: number, paused = false) {
      presentation.setSpeech(ALEX_THESIS_START_VI, t, paused);
      const blink = body.morphTargetInfluences![0];
      expect(lashes.morphTargetInfluences![0]).toBe(blink);
      const { position, normal } = eyes.geometry.attributes;
      return [blink, position.getX(536), position.getY(536), normal.getX(536), normal.getZ(536)];
    }
    const neutral = frame(0);
    const first = frame(.8);
    expect(first[0]).toBe(1);
    expect(frame(3.27)[0]).toBe(1);
    expect(frame(1.54)[0]).toBe(0);
    expect(frame(3)[0]).toBeLessThan(.12);
    expect(frame(.8, true)).toEqual(first);
    const openView = frame(3);
    expect(jaw()).toBeGreaterThan(.1);
    expect(frame(3, true)).toEqual(openView);
    expect(jaw()).toBe(0);
    frame(1.65, true);
    expect(frame(3, true)).toEqual(openView);
    for (const t of [0, -1, NaN, Infinity, 4.833, 8]) {
      frame(.8);
      expect(frame(t)).toEqual(neutral);
      expect(eyes.geometry).toBe(original);
    }
    frame(.8);
    sample("AA"); // A different speaker or track cannot inherit the look.
    expect(body.morphTargetInfluences![0]).toBe(0);
    expect(eyes.geometry).toBe(original);
    frame(.8);
    presentation.setMouthOpen(.2);
    expect(body.morphTargetInfluences![0]).toBe(0);
    expect(eyes.geometry).toBe(original);
  });

  it("hands the eyes back before sampling the authored bed animation or completing a skip", () => {
    open();
    const eyes = find("Eyes") as SkinnedMesh;
    const original = eyes.geometry;
    speech(2.84);
    expect(eyes.geometry).not.toBe(original);
    presentation.update(.35);
    expect(eyes.geometry).toBe(original);
    const authored = body.morphTargetInfluences![0];
    expect(authored).toBeGreaterThan(.97);
    speech(2.84);
    expect(body.morphTargetInfluences![0]).toBe(authored);
    expect(eyes.geometry).toBe(original);
    presentation.skip();
    expect(body.morphTargetInfluences![0]).toBeGreaterThan(.97);
    expect(eyes.geometry).toBe(original);
    presentation.dispose();
    open();
    speech(2.84);
    presentation.skip();
    expect(eyes.geometry).toBe(original);
    expect(body.morphTargetInfluences![0]).toBeGreaterThan(.97);
  });
});
