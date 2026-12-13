import { riceCounterSite } from "../features/chapter1/room/riceCounterSite";
import { chapter1Names } from "../game/narrative/chapter1/characterNames";
import type { ChapterSession } from "../game/chapters/chapterSession";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../game/narrative/chapter1/lastSubmission";
import { MISSION_02_CONFIG } from "../game/narrative/chapter1/mission02";
import { RENT_MEETING_MINUTE, meetingCall } from "../game/narrative/chapter1/rentalMeeting";
import { LAST_CALL_MINUTE, RENT_DEPOSIT, depositSequences } from "../game/narrative/chapter1/rentalDeposit";
import { MARKET_SHOULDER, returnLine, returnChoices } from "../game/narrative/chapter1/returnRide";
import type { RiceDish } from "../game/narrative/chapter1/riceMeal";
import { minutesFromStart } from "../game/narrative/resources";
import { chapterReducer, createInitialState } from "../game/narrative/reducer";
import type { CoreAction } from "../game/narrative/types";
import { elapsedMinutes, settleWorld } from "../game/narrative/world";
import { makePlayerPlacement } from "../game/saves/playerPlacement";

export const labScenes = [
  ["00", "Phỏng vấn Cô Ba", "Interview with Auntie Ba"],
  ["01", "Đi quanh chợ", "Around the market"],
  ["02", "Giao cá", "Fish delivery"],
  ["03", "Gặp Tuấn ở sân trọ", "Tuan in the courtyard"],
  ["04", "Phòng 6.07 · Maskbook", "Room 6.07 · Maskbook"],
  ["05", "Hẹn ở cổng chợ", "Market-gate appointment"],
  ["06", "Quầy cơm · Ăn từng muỗng", "Rice counter · One bite at a time"],
  ["07", "Cuộc gọi đòi cọc", "Deposit call"],
  ["08", "Sau cuộc gọi · " + chapter1Names.riceVendor.vi, "After the call · " + chapter1Names.riceVendor.en],
  ["09", "Gặp lại ông xe ôm", "Meeting the driver again"],
  ["10", "Về trọ · Gặp Tuấn", "Back home · Tuan"],
  ["11", "Tin nhắn trước deadline", "Message before the deadline"],
] as const;
export type LabScene = typeof labScenes[number][0];
export type LabOptions = {
  scene: LabScene;
  light: "authored" | "day" | "night";
  meal: "empty" | "full" | "half" | "finished";
  dish: RiceDish;
  paidDeposit: boolean;
};

const courtyard = makePlayerPlacement({ x: 18.5, y: .16, z: -9.7 }, "saigon", 0, 0);
const market = makePlayerPlacement({ x: -17.35, y: .18, z: -129 }, "saigon", .7, 0);
const gate = makePlayerPlacement({ x: -18.15, y: .18, z: -139.0 }, "saigon", .4, 0);
const diner = makePlayerPlacement({ x: riceCounterSite.x + 1.01, y: riceCounterSite.y, z: riceCounterSite.z }, "saigon", Math.PI / 2, -.12);
const road = makePlayerPlacement({ ...MARKET_SHOULDER, y:.16 }, "saigon", -1.2, 0);
const fish = makePlayerPlacement({ x: -45.6, y: .18, z: -143 }, "saigon", .1, 0);
const topicTurns = [
  ["coba_transfer_check", "m02.s00.coba.02"],
  ["coba_process", "m02.s00.coba.04"],
  ["coba_exception", "m02.s00.coba.06"],
] as const;

export function makeLabSession(options: LabOptions): ChapterSession {
  const initial = createInitialState(scenario);
  let state = initial;
  const step = (action: CoreAction) => {
    const result = chapterReducer(state, action, scenario);
    if (!result.accepted) throw new Error(`Lab could not reach ${options.scene}: ${action.type} (${result.reason})`);
    state = result.state;
  };
  const now = () => elapsedMinutes(state, scenario);
  const waitTo = (minute: number) => {
    while (now() < minute) step({ type:"ADVANCE_TIME", minutes: Math.min(180, minute - now()) });
  };
  const use = (itemId: string, actionId: string) => step({type:"USE_DEVICE_ITEM",itemId,actionId});
  const hear = (reply?: string) => {
    const line = state.story?.line;
    if (!line) throw new Error("Expected a story line");
    step({ type: "STORY_TURN", line, ...(reply ? { reply } : {}) });
  };
  function finishUntil(line: string) {
    for (let i = 0; i < 24 && state.story?.line !== line; i++) hear();
    if (state.story?.line !== line) throw new Error("Unreachable authored line: " + line);
  }
  function finishWhilePresent() {
    for (let i = 0; i < 24 && state.story?.line; i++) hear();
    if (state.story?.line) throw new Error("Scene did not end");
  }
  step({type:"START_CHAPTER"});
  step({type:"ADVANCE_TIME",minutes:MISSION_02_CONFIG.interviewStartMinute-177});
  use("travel.coba-office","arrive");
  use("interview.coba","start");

  const scene = Number(options.scene);
  if (scene >= 1) {
    for (const [topic, previous] of topicTurns) {
      finishUntil(previous);
      hear(topic);
    }
    finishUntil("m02.s01.coba.01");
  }
  if (scene >= 2) {
    finishWhilePresent();
    step({type:"STORY_ARRIVE",place:"fish"});
  }
  if (scene >= 3) finishWhilePresent();
  if (scene >= 4) {
    step({type:"STORY_ARRIVE",place:"courtyard"});
    finishUntil("m03.s03.landlord.04");
    hear("tonight");
    finishWhilePresent();
    // V6 says Wednesday evening, not the interview's 11:33 shortcut. Use 20:00
    // for the lab. Later scene replays then also date the four texts to tonight.
    if (options.light === "authored") waitTo(minutesFromStart(3, 20));
    step({type:"STORY_ARRIVE",place:"room"});
  }
  if (scene >= 5) {
    step({type:"STORY_RENT",step:"notes",cursor:0});
    for (let cursor=0;cursor<4;cursor++) step({type:"STORY_RENT",step:"reply",cursor});
    waitTo(RENT_MEETING_MINUTE);
  }
  if (scene >= 6) {
    step({type:"STORY_RENT",step:"dial",cursor:0});
    for (const [cursor] of meetingCall.entries()) step({type:"STORY_RENT",step:"heard",cursor});
    if (options.meal !== "empty") {
      step({type:"RICE_MEAL",step:"order",dish:options.dish,id:1});
      step({type:"RICE_MEAL",step:"sit",id:1,seat:1});
      step({type:"RICE_MEAL",step:"serve",id:1});
      const bites = options.meal === "half" ? 3 : options.meal === "finished" ? 6 : 0;
      for (let bite=1;bite<=bites;bite++) step({type:"RICE_MEAL",step:"bite",id:1,bite});
    }
  }
  if (scene >= 7) {
    waitTo(RENT_MEETING_MINUTE + 30);
    if (state.riceMeal?.order && scene >= 8) step({type:"RICE_MEAL",step:"pay",id:1});
    step({type:"STORY_DEPOSIT",step:"answer"});
  }
  const hearCall = (sequence:keyof typeof depositSequences) => {
    for (const line of depositSequences[sequence]) step({type:"STORY_DEPOSIT",step:"heard",line});
  };
  if (scene >= 8) {
    hearCall("request");
    if (options.paidDeposit) {
      step({type:"STORY_DEPOSIT",step:"pay"});
      step({type:"STORY_DEPOSIT",step:"confirm"});
      step({type:"STORY_DEPOSIT",step:"dial"});
      hearCall("paid");
      if (state.resources.cash > initial.resources.cash - RENT_DEPOSIT) throw new Error("Missing deposit ledger entry");
    } else {
      step({type:"STORY_DEPOSIT",step:"defer"});
      waitTo(RENT_MEETING_MINUTE + 60);
      step({type:"STORY_DEPOSIT",step:"answer"});
      hearCall("remind");
      waitTo(LAST_CALL_MINUTE);
      step({type:"STORY_DEPOSIT",step:"dial"});
      hearCall("late");
      step({type:"STORY_DEPOSIT",step:"text"});
      step({type:"STORY_DEPOSIT",step:"retry"});
      hearCall("final");
    }
  }
  if (scene >= 9) {
    step({type:"STORY_RICE",step:"approach"});
    for (let i=0;i<3;i++) {
      const line = state.story?.riceTalk?.line;
      if (!line) throw new Error("Earlier rice vendor greeting is incomplete");
      step({type:"STORY_RICE",step:"heard",line});
    }
    step({type:"STORY_RICE",step:"answer",reply:"private"});
    for (let i=0; i<4 && state.story?.riceTalk?.line; i++) {
      step({type:"STORY_RICE",step:"heard",line:state.story.riceTalk.line});
    }
  }
  if (scene >= 10) {
    step({type:"STORY_RETURN",step:"meet"});
    for (let i=0;i<20 && state.story?.phase==="returning";i++) {
      const ride = state.story.returnRide;
      if (!ride) throw new Error("Lab return ride is not initialized");
      const line = returnLine(ride);
      if (!line) throw new Error("Lab walking branch missing return dialogue");
      const reply = returnChoices(ride,state.resources.cash).includes("walk") ? "walk" : undefined;
      step({type:"STORY_RETURN",step:"heard",line,...(reply ? {reply} : {})});
    }
    if (state.story?.phase !== "backHome") throw new Error("Lab walking branch did not settle");
    waitTo(RENT_MEETING_MINUTE + 4 * 60);
    if (scene >= 11) {
      step({type:"STORY_ARRIVE",place:"courtyard"});
      finishWhilePresent();
      step({type:"STORY_ARRIVE",place:"room"});
    }
  }
  if (options.light !== "authored") {
    const absoluteMinute = now() + 17 * 60;
    const absolutePreview = Math.floor(absoluteMinute / 1440) * 1440 + (options.light === "day" ? 12 : 21) * 60;
    // Deliberate clock override, development only. Calendar gates can differ from playthrough.
    state = settleWorld({ ...state, resources: {
      ...state.resources, timeMinutes: initial.resources.timeMinutes - (absolutePreview - 17 * 60),
    } }, scenario).state;
  }
  const pose = scene === 4 || scene === 11 ? null : scene === 3 || scene === 10 ? courtyard :
    scene === 2 ? fish : scene === 5 ? gate : scene === 9 ? road : scene >= 6 ? diner : market;
  return {chapterId:"chapter-1",chapterNumber:1,sceneId:pose?"street":"apartment",
    origin:"saved-game",restored:{state,pose}};
}
