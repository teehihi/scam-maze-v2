import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OPEN_WORLD_STORY_NPCS, STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { progressMainStory, type MainStory } from "../../../../game/narrative/chapter1/mission03";
import { createStoryNpcDirector } from "./storyNpcs";

vi.mock("./streetClips", () => ({
  streetClips: async (_key: string, _rest: T.Object3D, own: T.AnimationClip[]) => ({ idle: own[0] }),
}));
vi.mock("./scene-kit", async (importOriginal) => ({
  ...await importOriginal<typeof import("./scene-kit")>(),
  contactMaterial: () => new T.MeshBasicMaterial(),
}));

afterEach(() => vi.restoreAllMocks());

describe("story NPC proximity greetings and opening", () => {
  it("greets once per on-foot visit, never repeats through an explicit conversation", async () => {
    vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async () => {
      const scene = new T.Group();
      scene.add(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()));
      return { scene, animations: [] } as unknown as GLTF;
    });
    const loaded = vi.fn();
    const director = createStoryNpcDirector(loaded);
    try {
      await waitFor(() => expect(loaded).toHaveBeenCalledTimes(OPEN_WORLD_STORY_NPCS.length));
      director.setContext({ flags: { interviewStarted: true } });
      const anchor = STORY_NPC_MAP.interviewee_q5.worldAnchor!;
      const nearby = new T.Vector3(anchor.x + 1, anchor.y, anchor.z);
      const away = new T.Vector3(anchor.x, anchor.y, anchor.z - 30);
      director.setPlayerOnFoot(false);
      director.update(.1, 10, nearby, 0);
      expect(director.getAmbientBark()).toBeNull();
      director.setPlayerOnFoot(true);
      director.update(.1, 11, nearby, 0);
      expect(director.getAmbientBark()?.npcId).toBe("interviewee_q5");
      const opening = director.beginDialogue("interviewee_q5");
      expect(opening.currentText).toEqual(opening.turn.lines[0]);
      expect(opening.currentVoiceId).toBe("m02.s00.coba.01");
      expect(opening.turn.replies).toEqual([]);
      expect(director.getAmbientBark()).toBeNull();
      director.closeDialogue();
      director.update(.1, 41, nearby, 0);
      expect(director.getAmbientBark()).toBeNull();
      director.update(.1, 42, away, 0);
      director.update(.1, 43, nearby, 0);
      expect(director.getAmbientBark()?.npcId).toBe("interviewee_q5");
    } finally {
      director.dispose();
    }
  });

  it.each([
    [0, "extend", "m03.s03.alex.04", "m03.s03.landlord.05"],
    [1, "tonight", "m03.s03.alex.05", "m03.s03.landlord.06"],
    [2, "later", "m03.s03.alex.06", "m03.s03.landlord.06"],
  ] as const)("resumes courtyard option %i after an interruption and ends at the stairs", async (index, choice, alex, response) => {
    vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async () => {
      const scene = new T.Group();
      scene.add(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()));
      return { scene, animations: [] } as unknown as GLTF;
    });
    const loaded = vi.fn();
    const director = createStoryNpcDirector(loaded);
    try {
      await waitFor(() => expect(loaded).toHaveBeenCalledTimes(OPEN_WORLD_STORY_NPCS.length));
      const anchor = STORY_NPC_MAP.landlord_q10.worldAnchor!;
      const nearby = new T.Vector3(anchor.x + 1, anchor.y, anchor.z);
      // Engine passes both camera and grounded feet. A camera at ankle height
      // would put the fallback feet on the floor below the courtyard.
      const eye = nearby.clone().add(new T.Vector3(0, 1.55, 0));
      director.update(.1, 9, eye, 0, undefined, nearby);
      expect(director.nearestInteractable(nearby)?.npc.id).not.toBe("landlord_q10");
      expect(director.getAmbientBark()?.npcId).not.toBe("landlord_q10");
      let story: MainStory = {
        phase: "home", line: null, metres: 12, asked: ["coba_exception", "coba_process", "coba_transfer_check"],
      };
      director.setContext({
        flags: { interviewCompleted: true },
        story,
        dispatchStory(action) {
          const next = progressMainStory(story, action);
          if (next) story = next;
          return next ?? undefined;
        },
      });
      const upstairs = new T.Vector3(0, 3, 0);
      director.update(.1, 9.5, eye.clone().add(upstairs), 0, undefined, nearby.clone().add(upstairs));
      expect(director.getActiveDialogue()).toBeNull();
      director.update(.1, 10, eye, 0, undefined, nearby);
      expect(director.getActiveDialogue()).toMatchObject({
        npcId: "landlord_q10", scripted: true, currentVoiceId: "m03.s03.landlord.01",
      });
      for (const id of ["alex.01", "landlord.02", "alex.02", "landlord.03", "alex.03", "landlord.04"]) {
        expect(director.advanceDialogue()?.currentVoiceId).toBe("m03.s03." + id);
      }
      const menu = director.getActiveDialogue()!;
      expect(menu.turn.replies.map((reply) => reply.id)).toEqual(["extend", "tonight", "later"]);
      // A generic advance cannot select the first choice for the player.
      expect(director.advanceDialogue()?.lineKey).toBe(menu.lineKey);
      const selected = director.selectReply(index)!;
      expect(selected.currentVoiceId).toBe(alex);
      expect(selected.turn.speaker.en).toBe("Alex");
      expect(story.choice).toBe(choice);
      director.closeDialogue();
      expect(director.getActiveDialogue()).toBeNull();
      const resumed = director.beginDialogue("landlord_q10");
      expect(resumed.currentVoiceId).toBe(alex);
      expect(resumed.turn.replies).toEqual([]);
      expect(director.advanceDialogue()?.currentVoiceId).toBe(response);
      expect(director.advanceDialogue()).toBeNull();
      expect(story).toMatchObject({ phase: "upstairs", line: null, choice });
      director.update(.1, 12, eye, 0, undefined, nearby);
      expect(director.getActiveDialogue()).toBeNull();
      expect(director.nearestInteractable(nearby)?.npc.id).not.toBe("landlord_q10");
      expect(director.getAmbientBark()?.npcId).not.toBe("landlord_q10");
    } finally {
      director.dispose();
    }
  });

  it("holds Cô Ba's current pose and dialogue throughout a settings pause", async () => {
    vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async () => {
      const scene = new T.Group();
      const spine = new T.Bone();
      spine.name = "spine_03";
      scene.add(spine, new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()));
      const track = new T.QuaternionKeyframeTrack("spine_03.quaternion", [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]);
      return { scene, animations: [new T.AnimationClip("idle", 1, [track])] } as unknown as GLTF;
    });
    const loaded = vi.fn();
    const director = createStoryNpcDirector(loaded);
    try {
      await waitFor(() => expect(loaded).toHaveBeenCalledTimes(OPEN_WORLD_STORY_NPCS.length));
      director.setContext({ flags: { interviewStarted: true } });
      const root = director.group.getObjectByName("StoryNPC_interviewee_q5")!;
      expect(root.getObjectByName("Prop_clipboard")).toBeUndefined();
      const spine = root.getObjectByName("spine_03")!;
      const point = root.position.clone().add(new T.Vector3(1, 1.62, .4));
      director.update(.016, 20, point, 0);
      const line = director.beginDialogue("interviewee_q5");
      director.update(.016, 20.016, point, 0);
      const frozen = spine.quaternion.toArray();

      for (let frame = 0; frame < 120; frame++) director.update(0, 20.016, point, 0);
      expect(spine.quaternion.toArray()).toEqual(frozen);
      expect(director.getActiveDialogue()?.lineKey).toBe(line.lineKey);
      director.update(.016, 20.032, point, 0);
      expect(spine.quaternion.toArray()).not.toEqual(frozen);
    } finally {
      director.dispose();
    }
  });
});
