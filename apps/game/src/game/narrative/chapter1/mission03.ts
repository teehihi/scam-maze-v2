import { chapter1Names } from "./characterNames";
import { mission03V6Lines, type Mission03V6LineId } from "./mission03V6Lines";
import { mission03Lines, type Mission03LineId } from "./mission03Lines";
import type { LocalizedPair, StoryNpcDialogueTurn, StoryNpcReplyOption } from "./storyCast";

// Script V4. The conditional callout is played by the walking guide, never in the linear sequence.
const welcome = ["m02.s00.coba.01", "m02.s00.alex.01", "m02.s00.coba.02"] as const;
const questions = [
  {
    id: "coba_transfer_check", legacyId: "ask-transfer", label: { en: "Checking bank transfers", vi: "Kiểm tra tiền chuyển khoản" },
    lines: ["m02.s00.alex.02", "m02.s00.coba.03", "m02.s00.alex.03", "m02.s00.coba.04"],
  },
  {
    id: "coba_process", legacyId: "ask-process", label: { en: "Handing over goods", vi: "Quy trình giao hàng" },
    lines: ["m02.s00.alex.04", "m02.s00.coba.05", "m02.s00.alex.05", "m02.s00.coba.06"],
  },
  {
    id: "coba_exception", legacyId: "ask-exception", label: { en: "Unusual transactions", vi: "Giao dịch bất thường" },
    lines: ["m02.s00.alex.06", "m02.s00.coba.07", "m02.s00.alex.07", "m02.s00.coba.08"],
  },
] as const;
const wrapUp = ["m02.s00.coba.09", "m02.s00.alex.08"] as const;
const invitation = [
  "m02.s01.coba.01", "m02.s01.alex.01", "m02.s01.coba.02", "m02.s01.alex.02", "m02.s01.coba.03",
] as const;
const delivery = [
  "m02.s02.fish_vendor.01", "m02.s02.coba.01", "m02.s02.fish_vendor.02", "m02.s02.coba.02",
  "m02.s02.fish_vendor.03", "m02.s02.alex.01", "m02.s02.fish_vendor.04", "m02.s02.alex.02",
  "m02.s02.fish_vendor.05", "m02.s02.delivery.01", "m02.s02.fish_vendor.06", "m02.s02.alex.03",
  "m02.s02.fish_vendor.07", "m02.s02.coba.03", "m02.s02.alex.04", "m02.s02.coba.04",
] as const;
const courtyard = [
  "m03.s03.landlord.01", "m03.s03.alex.01", "m03.s03.landlord.02", "m03.s03.alex.02",
  "m03.s03.landlord.03", "m03.s03.alex.03", "m03.s03.landlord.04",
] as const;
const choices = [
  {
    id: "extend", label: { en: "Ask for a few extra days", vi: "Xin ở thêm vài bữa" },
    lines: ["m03.s03.alex.04", "m03.s03.landlord.05"],
  },
  {
    id: "tonight", label: { en: "Look online tonight", vi: "Tối nay kiếm thử" },
    lines: ["m03.s03.alex.05", "m03.s03.landlord.06"],
  },
  {
    id: "later", label: { en: "Decide later", vi: "Báo lại sau" },
    lines: ["m03.s03.alex.06", "m03.s03.landlord.06"],
  },
] as const;

type ReturnLineId = Extract<Mission03V6LineId, `m03.s10.${string}`>;
const returnStart = ["m03.s10.landlord.01", "m03.s10.alex.01", "m03.s10.landlord.02"] as const;
const returnPaid = [
  "m03.s10.alex.02", "m03.s10.landlord.03", "m03.s10.landlord.04", "m03.s10.alex.03",
  "m03.s10.landlord.05", "m03.s10.landlord.06", "m03.s10.landlord.07", "m03.s10.alex.04",
  "m03.s10.landlord.08", "m03.s10.alex.05", "m03.s10.landlord.09", "m03.s10.alex.06", "m03.s10.landlord.10",
] as const;
const returnUnpaid = [
  "m03.s10.alex.07", "m03.s10.landlord.11", "m03.s10.alex.08",
  "m03.s10.landlord.12", "m03.s10.alex.09", "m03.s10.landlord.13",
] as const;
const returnLines = (story: MainStory): readonly ReturnLineId[] => [
  ...returnStart, ...(story.deposit?.paidAt !== undefined ? returnPaid : returnUnpaid),
];
const isReturnLine = (id: string): id is ReturnLineId => id.startsWith("m03.s10.") && Object.hasOwn(mission03V6Lines, id);

type Topic = typeof questions[number]["id"];
export interface MainStory {
  phase: "interview" | "invitation" | "guide" | "fish" | "home" | "tuan" | "upstairs" | "room" | "listing" | "appointment" | "calling" | "waiting" | "backHome" | "returnTuan" | "returnUpstairs" | "deadline" | "leavingMarket" | "returning";
  riceTalk?: import("./riceVendor").RiceTalk;
  returnRide?: import("./returnRide").ReturnRide;
  rentalCalls?: readonly import("./rentalCalls").RentalCallEntry[];
  notesCompiledAt?: number;
  rentReplies?: readonly number[];
  rentCallIndex?: number;
  waitStartedAt?: number;
  deposit?: import("./rentalDeposit").Deposit;
  rentSms?: import("./rentalMeeting").RentSms;
  line: Mission03LineId | ReturnLineId | null;
  asked: readonly Topic[];
  choice?: typeof choices[number]["id"];
  metres: number;
}

export type MainStoryAction =
  | import("./rentalMeeting").RentAction
  | import("./rentalDeposit").DepositAction
  | { type: "STORY_TURN"; line: string; reply?: string }
  | { type: "STORY_WALK"; metres: number }
  | { type: "STORY_ARRIVE"; place: "fish" | "courtyard" | "room" };

export function startInterview(): MainStory {
  return { phase: "interview", line: welcome[0], asked: [], metres: 0 };
}

/**
 * The old interview.coba log stopped after a single question. Its one earned
 * evidence point and the selected topic survive, and the next unseen scene
 * is the invitation. Never apply this shortcut to a V4 conversation in progress.
 */
export function legacyInterview(story: MainStory, actionId: string): MainStory | null {
  if (story.phase !== "interview" || story.line !== welcome[0]) return null;
  const topic = questions.find(q => actionId === q.legacyId);
  return topic ? { ...story, phase: "invitation", line: invitation[0], asked: [topic.id] } : null;
}

function options(story: MainStory) {
  if (story.line === courtyard.at(-1)) return choices;
  if (story.line === welcome.at(-1) || questions.some(q => story.line === q.lines.at(-1))) {
    return questions.filter(q => !story.asked.includes(q.id));
  }
  return [];
}

/** Only the current line can be acknowledged. A late audio callback cannot skip a later turn. */
export function progressMainStory(story: MainStory, action: MainStoryAction): MainStory | null {
  if (action.type === "STORY_RENT" || action.type === "STORY_DEPOSIT") return null; // Requires the chapter clock.
  if (action.type === "STORY_WALK") {
    return story.phase === "guide" && action.metres > story.metres ? { ...story, metres: action.metres } : null;
  }
  if (action.type === "STORY_ARRIVE") {
    if (action.place === "fish" && story.phase === "guide") return { ...story, phase: "fish", line: delivery[0] };
    if (action.place === "courtyard" && story.phase === "home") return { ...story, phase: "tuan", line: courtyard[0] };
    if (action.place === "courtyard" && story.phase === "backHome") return { ...story, phase: "returnTuan", line: returnStart[0] };
    if (action.place === "room" && story.phase === "returnUpstairs") return { ...story, phase: "deadline", line: null };
    if (action.place === "room" && story.phase === "upstairs") return { ...story, phase: "room" };
    return null;
  }
  if (!story.line || story.line !== action.line) return null;
  if (story.phase === "returnTuan") {
    if (action.reply !== undefined || !isReturnLine(story.line)) return null;
    const lines = returnLines(story);
    const index = lines.indexOf(story.line);
    if (index < 0) return null;
    const next = lines[index + 1];
    return next ? { ...story, line: next } : { ...story, phase: "returnUpstairs", line: null };
  }
  if (isReturnLine(story.line)) return null;
  const available = options(story);
  if (available.length || action.reply !== undefined) {
    const reply = available.find(q => q.id === action.reply);
    if (!reply) return null;
    const topic = questions.find(q => q.id === reply.id);
    if (topic) return { ...story, asked: [...story.asked, topic.id], line: topic.lines[0] };
    const choice = choices.find(c => c.id === reply.id);
    return choice ? { ...story, choice: choice.id, line: choice.lines[0] } : null;
  }
  const sequences: readonly (readonly Mission03LineId[])[] = [
    welcome, ...questions.map(q => q.lines), wrapUp, invitation, delivery, courtyard, ...choices.map(c => c.lines),
  ];
  for (const sequence of sequences) {
    const index = sequence.indexOf(story.line);
    if (index < 0) continue;
    const next = sequence[index + 1];
    if (next) return { ...story, line: next };
    if (sequence === wrapUp) return { ...story, phase: "invitation", line: invitation[0] };
    if (sequence === invitation) return { ...story, phase: "guide", line: null };
    if (sequence === delivery) return { ...story, phase: "home", line: null };
    if (story.phase === "tuan" && story.choice) return { ...story, phase: "upstairs", line: null };
    if (story.phase === "interview" && story.asked.length === 3) return { ...story, line: wrapUp[0] };
  }
  return null;
}

const speakers: Record<string, LocalizedPair> = {
  alex: { en: "Alex", vi: "Alex" },
  coba: { en: "Auntie Ba", vi: "Cô Ba" },
  delivery: { en: "Delivery worker", vi: "Người giao hàng" },
  fish_vendor: chapter1Names.fishVendor,
  landlord: { en: "Tuan", vi: "Anh Tuấn" },
};

// Alex's own short notes, not new spoken lines. The two existing devices share
// this projection of the replayable interview; no new save cursor or evidence.
export interface MarketNote {
  id: Topic | "fish_delivery";
  title: LocalizedPair;
  body: LocalizedPair;
}
const notes: Record<MarketNote["id"], Omit<MarketNote, "id">> = {
  coba_transfer_check: {
    title: { en: "Checking a transfer", vi: "Kiểm tra chuyển khoản" },
    body: {
      en: "Auntie Ba checks her banking app for the incoming payment, the sender and the amount. A screenshot alone isn’t enough.",
      vi: "Cô Ba mở ứng dụng ngân hàng, coi tiền vào, tên người chuyển và số tiền. Không chỉ nhìn ảnh khách đưa.",
    },
  },
  coba_process: {
    title: { en: "When a payment is late", vi: "Khi tiền về chậm" },
    body: {
      en: "Auntie Ba sets the goods aside and asks the customer to wait. She hands them over once the money comes in.",
      vi: "Cô Ba để hàng lại, nhờ khách đợi. Tiền vào rồi cô mới giao hàng.",
    },
  },
  coba_exception: {
    title: { en: "Missing payment", vi: "Không thấy tiền vào" },
    body: {
      en: "Auntie Ba asks the buyer to check the account, then calls the bank. If they pay cash instead, she keeps their number to return a late transfer.",
      vi: "Cô Ba nhờ khách coi có chuyển nhầm không, rồi hỏi ngân hàng. Nếu khách trả tiền mặt, cô ghi số điện thoại để hoàn lại nếu tiền về sau.",
    },
  },
  fish_delivery: {
    title: { en: "Fish stall · Deliveries", vi: "Sạp cá · Nhập hàng" },
    body: {
      en: "The seller checks the fish against the delivery slip. She pays regular suppliers at day’s end or every few days. With a new supplier, she checks the goods before paying.",
      vi: "Cô bán cá đối chiếu số cá với phiếu giao hàng. Mối quen thì cuối ngày chuyển tiền hoặc gom vài bữa trả một lần. Mối mới phải coi kỹ hàng rồi mới trả.",
    },
  },
};

export function marketNotes(story: MainStory | undefined, interviewCompleted: boolean): MarketNote[] {
  if (!story) return [];
  // Picking a question puts it in 'asked' BEFORE the first word of its answer.
  // Wait for the accepted transition out of that topic, not the audio callback.
  const pending = questions.find(q => q.lines.some(line => line === story.line));
  const earned: MarketNote[] = story.asked.filter(id => id !== pending?.id).map(id => ({ id, ...notes[id] }));
  // The V6 phone note comes after the seller acknowledges the supplier, not
  // when Alex first sees the crate. Keep it when the player leaves the market.
  const afterReceipt = story.phase === "fish" &&
    delivery.slice(delivery.indexOf("m02.s02.alex.03")).some(line => line === story.line);
  if (afterReceipt || interviewCompleted) earned.push({ id: "fish_delivery", ...notes.fish_delivery });
  return earned;
}

function noteCue(story: MainStory): LocalizedPair | undefined {
  if (story.line !== wrapUp[0] && story.line !== "m02.s02.alex.03" &&
      !questions.some(q => q.lines[0] === story.line)) return;
  const latest = marketNotes(story, false).at(-1);
  if (!latest) return;
  return {
    en: `Noted in Files › Thesis: ${latest.title.en}`,
    vi: `Đã ghi vào Tệp › Khóa luận: ${latest.title.vi}`,
  };
}

/** The interaction owner remains Cô Ba at the fish stall, even when the worker speaks. */
export function storyTurn(story: MainStory): StoryNpcDialogueTurn {
  const id = story.line ?? (story.phase === "backHome" ? returnStart[0] : story.phase === "home" ? courtyard[0] : welcome[0]);
  const text = isReturnLine(id) ? mission03V6Lines[id] : mission03Lines[id];
  const landlord = id.startsWith("m03.");
  const speaker = speakers[id.split(".")[2]];
  const replies = options(story).map<StoryNpcReplyOption>(({ id, label, lines }) => ({
    id, label, tone: "inquire", nextMood: "calm", response: mission03Lines[lines[0]],
  }));
  return {
    npcId: landlord ? "landlord_q10" : "interviewee_q5",
    speaker, role: landlord ? { en: "462/14", vi: "462/14" } : { en: "Binh Tay Market", vi: "Chợ Bình Tây" },
    missionBadge: landlord ? "M03 · A PLACE TO CALL HOME" : "M02 · THE RIDE",
    mood: "calm", openingVoiceId: id, lines: [text], replies,
    ambientBark: text, hookNote: noteCue(story),
  };
}
