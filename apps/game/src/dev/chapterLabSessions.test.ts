import { describe, expect, it } from "vitest";
import { LAST_SUBMISSION_SCENARIO } from "../game/narrative/chapter1/lastSubmission";
import { selectDeviceView } from "../game/narrative/device";
import { minutesFromStart } from "../game/narrative/resources";
import { elapsedMinutes } from "../game/narrative/world";
import { chapterReducer } from "../game/narrative/reducer";
import { encodeProgress, restoreProgress } from "../game/saves/chapterProgress";
import { labScenes, makeLabSession, type LabOptions } from "./chapterLabSessions";

const defaults: LabOptions = { scene:"00",light:"authored",meal:"empty",dish:"pork",paidDeposit:false };
const expected = {
  "00":"interview", "01":"invitation", "02":"fish", "03":"home", "04":"room", "05":"appointment", "06":"waiting",
  "07":"waiting", "08":"waiting", "09":"leavingMarket", "10":"backHome", "11":"deadline",
};
describe("the developer-only Chapter 1 scene fixtures", () => {
  it.each(labScenes)("starts %s on the intended authored beat", scene => {
    const session = makeLabSession({ ...defaults, scene });
    expect(session.restored?.state.story?.phase).toBe(expected[scene]);
    expect(session.restored?.state.status).toBe("playing");
    expect(session.sceneId).toBe(["04","11"].includes(scene) ? "apartment" : "street");
  });
  it("replays the Wednesday evening laptop visit and dates the texts before Thursday's appointment", () => {
    const at = (scene: LabOptions["scene"]) => {
      const { state, pose } = makeLabSession({ ...defaults, scene }).restored!;
      const checkpoint = encodeProgress(state, pose, "start")!;
      const replay = restoreProgress(JSON.parse(JSON.stringify(checkpoint)), LAST_SUBMISSION_SCENARIO);
      if (!replay.ok) throw Error(replay.reason);
      expect(replay.state.story).toEqual(state.story);
      expect(replay.state.resources).toEqual(state.resources);
      expect(replay.pose).toEqual(pose);
      return replay.state;
    };
    const s03 = at("03");
    const s04 = at("04");
    const s05 = at("05");
    expect(elapsedMinutes(s03, LAST_SUBMISSION_SCENARIO)).toBe(minutesFromStart(3, 11, 33));
    expect(elapsedMinutes(s04, LAST_SUBMISSION_SCENARIO)).toBe(minutesFromStart(3, 20));
    expect(elapsedMinutes(s05, LAST_SUBMISSION_SCENARIO)).toBe(minutesFromStart(4, 16));
    expect(s04.story?.notesCompiledAt).toBeUndefined();
    expect(s05.story?.rentReplies).toEqual(Array(4).fill(minutesFromStart(3, 20)));
    const files = selectDeviceView(s04, LAST_SUBMISSION_SCENARIO, "laptop").apps.files;
    expect(files.find(file => file.id === "file.m02-market-notes")?.marketNotes?.map(note => note.id))
      .toEqual(["coba_transfer_check", "coba_process", "coba_exception", "fish_delivery"]);
    expect(files.some(file => file.id === "file.m03-findings")).toBe(false);
    expect(selectDeviceView(s05, LAST_SUBMISSION_SCENARIO, "laptop").apps.files
      .some(file => file.id === "file.m03-findings")).toBe(true);
  });
  it.each([["day", 12], ["night", 21]] as const)("keeps the S04 %s preview independent", (light, hour) => {
    const { state } = makeLabSession({ ...defaults, scene: "04", light }).restored!;
    expect(elapsedMinutes(state, LAST_SUBMISSION_SCENARIO)).toBe(minutesFromStart(3, hour));
    expect(state.story?.phase).toBe("room");
  });
  it("prepares real half-eaten portions without paying at the scene 06 entrance", () => {
    const session = makeLabSession({ ...defaults, scene:"06",meal:"half",dish:"braised" });
    expect(session.restored?.state.riceMeal?.order).toMatchObject({served:true,bites:3,paid:false,dish:"braised"});
  });
  it("replays a genuinely half-eaten meal into a fresh store without re-serving or paying", () => {
    const { state, pose } = makeLabSession({ ...defaults, scene:"06",meal:"half",dish:"pork" }).restored!;
    const checkpoint = encodeProgress(state, pose, "start")!;
    const restored = restoreProgress(JSON.parse(JSON.stringify(checkpoint)), LAST_SUBMISSION_SCENARIO);
    expect(restored.ok).toBe(true);
    if (!restored.ok) throw new Error(restored.reason);
    expect(restored.pose).toEqual(pose);
    expect(restored.state.riceMeal?.order).toMatchObject({served:true,bites:3,paid:false});
    expect(restored.state.device.ledger).toEqual(state.device.ledger);
    const rejected = chapterReducer(restored.state, {type:"RICE_MEAL",step:"bite",id:1,bite:3}, LAST_SUBMISSION_SCENARIO);
    const fourth = chapterReducer(restored.state, {type:"RICE_MEAL",step:"bite",id:1,bite:4}, LAST_SUBMISSION_SCENARIO);
    expect(rejected.accepted).toBe(false);
    expect(fourth.accepted).toBe(true);
    expect(fourth.state.riceMeal?.order?.bites).toBe(4);
    expect(fourth.state.resources.cash).toBe(state.resources.cash);
  });
  it("shows the paid and unpaid referral scenes without conflating them", () => {
    const paid = makeLabSession({ ...defaults,scene:"11",paidDeposit:true }).restored!.state;
    const unpaid = makeLabSession({ ...defaults,scene:"11",paidDeposit:false }).restored!.state;
    expect(paid.resources.cash - unpaid.resources.cash).toBe(-2_000_000);
    expect(paid.device.items["msg.m03-tuan-referral"]).toBeDefined();
    expect(unpaid.device.items["msg.m03-tuan-referral"]).toBeDefined();
    expect(paid.persistent.safeHousing).toBe(false);
  });
});
