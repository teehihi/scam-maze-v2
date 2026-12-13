import { useLayoutEffect, useState, type ReactNode } from "react";
import { ArrowLeft, CalendarDays, CircleAlert, MessageCircle, Phone, PhoneCall, PhoneOff } from "lucide-react";
import { CALL_GLASS_BACKGROUND } from "../phone/calls/callAppearance";
import { useDesktopNav } from "./desktop/desktopNav";
import { RentalPhoto } from "./RentalPhoto";
import type { GameLocale } from "@scammaze/shared-types";
import type { DeviceItemView } from "../../../game/narrative/device";
import type { MainStory, MainStoryAction } from "../../../game/narrative/chapter1/mission03";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { RENT_MEETING_MINUTE, meetingCall } from "../../../game/narrative/chapter1/rentalMeeting";
import { ChatThread } from "../phone/messages/ChatThread";
import { useV6Line } from "./useV6Line";
import { depositCanOpenBank, depositLine, RENT_DEPOSIT_ACCOUNT } from "../../../game/narrative/chapter1/rentalDeposit";
import { RentalDepositPanel } from "./RentalDepositPanel";
import "../phone/messages/messages.css";
import "./RentalSearch.css";

export interface RentalProps {
  story: MainStory;
  locale: GameLocale;
  send: (action: MainStoryAction) => MainStory | undefined;
  atGate: boolean;
  minute: number;
  sound: boolean;
  gain?: number;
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
      : (vi ? "Anh ơi, em vẫn đang đợi nè. Anh tới chưa anh?" : "Hi, I'm still waiting. Are you here yet?") });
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

type CallProps = RentalProps & { close?: ReactNode; onCallActiveChange?: (active: boolean) => void };

function MeetingCall({ story, send, locale, sound, gain, paused, close, onCallActiveChange }: CallProps) {
  const vi = locale === "vi";
  const cursor = story.rentCallIndex ?? 0;
  const depositId = depositLine(story.deposit);
  const id = depositId ?? meetingCall[cursor];
  const text = mission03V6Lines[id][locale];
  const sequence = story.deposit?.sequence;
  const disconnected = sequence === "paid" || sequence === "final" ||
    (sequence === "late" && id !== "m03.s07.alex.08");
  const label = vi ? "Người cho thuê" : "Prospective landlord";
  const speaker = id.includes(".alex.") ? "Alex" : id.includes(".operator.") ? (vi ? "Tổng đài" : "Operator") : label;
  // Reserve the existing phone channel across subtitle-only lines and the
  // one-second breath between turns, not just when an MP3 happens to play.
  useLayoutEffect(() => {
    onCallActiveChange?.(true);
    return () => onCallActiveChange?.(false);
  }, [onCallActiveChange]);
  const fallback = useV6Line(id, locale, sound ? gain ?? 1 : 0, paused, () => send(depositId
    ? { type: "STORY_DEPOSIT", step: "heard", line: depositId }
    : { type: "STORY_RENT", step: "heard", cursor }));
  return <section className="rental-call flex min-h-0 flex-1 flex-col overflow-y-auto p-4 text-center text-white" data-touch
    data-testid="rental-call" data-line={id} style={{ background: CALL_GLASS_BACKGROUND }}>
    <div className="flex items-center justify-between gap-2">
      {disconnected ? <small className="flex items-center gap-1.5 text-rose-200">
        <PhoneOff size={15} aria-hidden />{vi ? "Không thể kết nối" : "Unable to connect"}
      </small> : <small className="flex items-center gap-1.5 text-emerald-200">
        <PhoneCall size={15} aria-hidden />{vi ? "Đang gọi" : "In call"} · Bình Tây
      </small>}{close}
    </div>
    <div className="rental-profile my-auto py-4">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-white/20 text-2xl font-semibold" aria-hidden>{label[0]}</div>
      <h3 className="mt-2 text-lg font-semibold">{label}</h3>
    </div>
    <div role="status" aria-atomic="true" className="rounded-2xl bg-black/40 p-3 text-left">
      <strong className="text-xs text-emerald-200">{speaker}</strong>
      <p className="my-1 text-base leading-snug">{text}</p>
      {fallback && <small className="text-slate-300">{vi ? "Chỉ phụ đề" : "Subtitles only"}</small>}
    </div>
  </section>;
}

function Appointment({locale, phone, atGate, minute, send}: RentalProps & { phone?:boolean }) {
  const vi = locale === "vi";
  const nav = useDesktopNav();
  const ready = phone && atGate && minute >= RENT_MEETING_MINUTE;
  const when = vi ? "Chợ Bình Tây · Thứ Năm 16:00" : "Binh Tay Market · Thu 4 PM";
  if (ready) return <button type="button" className="flex shrink-0 items-center justify-center gap-2 bg-emerald-700 p-3 text-sm font-medium"
    onClick={() => send({ type: "STORY_RENT", step: "dial", cursor: 0 })}>
    <Phone size={16} aria-hidden />{vi ? "Gọi người cho thuê" : "Call landlord"}
  </button>;
  return <footer className="shrink-0 bg-slate-900 p-2 text-center text-sm">
    <strong className="flex items-center justify-center gap-2"><CalendarDays size={16} aria-hidden />{when}</strong>
    <p className="mt-1 text-xs text-slate-300">{phone
      ? !atGate ? (vi ? "Đến cổng chợ để gọi." : "Go to the market entrance to call.")
        : (vi ? "Đã đến cổng chợ. Chưa tới giờ hẹn." : "At the gate. It’s not time to call yet.")
      : (vi ? "Đến cổng chợ, mở Tin nhắn trên điện thoại để gọi." : "Call from Messages on your phone at the gate.")}</p>
    {!phone && nav && <button type="button" onClick={() => nav.openApp("thesis")}
      className="mx-auto mt-2 flex items-center gap-1 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold">
      <ArrowLeft size={14} aria-hidden />{vi ? "Tiếp tục khóa luận" : "Continue thesis"}
    </button>}
  </footer>;
}

export function RentalThread(props: CallProps & { back: () => void; phone?: boolean; replyHost?: HTMLDivElement | null; onOpenDepositBank?: () => void }) {
  const { story, locale, send, phone } = props;
  if ((story.phase === "calling" || story.deposit?.phase === "call") && phone) return <MeetingCall {...props} />;
  const d = story.deposit;
  // A transfer succeeds independently of its confirmation message. Only
  // reveal the failed confirmation after Alex calls back and cannot connect.
  const failed = d?.messageAt != null && (d.paidAt == null || d.unavailableAt != null);
  return <RentalPhoto locale={locale} second>{(photo, expanded) => <div className="rental-thread flex min-h-0 flex-1 flex-col bg-black text-white">
    <ChatThread item={rentalChat(story, locale)} onBack={props.back} closeControl={props.close} replyHost={expanded ? null : props.replyHost}
      textOnly attachment={key => key === "maskbook.1.1" ? photo : key === "maskbook.deposit" && phone ? (
        <div className="mt-2 space-y-1">
          <p className="text-xs">{locale === "vi" ? "Người cho thuê · Ngân hàng mô phỏng" : "Prospective landlord · Simulated bank"}</p>
          <p className="text-xs tabular-nums">{RENT_DEPOSIT_ACCOUNT}</p>
          {props.onOpenDepositBank && (d?.paidAt != null || depositCanOpenBank(d, props.minute)) &&
            <button type="button" className="messages-inline-link" onClick={props.onOpenDepositBank}>
              {d?.paidAt != null ? (locale === "vi" ? "Xem biên nhận" : "View receipt")
                : (locale === "vi" ? "Mở Ngân hàng để chuyển khoản" : "Open Bank to transfer")}
            </button>}
        </div>
      ) : key === "maskbook.confirm" && failed ?
        <small role="status" className="mt-1 flex items-center gap-1 font-semibold">
          <CircleAlert size={14} aria-hidden />{locale === "vi" ? "Không gửi được" : "Not delivered"}
        </small> : null}
      onUseItem={(_, n) => send({ type: "STORY_RENT", step: "reply", cursor: Number(n) })} />
    {story.phase === "appointment" && <Appointment {...props} />}
    {story.phase === "waiting" && phone && <RentalDepositPanel {...props} />}
  </div>}</RentalPhoto>;
}

export function Maskbook(props: RentalProps) {
  const [chat, setChat] = useState(false);
  const vi = props.locale === "vi";
  return <div className="flex h-full min-h-0 flex-col bg-slate-100 text-slate-900">
    {chat ? <RentalThread {...props} back={() => setChat(false)} /> :
      <RentalPhoto locale={props.locale}>{photo => <section className="min-h-0 flex-1 overflow-y-auto" data-touch>
        <header className="border-b border-slate-200 bg-white px-5 py-2">
          <h2 className="text-xl font-extrabold tracking-tight text-blue-700">Maskbook</h2>
        </header>
        <article className="mx-auto my-3 w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-sm">
          <div className="flex items-center gap-3 px-4 pt-4">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-800">CL</span>
            <strong>{vi ? "Nhà trọ sinh viên – Chợ Lớn" : "Student rooms for rent — Cho Lon"}</strong>
          </div>
          <p className="my-3 px-4 leading-relaxed">{vi ? "Phòng mới dọn, sạch sẽ, có máy lạnh, WC riêng, giờ giấc tự do. Ưu tiên sinh viên, người đi làm. Còn vài phòng, ai cần thì inbox mình nha." : "Newly cleaned, air conditioning, private bathroom, no curfew. Students and working tenants welcome. A few rooms left; message me if interested."}</p>
          {photo}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-4">
            <strong className="text-base">{vi ? "1.000.000đ/tháng" : "VND 1,000,000/month"}</strong>
            <button type="button" className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800" onClick={() => setChat(true)}>
              <MessageCircle size={16} aria-hidden />{vi ? "Nhắn tin" : "Message"}
            </button>
          </div>
        </article>
        <aside className="mx-auto mb-3 w-full max-w-xl px-4 text-xs leading-relaxed text-slate-600">
          {vi ? "Phòng tương đương ở Chợ Lớn thường có giá 3–4 triệu đồng/tháng." : "Comparable rooms in Cho Lon usually cost VND 3–4 million a month."}
        </aside>
      </section>}</RentalPhoto>}
  </div>;
}
