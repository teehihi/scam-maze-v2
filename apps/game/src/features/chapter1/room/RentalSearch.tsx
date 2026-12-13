import { chapter1Names } from "../../../game/narrative/chapter1/characterNames";
import { useEffect, type ReactNode } from "react";
import { ArrowLeft, CalendarDays, CircleAlert, Copy, Phone } from "lucide-react";
import { RentalCall } from "../phone/calls/RentalCall";
import { useDesktopNav } from "./desktop/desktopNav";
import { RentalPhoto } from "./RentalPhoto";
import type { GameLocale } from "@scammaze/shared-types";
import type { DeviceItemView } from "../../../game/narrative/device";
import type { MainStory, MainStoryAction } from "../../../game/narrative/chapter1/mission03";
import { MessageComposer, RentalComposer } from "./RentalComposer";
import { RENT_MEETING_MINUTE, RENTAL_PHONE, rentalLines } from "../../../game/narrative/chapter1/rentalMeeting";
import { ChatThread } from "../phone/messages/ChatThread";
import { depositCanOpenBank, depositMessage, RENT_DEPOSIT_ACCOUNT } from "../../../game/narrative/chapter1/rentalDeposit";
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

export function rentalChat(story: MainStory, locale: GameLocale): DeviceItemView {
  const sent = story.rentReplies ?? [];
  const sms = story.rentSms;
  const d = story.deposit;
  const vi = locale === "vi";
  const extra: DeviceItemView["conversation"] = [];
  if (d?.requestAt != null) extra.push({ key: "maskbook.deposit", speaker: "other", atMinute: d.requestAt,
    text: vi ? "Đặt cọc 2 tháng tiền phòng · 2.000.000 ₫" : "Two months’ rent deposit · VND 2,000,000" });
  if (d?.messageAt != null) extra.push({ key: "maskbook.confirm", speaker: "alex", atMinute: d.messageAt,
    text: d.messageText ?? depositMessage(locale, d.paidAt != null) });
  return {
    id: "maskbook.renter", app: "messages", title: chapter1Names.renter[locale],
    from: null, detail: RENTAL_PHONE, body: locale === "vi" ? "Nhà trọ sinh viên – Chợ Lớn · 1.000.000đ/tháng" : "Student rooms for rent — Cho Lon · VND 1,000,000/month",
    folder: null, arrivedAtMinute: sent[0] ?? story.notesCompiledAt ?? 0, read: sms?.unread == null, tracksUnread: true,
    startsAtMinute: null, endsAtMinute: null, amount: null, figures: null,
    actions: [],
    conversation: [...sent.flatMap((atMinute, i) => {
      const [alex, reply] = rentalLines[locale][i];
      const outgoing = { key: "maskbook." + i + ".0", speaker: "alex" as const, text: sms?.edits?.[i] ?? alex, atMinute };
      if (!reply || sms?.pending === i) return [outgoing];
      return [outgoing, { key: "maskbook." + i + ".1", speaker: "other" as const, text: reply,
        atMinute: sms?.receivedAt?.[i] ?? atMinute }];
    }), ...extra],
  };
}

type CallProps = RentalProps & { close?: ReactNode; onCallActiveChange?: (active: boolean) => void };

function Appointment({locale, phone, atGate, minute, send}: RentalProps & { phone?:boolean }) {
  const vi = locale === "vi";
  const nav = useDesktopNav();
  const ready = phone && atGate && minute >= RENT_MEETING_MINUTE;
  const when = vi ? "Chợ Bình Tây · Thứ Năm 16:00" : "Binh Tay Market · Thu 4 PM";
  if (ready) return <button type="button" className="flex shrink-0 items-center justify-center gap-2 bg-emerald-700 p-3 text-sm font-medium"
    onClick={() => send({ type: "STORY_RENT", step: "dial", cursor: 0 })}>
    <Phone size={16} aria-hidden />{vi ? "Gọi anh Duy" : "Call Duy"}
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
  const unread = story.rentSms?.unread;
  const legacyCursor = story.phase === "listing" && !story.rentSms ? story.rentReplies?.length : undefined;
  useEffect(() => {
    if (!phone || props.paused) return;
    if (unread != null) send({ type: "STORY_RENT", step: "readSms", cursor: unread });
    else if (legacyCursor) send({ type: "STORY_RENT", step: "viewListing", cursor: legacyCursor });
  }, [phone, props.paused, send, unread, legacyCursor]);
  if ((story.phase === "calling" || story.deposit?.phase === "call") && phone) return <RentalCall {...props} />;
  const d = story.deposit;
  // A transfer succeeds independently of its confirmation message. Only
  // reveal the failed confirmation after Alex calls back and cannot connect.
  const depositStep = d?.phase === "receipt" ? "confirm" : d?.phase === "checkMessage" ? "text" : null;
  const composer = depositStep ? <MessageComposer key={depositStep} locale={locale}
    preset={depositMessage(locale, depositStep === "confirm")}
    presetLabel={depositStep === "confirm" ? (locale === "vi" ? "Soạn xác nhận" : "Draft confirmation") : undefined}
    disabled={props.paused}
    onSend={text => !!send({ type: "STORY_DEPOSIT", step: depositStep, text })} /> : <RentalComposer {...props} />;
  const failed = d?.messageAt != null && (d.paidAt == null || d.unavailableAt != null);
  return <RentalPhoto locale={locale} second>{(photo, expanded) => <div className="rental-thread flex min-h-0 flex-1 flex-col bg-black text-white">
    <ChatThread item={rentalChat(story, locale)} onBack={props.back} closeControl={props.close} replyHost={expanded ? null : props.replyHost}
      textOnly outgoingFirst composer={phone && composer} attachment={key => key === "maskbook.1.1" ? photo : key === "maskbook.deposit" && phone ? (
        <div className="mt-2 space-y-1">
          <p className="text-xs">{locale === "vi" ? "Ngân hàng mô phỏng" : "Simulated bank"}</p>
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
      onUseItem={() => undefined} />
    {story.phase === "appointment" && <Appointment {...props} />}
    {story.phase === "waiting" && phone && <RentalDepositPanel {...props} />}
  </div>}</RentalPhoto>;
}

export function Maskbook(props: RentalProps & { phone?: boolean }) {
  const { story, send } = props;
  const cursor = story.rentReplies?.length ?? 0;
  const seen = !!story.rentSms;
  const copied = story.rentSms?.copied;
  useEffect(() => {
    if (!seen && story.phase === "listing" && !props.paused)
      send({ type: "STORY_RENT", step: "viewListing", cursor });
  }, [seen, story.phase, props.paused, send, cursor]);
  const vi = props.locale === "vi";
  return <div className="flex h-full min-h-0 flex-col bg-slate-100 text-slate-900">
    <RentalPhoto locale={props.locale}>{photo => <section className="min-h-0 flex-1 overflow-y-auto" data-touch>
        {!props.phone && <header className="border-b border-slate-200 bg-white px-5 py-2">
          <h2 className="text-xl font-extrabold tracking-tight text-blue-700">Maskbook</h2>
        </header>}
        <article className="mx-auto my-3 w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-sm">
          <div className="flex items-center gap-3 px-4 pt-4">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-800">CL</span>
            <div>
              <strong>{vi ? "Nhà trọ sinh viên – Chợ Lớn" : "Student rooms for rent — Cho Lon"}</strong>
              <p className="mt-1 text-xs text-slate-600">{chapter1Names.renter[props.locale]} · {vi ? "Cho thuê phòng ở Chợ Lớn" : "Rooms for rent in Chợ Lớn"}</p>
            </div>
          </div>
          <p className="my-3 px-4 leading-relaxed">{vi ? "Phòng mới dọn, sạch sẽ, có máy lạnh, WC riêng, giờ giấc tự do. Ưu tiên sinh viên, người đi làm. Còn vài phòng, ai cần thì inbox mình nha." : "Newly cleaned, air conditioning, private bathroom, no curfew. Students and working tenants welcome. A few rooms left; message me if interested."}</p>
          {photo}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-4">
            <strong className="text-base">{vi ? "1.000.000đ/tháng" : "VND 1,000,000/month"}</strong>
            <span className="font-medium tabular-nums" dir="ltr">{RENTAL_PHONE}</span>
            {story.phase === "listing" && !cursor && <button type="button" disabled={copied}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white hover:bg-blue-800 disabled:bg-slate-600"
              onClick={() => send({ type: "STORY_RENT", step: "copyNumber", cursor })}>
              <Copy size={16} aria-hidden />{copied ? (vi ? "Đã sao chép" : "Copied") : (vi ? "Sao chép số" : "Copy number")}
            </button>}
            <p role="status" className="w-full text-xs text-slate-600">
              {cursor ? (vi ? "Xem cuộc trò chuyện trong Tin nhắn trên điện thoại." : "View the conversation in Messages on your phone.")
                : (vi ? "Mở Tin nhắn trên điện thoại → Tin nhắn mới." : "On your phone, open Messages → New message.")}
            </p>
          </div>
        </article>
        <aside className="mx-auto mb-3 w-full max-w-xl px-4 text-xs leading-relaxed text-slate-600">
          {vi ? "Phòng tương đương ở Chợ Lớn thường có giá 3–4 triệu đồng/tháng." : "Comparable rooms in Cho Lon usually cost VND 3–4 million a month."}
        </aside>
      </section>}</RentalPhoto>
  </div>;
}
