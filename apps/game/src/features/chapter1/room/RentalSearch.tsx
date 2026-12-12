import { useEffect, useRef, useState, type ReactNode } from "react";
import type { GameLocale } from "@scammaze/shared-types";
import type { DeviceItemView } from "../../../game/narrative/device";
import type { MainStory, MainStoryAction } from "../../../game/narrative/chapter1/mission03";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { RENT_MEETING_MINUTE, meetingCall } from "../../../game/narrative/chapter1/rentalMeeting";
import { ChatThread } from "../phone/messages/ChatThread";
import { lineVoiceKey, playLineVoice, stopLineVoice } from "../device/lineVoice";
import { mission02VoiceUrl } from "../voice/mission02Voice";
import { streetBeat, STREET_BEAT_MS, subtitleReadMs } from "./streetBeat";
import { depositLine } from "../../../game/narrative/chapter1/rentalDeposit";
import { RentalDepositPanel } from "./RentalDepositPanel";
import "../phone/messages/messages.css";

export interface RentalProps {
  story: MainStory;
  locale: GameLocale;
  send: (action: MainStoryAction) => MainStory | undefined;
  atGate: boolean;
  minute: number;
  sound: boolean;
  paused: boolean;
  balance?: number;
  reserved?: number;
}

// Scene 04 is text only. One player send per row, with no fabricated voice.
const lines = {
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

export function rentalChat(story: MainStory, locale: GameLocale): DeviceItemView {
  const sent = story.rentReplies ?? [];
  const draft = lines[locale][sent.length]?.[0];
  const d = story.deposit;
  const vi = locale === "vi";
  const extra: DeviceItemView["conversation"] = [];
  if (d?.requestAt != null) extra.push({ key: "maskbook.deposit", speaker: "other", atMinute: d.requestAt,
    text: vi ? "Đặt cọc 2 tháng tiền phòng · 2.000.000 ₫" : "Two months’ rent deposit · VND 2,000,000" });
  if (d?.messageAt != null) extra.push({ key: "maskbook.confirm", speaker: "alex", atMinute: d.messageAt,
    text: d.paidAt != null ? (vi ? "Xác nhận chuyển khoản · 2.000.000 ₫" : "Transfer confirmation · VND 2,000,000")
      : (vi ? "Anh ơi, em vẫn đang đợi nè. Anh tới chưa anh? · Không gửi được" : "Hi, I'm still waiting. Are you here yet? · Not delivered") });
  return {
    id: "maskbook.renter", app: "messages", title: locale === "vi" ? "Người cho thuê" : "Prospective landlord",
    from: null, detail: null, body: locale === "vi" ? "Nhà trọ sinh viên – Chợ Lớn · 1.000.000đ/tháng" : "Student rooms for rent — Cho Lon · VND 1,000,000/month",
    folder: null, arrivedAtMinute: sent[0] ?? story.notesCompiledAt ?? 0, read: true, tracksUnread: false,
    startsAtMinute: null, endsAtMinute: null, amount: null, figures: null,
    actions: draft ? [{ id: String(sent.length), label: draft, draftText: draft, timeCostMinutes: 0, cashCost: 0, available: true, blocked: null, placesCall: false, speaks: true }] : [],
    conversation: [...sent.flatMap((atMinute, i) => lines[locale][i].map((text, j) => ({
      key: "maskbook." + i + "." + j, speaker: j ? "other" as const : "alex" as const, text, atMinute,
    }))), ...extra],
  };
}

function RoomPhoto({ second = false }: { second?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <div className="relative mx-auto w-full max-w-56 overflow-hidden rounded-lg" style={{ aspectRatio: "3 / 4" }}>
    <img alt="Studio · Chợ Lớn" src="/assets/chapter1/maskbook/studio-views.webp" onError={() => setFailed(true)}
      style={{ width: "200%", maxWidth: "none", height: "100%", transform: second ? "translateX(-50%)" : undefined }} />
  </div>;
}

export function RentalNotes({ locale, send }: Pick<RentalProps, "locale" | "send">) {
  const vi = locale === "vi";
  return <section className="shrink-0 bg-blue-50 p-3 text-sm text-slate-900">
    <strong>3.3 · {vi ? "Phỏng vấn Cô Ba" : "Interview with Cô Ba"}</strong>
    <p>{vi ? "Đối chiếu tiền vào tài khoản trước khi giao hàng, không chỉ dựa vào ảnh chuyển khoản." : "Check the account for the incoming payment before handing over goods, not just the transfer screenshot."}</p>
    <button type="button" className="mt-1 rounded-md bg-blue-700 px-3 py-1 text-white" onClick={() => send({ type: "STORY_RENT", step: "notes", cursor: 0 })}>
      {vi ? "Tổng hợp vào khóa luận" : "Compile thesis notes"}
    </button>
  </section>;
}

function MeetingCall({ story, send, locale, sound, paused }: RentalProps) {
  const cursor = story.rentCallIndex ?? 0;
  const depositId = depositLine(story.deposit);
  const id = depositId ?? meetingCall[cursor];
  const text = mission03V6Lines[id][locale];
  const dispatch = useRef(send);
  dispatch.current = send;
  const beat = useRef<ReturnType<typeof streetBeat> | null>(null);
  const latestPause = useRef(paused);
  latestPause.current = paused;
  const [fallback, setFallback] = useState(false);
  useEffect(() => { beat.current?.hold(paused); }, [paused]);
  useEffect(() => {
    const ctrl = new AbortController();
    const key = "rental:" + id;
    const advance = (silent: boolean) => {
      if (ctrl.signal.aborted || beat.current) return;
      setFallback(silent);
      beat.current = streetBeat(STREET_BEAT_MS + (silent ? subtitleReadMs(text) : 0), latestPause.current, () => {
        if (!ctrl.signal.aborted) dispatch.current(depositId
          ? { type: "STORY_DEPOSIT", step: "heard", line: depositId }
          : { type: "STORY_RENT", step: "heard", cursor });
      });
    };
    setFallback(false);
    const url = sound && mission02VoiceUrl(id, locale);
    if (!url) advance(true);
    else void playLineVoice(key, text, locale, url, {
      synthetic: false, signal: ctrl.signal, onEnded: () => advance(false), onFailed: () => advance(true),
    }).then(result => { if (result === "none") advance(true); }, () => advance(true));
    return () => {
      ctrl.abort();
      beat.current?.dispose();
      beat.current = null;
      if (lineVoiceKey() === key) stopLineVoice();
    };
  }, [cursor, id, depositId, locale, text, sound]);
  return <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-slate-900 p-5 text-center text-white" role="status">
    <small className="text-emerald-300">{locale === "vi" ? "Đang gọi" : "In call"} · Bình Tây</small>
    <strong>{id.includes(".alex.") ? "Alex" : id.includes(".operator.") ? (locale === "vi" ? "Tổng đài" : "Operator") : locale === "vi" ? "Người cho thuê" : "Prospective landlord"}</strong>
    <p>{text}</p>
    {fallback && <small>{locale === "vi" ? "Chỉ phụ đề" : "Subtitles only"}</small>}
  </div>;
}

export function RentalThread(props: RentalProps & { back: () => void; close?: ReactNode; phone?: boolean; replyHost?: HTMLDivElement | null }) {
  const { story, locale, send, atGate, minute, phone } = props;
  const vi = locale === "vi";
  const ready = phone && atGate && minute >= RENT_MEETING_MINUTE;
  if ((story.phase === "calling" || story.deposit?.phase === "call") && phone) return <MeetingCall {...props} />;
  return <div className="flex min-h-0 flex-1 flex-col bg-black text-white">
    <ChatThread item={rentalChat(story, locale)} onBack={props.back} closeControl={props.close} replyHost={props.replyHost}
      textOnly attachment={key => key === "maskbook.1.1" ? <RoomPhoto second /> : null}
      onUseItem={(_, n) => send({ type: "STORY_RENT", step: "reply", cursor: Number(n) })} />
    {story.phase === "appointment" && <button type="button" className="shrink-0 bg-emerald-700 p-2 text-sm disabled:bg-slate-800" disabled={!ready}
      onClick={() => send({ type: "STORY_RENT", step: "dial", cursor: 0 })}>
      {ready ? (vi ? "Gọi người cho thuê" : "Call landlord") : vi ? "Chợ Bình Tây · Thứ Năm 16:00 · Điện thoại → Tin nhắn" : "Binh Tay Market · Thu 4 PM · Phone → Messages"}
    </button>}
    {story.phase === "waiting" && phone && <RentalDepositPanel {...props} />}
  </div>;
}

export function Maskbook(props: RentalProps) {
  const [chat, setChat] = useState(false);
  const vi = props.locale === "vi";
  return <div className="flex h-full min-h-0 flex-col overflow-y-auto bg-slate-100 text-slate-900">
    {chat ? <RentalThread {...props} back={() => setChat(false)} /> :
      <article className="mx-auto w-full max-w-lg rounded-xl bg-white p-4 text-sm">
        <h2 className="mb-3 text-xl font-bold text-blue-700">Maskbook</h2>
        <strong>{vi ? "Nhà trọ sinh viên – Chợ Lớn" : "Student rooms for rent — Cho Lon"}</strong>
        <p className="my-2">{vi ? "Phòng mới dọn, sạch sẽ, có máy lạnh, WC riêng, giờ giấc tự do. Ưu tiên sinh viên, người đi làm. Còn vài phòng, ai cần thì inbox mình nha." : "Newly cleaned, air conditioning, private bathroom, no curfew. Students and working tenants welcome. A few rooms left; message me if interested."}</p>
        <RoomPhoto />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <strong>{vi ? "1.000.000đ/tháng" : "VND 1,000,000/month"}</strong>
          <button type="button" className="rounded-lg bg-blue-700 px-5 py-2 text-white" onClick={() => setChat(true)}>{vi ? "Nhắn tin" : "Message"}</button>
        </div>
      </article>}
  </div>;
}
