import { mission02VoiceUrl, mission03VoiceSeconds } from "../features/chapter1/voice/mission02Voice";
import { subtitleReadMs } from "../features/chapter1/room/streetBeat";
import { landlordTrackId } from "../features/testbus/openworld/simulation/landlordVisemes";
import { progressMainStory, type MainStory } from "../game/narrative/chapter1/mission03";
import { mission03V6Lines, type Mission03V6LineId } from "../game/narrative/chapter1/mission03V6Lines";

export const branches = {
  extend: "03 · Xin ở thêm vài bữa",
  tonight: "03 · Tối nay kiếm thử",
  later: "03 · Báo lại sau",
  paid: "10 · Đã chuyển cọc",
  unpaid: "10 · Chưa chuyển cọc",
} as const;
export type Branch = keyof typeof branches;

export const modes = ["story","face","listen","phone","call","ledger","coffee","keys"] as const;
export type Mode = typeof modes[number];

export const byStore = (branch: Branch) => branch === "paid" || branch === "unpaid";

/** Use the same branch guard and turn progression as the game, never a second playlist. */
export function readThrough(branch: Branch, locale: "vi" | "en") {
  const initial: MainStory = {
    asked: [], metres: 0, line: null, phase: byStore(branch) ? "backHome" : "home",
    deposit: branch === "paid" ? { phase: "unreachable", paidAt: 1 } : undefined,
  };
  let story = progressMainStory(initial, {type:"STORY_ARRIVE", place:"courtyard"});
  const takes = [];
  const seen = new Set<string>();
  while (story?.line) {
    const id = story.line;
    if (seen.has(id) || !Object.hasOwn(mission03V6Lines,id)) throw Error("Câu thoại không hợp lệ: " + id);
    seen.add(id);
    const text = mission03V6Lines[id as Mission03V6LineId][locale];
    const url = mission02VoiceUrl(id,locale,false);
    const track = landlordTrackId(id,url ?? undefined);
    if (id.includes(".landlord.") && !track) throw Error("Thiếu khẩu hình: " + id);
    takes.push({ id, text, url, track, speaker: track ? "Tuấn" : "Alex",
      duration: mission03VoiceSeconds(id,locale) ?? subtitleReadMs(text)/1000 });
    const action = { type:"STORY_TURN", line:id } as const;
    story = progressMainStory(story, action) ?? progressMainStory(story,{ ...action, reply: branch });
  }
  if (!story || !takes.length) throw Error("Nhánh thoại bị ngắt: " + branch);
  return takes;
}

export type Take = ReturnType<typeof readThrough>[number];
