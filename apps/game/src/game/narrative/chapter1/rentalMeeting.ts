import type { MainStory } from "./mission03";

// Elapsed minutes since Tuesday 17:00. There is no authored late-arrival failure.
export const RENT_MEETING_MINUTE = 47 * 60;
export const RENT_GATE = { x: -18.98, z: -139.48 };
export const meetingCall = [
  "m03.s05.renter.01", "m03.s05.alex.01", "m03.s05.renter.02", "m03.s05.alex.02", "m03.s05.renter.03",
] as const;
export type RentStep = "notes" | "reply" | "dial" | "heard";
// Game-only number: never dial the OS, write to the system clipboard or store
// unrecognized numbers. Formatting is immaterial when the player types it.
export const RENTAL_PHONE = "0000 160 607";
export function isRentalPhone(number: string): boolean {
  return typeof number === "string" && number.replace(/[ .()-]/g, "") === RENTAL_PHONE.replaceAll(" ", "");
}

export interface RentSms {
  copied?: boolean;
  // A missing override means the authored line (localized at display time).
  edits?: Readonly<Record<number, string>>;
  receivedAt?: Readonly<Record<number, number>>;
  pending?: number;
  unread?: number;
}

export type RentAction = { type: "STORY_RENT"; cursor: number } & (
  | { step: RentStep | "viewListing" | "copyNumber" | "receiveSms" | "readSms" }
  | { step: "sendSms"; recipient: string; text: string }
);

// Scene 04 is text only. One player send per row, with no fabricated voice.
export const rentalLines = {
  vi: [
    ["Anh ơi phòng này còn không anh?", "Còn em nha. Em tính ở mấy người?"],
    ["Dạ em ở một mình. Phòng trong hình là 1 triệu luôn hả anh?", "Đúng rồi em."],
    ["Mai em qua coi phòng được không anh?", "Được em. Chiều mai anh có việc ở chợ Bình Tây. Tầm 4 giờ em qua đó, anh xong việc rồi dẫn em đi coi."],
    ["Dạ anh."],
  ],
  en: [
    ["Hi, is this room still available?", "Yes. How many people will be staying?"],
    ["Just me. Is the room in the photo really one million a month?", "That's right."],
    ["Could I come see it tomorrow?", "Sure. I'll be at Binh Tay Market tomorrow afternoon. Come around four and I'll show you the room once I'm done."],
    ["Okay, thanks."],
  ],
} as const;

export function atMarketGate(p?: { x: number; z: number }): boolean {
  return !!p && Math.hypot(p.x - RENT_GATE.x, p.z - RENT_GATE.z) <= 12;
}

// The world bridge verifies the physical approach to the gate before issuing "dial".
// Each accepted action is replayable, including time between sending and delivery.
export function progressRental(story: MainStory, action: RentAction, now: number): MainStory | null {
  if (story.line !== null) return null;
  const { step, cursor } = action;
  if (step === "notes" && story.phase === "room" && cursor === 0) {
    return { ...story, phase: "listing", notesCompiledAt: now, rentReplies: [] };
  }
  if (story.phase === "listing" && story.rentReplies) {
    const sms = story.rentSms;
    const sent = story.rentReplies.length;
    if (step === "viewListing" && !sms && cursor === sent) return { ...story, rentSms: {} };
    if (step === "copyNumber" && !sms?.copied && cursor === sent)
      return { ...story, rentSms: { ...sms, copied: true } };
    if (step === "sendSms" && cursor === sent && sms && sms.pending == null && sms.unread == null) {
      const line = rentalLines.en[cursor];
      if (!line || !isRentalPhone(action.recipient) || typeof action.text !== "string") return null;
      const text = action.text.trim();
      if (!text || text.length > 240) return null;
      const preset = text === line[0] || text === rentalLines.vi[cursor][0];
      return {
        ...story, phase: line.length === 1 ? "appointment" : "listing",
        rentReplies: [...story.rentReplies, now],
        rentSms: { ...sms, edits: preset ? sms.edits : { ...sms.edits, [cursor]: text },
          pending: line.length === 1 ? undefined : cursor },
      };
    }
    if (step === "receiveSms" && sms && sms.pending === cursor && cursor === sent - 1) {
      return { ...story, rentSms: { ...sms, pending: undefined, unread: cursor,
        receivedAt: { ...sms.receivedAt, [cursor]: now } } };
    }
    if (step === "readSms" && sms && sms.unread === cursor && cursor === sent - 1)
      return { ...story, rentSms: { ...sms, unread: undefined } };
  }
  // Replay of old V6 saves and the Chapter Lab presets predates the composer.
  if (step === "reply" && !story.rentSms && story.phase === "listing" && cursor === story.rentReplies?.length && cursor < 4) {
    return { ...story, phase: cursor === 3 ? "appointment" : "listing", rentReplies: [...story.rentReplies, now] };
  }
  if (step === "dial" && story.phase === "appointment" && now >= RENT_MEETING_MINUTE && cursor === 0) {
    return { ...story, phase: "calling", rentCallIndex: 0 };
  }
  if (step === "heard" && story.phase === "calling" && story.rentCallIndex === cursor && meetingCall[cursor]) {
    return cursor === meetingCall.length - 1
      ? { ...story, phase: "waiting", waitStartedAt: now, rentCallIndex: undefined }
      : { ...story, rentCallIndex: cursor + 1 };
  }
  return null;
}
