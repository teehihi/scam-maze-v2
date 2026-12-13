import { describe, expect, it, vi } from "vitest";
import { LAST_SUBMISSION_NARRATIVE_VI } from "./lastSubmission.vi";
import { encodeProgress, restoreProgress } from "../../game/saves/chapterProgress";
import { selectDeviceView } from "../../game/narrative/device";
import { localizeScenario } from "../../game/narrative/localize";
import { chapterReducer, createInitialState } from "../../game/narrative/reducer";
import type { CoreAction } from "../../game/narrative/types";
import { LAST_SUBMISSION_SCENARIO as S } from "../../game/narrative/chapter1/lastSubmission";
import { MISSION_02_CONFIG } from "../../game/narrative/chapter1/mission02";
import { storyTurn } from "../../game/narrative/chapter1/mission03";

// This integration test must use the real Vietnamese overlay, not the suite-wide stub.
vi.mock("./lastSubmission.vi", async original => original());
const viScenario = localizeScenario(S, LAST_SUBMISSION_NARRATIVE_VI);
const journal = "file.m02-market-notes";
const topics = ["coba_transfer_check", "coba_process", "coba_exception"];

describe("V6 Bình Tây field notes", () => {
  it.each([[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])(
    "records only completed observations, in order %i %i %i, across Continue", (a,b,c) => {
      let state = createInitialState(S);
      function apply(action: CoreAction) {
        const result = chapterReducer(state, action, S);
        expect(result.accepted, JSON.stringify(action)).toBe(true);
        state = result.state;
      }
      function advance(reply?: string) {
        if (!state.story?.line) throw Error("Not in conversation");
        apply({ type: "STORY_TURN", line: state.story.line, reply });
      }
      function until(id: string) {
        for (let i = 0; i < 20 && state.story?.line !== id; i++) advance();
        expect(state.story?.line).toBe(id);
      }
      function resume() {
        const encoded = encodeProgress(state, { position: [-18.7,.16,-131], yaw: 0 }, "start");
        const restored = restoreProgress(JSON.parse(JSON.stringify(encoded)), S);
        if (!restored.ok) throw Error(restored.reason);
        state = restored.state;
      }
      const phone = () => selectDeviceView(state, viScenario, "phone").apps.files.find(i => i.id === journal);
      const laptop = () => selectDeviceView(state, S, "laptop").apps.files.find(i => i.id === journal);
      const records = () => phone()?.marketNotes?.map(note => note.id) ?? [];
      apply({ type: "START_CHAPTER" });
      // Real chapter, including the 180-minute missed-draft penalty.
      apply({ type: "ADVANCE_TIME", minutes: MISSION_02_CONFIG.interviewStartMinute - 180 + 3 });
      apply({ type: "USE_DEVICE_ITEM", itemId: "travel.coba-office", actionId: "arrive" });
      apply({ type: "USE_DEVICE_ITEM", itemId: "interview.coba", actionId: "start" });
      until("m02.s00.coba.02");
      const evidence = state.resources.evidence;
      const order = [a,b,c].map(i => topics[i]);
      expect(phone()).toBeUndefined();
      order.forEach((topic, i) => {
        advance(topic);
        expect(records()).toEqual(order.slice(0, i));
        expect(Boolean(storyTurn(state.story!).hookNote)).toBe(i > 0);
        advance(); advance(); advance();
        // A dismiss/reopen on the last line must neither reveal nor duplicate its result.
        resume();
        expect(records()).toEqual(order.slice(0, i));
        expect(chapterReducer(state, { type: "STORY_TURN", line: "m02.s00.coba.02", reply: topic }, S).accepted).toBe(false);
      });
      advance();
      expect(storyTurn(state.story!).hookNote?.vi).toContain("Tệp");
      expect(records()).toEqual(order);
      expect(phone()?.title).toContain("Bình Tây");
      expect(laptop()?.title).toContain("Field notes");
      apply({type: "OPEN_DEVICE_ITEM", itemId: journal});
      expect(state.resources.evidence).toBe(evidence);
      until("m02.s01.coba.03"); advance();
      expect(state.story?.phase).toBe("guide");
      apply({ type:"STORY_ARRIVE", place:"fish" });
      until("m02.s02.fish_vendor.06"); resume();
      expect(records()).toEqual(order);
      advance(); resume();
      expect(storyTurn(state.story!).hookNote?.en).toContain("Fish stall");
      expect(records()).toEqual([...order, "fish_delivery"]);
      expect(phone()?.marketNotes?.at(-1)?.body.vi).toContain("phiếu giao hàng");
      until("m02.s02.coba.04"); advance(); resume();
      expect(records()).toEqual([...order, "fish_delivery"]);
      expect(phone()?.read).toBe(true);
      expect(laptop()?.marketNotes).toEqual(phone()?.marketNotes);
      expect(state.resources.evidence).toBe(evidence + 1);
      expect(state.story?.phase).toBe("home");
    },
  );
});
