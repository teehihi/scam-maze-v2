import { describe, expect, it } from "vitest";
import { LAST_SUBMISSION_SCENARIO as scenario } from "./lastSubmission";
import { startInterview } from "./mission03";
import { resolveStoryNpcDialogue, type StoryNpcRuntimeContext } from "./storyCast";
import { chapterReducer, createInitialState } from "../reducer";
import type { ChapterState, CoreAction } from "../types";

describe("V6 return to 462/14 and Thursday night", () => {
  it.each([false, true])("uses only the correct Tuấn branch (deposit paid: %s)", (paid) => {
    const initial = chapterReducer(createInitialState(scenario), { type: "START_CHAPTER" }, scenario).state;
    let state: ChapterState = {
      ...initial,
      story: { ...startInterview(), phase: "backHome", line: null, deposit: {
        phase: "unreachable", ...(paid && { paidAt: 3200 }),
      } },
      world: { ...initial.world, missions: {
        ...initial.world.missions,
        "m02.the-ride": { ...initial.world.missions["m02.the-ride"], status: "completed" },
      } },
    };
    const apply = (action: CoreAction) => {
      const result = chapterReducer(state, action, scenario);
      expect(result.accepted, JSON.stringify(action)).toBe(true);
      state = result.state;
    };
    const can = (action: CoreAction) => chapterReducer(state, action, scenario).accepted;
    const message = "msg.m03-tuan-referral";
    const thank: CoreAction = { type: "USE_DEVICE_ITEM", itemId: message, actionId: "thank" };
    const cash = state.resources.cash;
    expect(can({ type: "STORY_ARRIVE", place: "room" })).toBe(false);
    expect(can(thank)).toBe(false);
    apply({ type: "STORY_ARRIVE", place: "courtyard" });
    expect(can({ type: "STORY_TURN", line: "m03.s10.alex.07" })).toBe(false);
    const seen: string[] = [];
    for (let i = 0; i < 18 && state.story?.line; i++) {
      const line = state.story.line;
      seen.push(line);
      const ctx = { flags: state.persistent, story: state.story } as StoryNpcRuntimeContext;
      const turn = resolveStoryNpcDialogue("landlord_q10", ctx);
      expect(turn.openingVoiceId).toBe(line);
      expect(turn.lines[0]?.vi).toBeTruthy();
      expect(turn.replies).toEqual([]);
      apply({ type: "STORY_TURN", line });
      expect(can({ type: "STORY_TURN", line })).toBe(false);
    }
    expect(seen).toHaveLength(paid ? 16 : 9);
    expect(seen).toContain(paid ? "m03.s10.alex.02" : "m03.s10.alex.07");
    expect(seen).not.toContain(paid ? "m03.s10.alex.07" : "m03.s10.alex.02");
    expect(state.story?.phase).toBe("returnUpstairs");
    expect(state.persistent.tuanReferralOffered).toBe(true);
    expect(state.device.items[message]).toBeUndefined();
    apply({ type: "STORY_ARRIVE", place: "room" });
    expect(state.story?.phase).toBe("deadline");
    expect(state.device.items[message]).toBeDefined();
    apply({ type: "OPEN_DEVICE_ITEM", itemId: message });
    apply(thank);
    expect(can(thank)).toBe(false);
    expect(state.persistent.tuanReferralAcknowledged).toBe(true);
    expect(state.world.missions["m03.a-place-to-call-home"]?.status).toBe("completed");
    expect(state.persistent.safeHousing).toBe(false); // A referral is not a signed lease.
    expect(state.resources.cash).toBe(cash);
    expect(state.resources.thesisProgress).toBe(initial.resources.thesisProgress);
  });
});
