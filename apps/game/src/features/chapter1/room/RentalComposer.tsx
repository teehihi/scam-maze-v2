import { chapter1Names } from "../../../game/narrative/chapter1/characterNames";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp, ClipboardPaste, SquarePen } from "lucide-react";
import { isRentalPhone, RENTAL_PHONE, rentalLines } from "../../../game/narrative/chapter1/rentalMeeting";
import type { RentalProps } from "./RentalSearch";
import { MessageHeader } from "../phone/messages/MessageChrome";

// The world, not an individual app, owns delivery. Closing the handset or
// switching to Maskbook never loses a response; a saved pending turn resumes.
export function useRentalDelivery(pending: number | undefined, running: boolean, send: RentalProps["send"]) {
  useEffect(() => {
    if (pending == null || !running) return;
    const id = window.setTimeout(() => send({ type: "STORY_RENT", step: "receiveSms", cursor: pending }),
      [1650, 1250, 2450][pending]);
    return () => window.clearTimeout(id);
  }, [pending, running, send]);
}

type ComposeProps = Pick<RentalProps, "story" | "send" | "locale">;

export function ComposeButton({ locale, onClick }: Pick<RentalProps, "locale"> & { onClick: () => void }) {
  return <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-[#60b5ff]"
    onClick={onClick}><SquarePen size={17} aria-hidden />{locale === "vi" ? "Tin nhắn mới" : "New message"}</button>;
}

export function RentalComposer({ story, send, locale, recipient = RENTAL_PHONE, onSent }: ComposeProps & {
  recipient?: string; onSent?: () => void;
}) {
  const vi = locale === "vi";
  const cursor = story.rentReplies?.length ?? 0;
  const preset = rentalLines[locale][cursor]?.[0];
  const valid = isRentalPhone(recipient);
  if (story.phase !== "listing" || !preset) return null;
  if (story.rentSms?.pending != null || story.rentSms?.unread != null)
    return <p role="status" className="px-4 py-2 text-right text-xs text-zinc-400">
      {story.rentSms?.pending != null ? (vi ? "Đã gửi" : "Sent") : (vi ? "Đã nhận" : "Received")}
    </p>;
  return <MessageComposer key={cursor} locale={locale} preset={preset} disabled={!valid}
    onSend={text => {
      const next = send({ type: "STORY_RENT", step: "sendSms", cursor, recipient: RENTAL_PHONE, text });
      if (next?.rentReplies?.length !== cursor + 1) return false;
      onSent?.();
      return true;
    }} />;
}

interface MessageComposerProps {
  locale: RentalProps["locale"];
  preset: string;
  presetLabel?: string;
  disabled?: boolean;
  onSend: (text: string) => boolean;
}

export function MessageComposer({ locale, preset, presetLabel, disabled, onSend }: MessageComposerProps) {
  const vi = locale === "vi";
  const [text, setText] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const submit = () => {
    if (!disabled && text.trim() && onSend(text.trim())) setText("");
  };
  return <div className="messages-thread rental-compose messages-composer-strip" data-touch>
    {!disabled && <button type="button" className="messages-choice mb-1" onClick={() => {
      setText(preset);
      editor.current?.focus();
    }}>{presetLabel ?? preset}</button>}
    <div className="messages-composer">
      <textarea ref={editor} rows={2} maxLength={240} autoComplete="off"
        className="min-w-0 flex-1 resize-none bg-transparent text-sm leading-tight text-white"
        placeholder={vi ? "Tin nhắn" : "Message"} aria-label={vi ? "Nội dung tin nhắn" : "Message text"}
        value={text} onChange={event => setText(event.currentTarget.value)} />
      <button type="button" className="messages-send disabled:opacity-40" disabled={disabled || !text.trim()}
        aria-label={vi ? "Gửi" : "Send"} onClick={submit}><ArrowUp size={17} strokeWidth={2.6} aria-hidden /></button>
    </div>
  </div>;
}

export function NewRentalMessage(props: ComposeProps & { back: () => void; close: ReactNode; onSent: () => void }) {
  const vi = props.locale === "vi";
  const [recipient, setRecipient] = useState("");
  const correct = isRentalPhone(recipient);
  const copied = props.story.rentSms?.copied;
  return <section className="rental-thread messages-thread">
    <MessageHeader name={vi ? "Tin nhắn mới" : "New message"} backLabel={vi ? "Hủy" : "Cancel"}
      onBack={props.back} closeControl={props.close} />
    <label className="flex items-center gap-2 border-b border-white/15 px-3 py-2 text-sm text-zinc-400">
      {vi ? "Đến:" : "To:"}
      <input type="tel" inputMode="tel" autoComplete="off" maxLength={24} placeholder={vi ? "Số điện thoại" : "Phone number"}
        className="min-w-0 flex-1 text-white" value={recipient} onChange={e => setRecipient(e.currentTarget.value)} />
    </label>
    <div className="min-h-0 flex-1 overflow-y-auto p-3 text-sm" data-touch>
      <p role="status" className={correct ? "text-[#60b5ff]" : "text-zinc-400"}>
        {correct ? chapter1Names.renter[props.locale]
          : (vi ? "Nhập số trong bài đăng trên Maskbook." : "Enter the number from the Maskbook post.")}
      </p>
      {copied && !correct && <button type="button" className="mt-2 flex flex-wrap items-center gap-1 rounded-xl bg-zinc-800 px-2 py-2"
        onClick={() => setRecipient(RENTAL_PHONE)}>
        <ClipboardPaste size={16} aria-hidden />{vi ? "Dán" : "Paste"} {RENTAL_PHONE}
      </button>}
    </div>
    <RentalComposer {...props} recipient={recipient} />
  </section>;
}
