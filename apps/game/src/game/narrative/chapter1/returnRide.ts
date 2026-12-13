/** Mission 03, V6 Scene 09. Only heard dialogue, choices and road milestones enter the replay. */
import type { MainStory } from "./mission03";
import { mission03V6Lines, type Mission03V6LineId } from "./mission03V6Lines";

export const QUOTED_FARE = 40_000;
export const DEMANDED_FARE = 100_000;
export const MARKET_SHOULDER = { x: -13.7, z: -130.6 };
export const ALLEY_SHOULDER = { x: 1.1, z: -11.25 };
const lines = {
  repeat: ["m03.s09.driver.01", "m03.s09.driver.02", "m03.s09.alex.01", "m03.s09.driver.03",
    "m03.s09.alex.02", "m03.s09.driver.04", "m03.s09.alex.03", "m03.s09.driver.05"],
  silence: ["m03.s09.driver.06"],
  first: ["m03.s09.driver.01", "m03.s09.driver.07", "m03.s09.alex.04", "m03.s09.driver.08"],
  offer: ["m03.s09.driver.09", "m03.s09.alex.05", "m03.s09.driver.10", "m03.s09.alex.06",
    "m03.s09.driver.11", "m03.s09.alex.07", "m03.s09.driver.12", "m03.s09.alex.08", "m03.s09.driver.26", "m03.s09.alex.24"],
  declined: ["m03.s09.driver.18"],
  riding: ["m03.s09.driver.13", "m03.s09.alex.09", "m03.s09.driver.14", "m03.s09.alex.10", "m03.s09.driver.15"],
  dispute: ["m03.s09.alex.11", "m03.s09.driver.16", "m03.s09.alex.12", "m03.s09.driver.19", "m03.s09.alex.13",
    "m03.s09.driver.17", "m03.s09.alex.14", "m03.s09.alex.16", "m03.s09.driver.20"],
  pay: ["m03.s09.alex.17", "m03.s09.driver.21"],
  insist: ["m03.s09.alex.18", "m03.s09.driver.22", "m03.s09.alex.19", "m03.s09.driver.23"],
  neighbor: ["m03.s09.alex.20", "m03.s09.neighbor.01", "m03.s09.alex.21", "m03.s09.neighbor.02", "m03.s09.alex.22",
    "m03.s09.driver.24", "m03.s09.neighbor.03", "m03.s09.driver.25", "m03.s09.alex.23", "m03.s09.neighbor.04"],
  ending: ["m03.s09.alex.15"],
  done: [],
} as const satisfies Record<string, readonly Mission03V6LineId[]>;

type Scene = keyof typeof lines;
type Line = typeof lines[Scene][number];
type Resolution = "pay" | "insist" | "neighbor";
type Choice = "continue" | "walk" | "bus" | "ask" | "board" | Resolution;
export interface ReturnRide {
  scene: Scene;
  index: number;
  overcharged: boolean;
  tookRide: boolean;
  /** Alex refused the extra fare at yesterday's wrong stop and walked instead. */
  refusedExtra?: boolean;
  route?: "cub" | "walk" | "bus";
  resolution?: Resolution;
  farePaid?: number;
  /** Coarse, deterministic checkpoints along Lý Thái Tổ. Never store camera or wall clock. */
  leg: number;
}
export type ReturnAction =
  | { type: "STORY_RETURN"; step: "meet" | "arrive" }
  | { type: "STORY_RETURN"; step: "pass"; leg: number }
  | { type: "STORY_RETURN"; step: "heard"; line: string; reply?: string };

export const returnLine = (r: ReturnRide): Line | undefined => {
  const line = lines[r.scene][r.index];
  // The same question has two recorded deliveries for the two wrong-stop outcomes.
  return r.scene === "repeat" && line === "m03.s09.driver.05" && r.refusedExtra ? "m03.s09.driver.09" : line;
};
type Pair = { en: string; vi: string };
// V6 explicitly requests no references to a *repeat* scam on the first incident.
// These are subtitle-only: never play a recording that contradicts the player's history.
const firstIncident: Partial<Record<Line, Pair>> = {
  "m03.s09.driver.09": { en: "So, heading back to your boarding house?", vi: "Thế chú về chỗ trọ à?" },
  "m03.s09.driver.11": { en: "Why not ride with me?", vi: "Sao thế, ngại đi xe anh à?" },
  "m03.s09.alex.13": { en: "What? That's not what we agreed on earlier.", vi: "Ủa, hồi nãy mình nói khác mà anh?" },
  "m03.s09.alex.16": { en: "But you said forty thousand! I asked you beforehand.", vi: "Nhưng hồi nãy anh nói bốn chục mà? Em hỏi anh đàng hoàng rồi mà?" },
};
export function returnSpeech(r: ReturnRide) {
  const line = returnLine(r);
  if (!line) return null;
  const alternate = line === "m03.s09.driver.07" && r.tookRide
    ? { en: "Hey, I gave you a ride yesterday! Back this way again?", vi: "Ơ, chú hôm qua đi xe anh đây mà! Hôm nay lại sang bên này à?" }
    : !r.overcharged && !r.refusedExtra && firstIncident[line];
  return { line, voice: alternate ? null : line, text: alternate || mission03V6Lines[line] };
}

export const replyLabels: Record<Choice, Pair> = {
  continue: { vi: "Nán lại nghe", en: "Hear him out" },
  ask: { vi: "Nhờ chở về trọ", en: "Ask for a ride home" },
  walk: { vi: "Tự về", en: "Go on my own" },
  bus: { vi: "Tìm chuyến buýt", en: "Look for a bus" },
  board: { vi: "Lên xe · 40.000đ", en: "Get on · 40,000₫" },
  pay: { vi: "Trả 100.000đ", en: "Pay 100,000₫" },
  insist: { vi: "Chỉ trả 40.000đ", en: "Only pay 40,000₫" },
  neighbor: { vi: "Nhờ chú hàng xóm hỗ trợ", en: "Ask the neighbor for help" },
};

export function returnChoices(r: ReturnRide, cash: number): Choice[] {
  if (r.index !== lines[r.scene].length - 1) return [];
  switch (r.scene) {
    case "repeat": return ["continue", "walk"];
    case "silence":
    case "first": return ["ask", "walk", "bus"];
    case "offer": return cash >= QUOTED_FARE ? ["board", "walk"] : ["walk"];
    case "dispute": return cash >= DEMANDED_FARE ? ["pay", "insist", "neighbor"] : ["insist", "neighbor"];
    default: return [];
  }
}

export function progressReturn(story: MainStory, action: ReturnAction, cash: number, tookRide: boolean, overcharged: boolean, refusedExtra = false): MainStory | null {
  const r = story.returnRide;
  if (action.step === "meet") {
    if (story.phase !== "leavingMarket" || r) return null;
    return { ...story, phase: "returning", line: null,
      returnRide: { scene: overcharged || refusedExtra ? "repeat" : "first", index: 0, leg: 0, tookRide, overcharged, refusedExtra } };
  }
  if (!r || story.phase !== "returning") return null;
  const advance = (scene: Scene, patch?: Partial<ReturnRide>): MainStory => ({
    ...story, phase: scene === "done" ? "backHome" : "returning", returnRide: { ...r, scene, index: 0, ...patch },
  });
  if (action.step === "pass") {
    return r.scene === "riding" && action.leg === r.leg + 1 && action.leg <= 5
      ? advance("riding", { index: r.index, leg: action.leg }) : null;
  }
  const current = returnLine(r);
  if (action.step === "arrive") return r.scene === "riding" && !current && r.leg === 5 ? advance("dispute") : null;
  if (action.step !== "heard" || !current || action.line !== current) return null;
  const choices = returnChoices(r, cash);
  if (choices.length) {
    const reply = choices.find(id => id === action.reply);
    if (!reply) return null;
    switch (reply) {
      case "continue": return advance("silence");
      case "walk":
      case "bus": return advance("declined", { route: reply });
      // Both wrong-stop paths already asked about yesterday's destination in line 05 or 09.
      case "ask": return advance("offer", { index: r.overcharged || r.refusedExtra ? 1 : 0 });
      case "board": return advance("riding", { route: "cub" });
      default: return advance(reply, { resolution: reply });
    }
  }
  if (action.reply !== undefined) return null;
  // Payment happens at the handoff in the script, never when entering the scene or boarding.
  const handoff = current === "m03.s09.alex.17" || current === "m03.s09.alex.19" || current === "m03.s09.driver.25";
  if (handoff) {
    const farePaid = r.resolution === "pay" ? DEMANDED_FARE : QUOTED_FARE;
    if (r.farePaid || cash < farePaid) return null;
    return advance(r.scene, { index: r.index + 1, farePaid });
  }
  const index = r.index + 1;
  if (index < lines[r.scene].length || r.scene === "riding") return advance(r.scene, { index });
  if (r.scene === "declined" || r.scene === "ending") return advance("done");
  return r.farePaid ? advance("ending") : null;
}
