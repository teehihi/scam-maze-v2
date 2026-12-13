import { useState } from "react";
import { depositExpired, rentalWaitMinutes, type DepositAction } from "../../../game/narrative/chapter1/rentalDeposit";
import type { RentalProps } from "./RentalSearch";

const primary = "rounded-lg bg-blue-600 px-3 py-2 text-white disabled:bg-slate-700";
const secondary = "rounded-lg bg-slate-700 px-3 py-2 text-white";

// A Messages footer may navigate or postpone, but never authorizes a transaction.
export function RentalDepositPanel({ story, minute, locale, send, reserved = 0 }: RentalProps) {
  const [failed, setFailed] = useState(false);
  const d = story.deposit;
  const vi = locale === "vi";
  const run = (step: DepositAction["step"]) => {
    send({ type: "STORY_DEPOSIT", step });
  };
  const minutes = reserved === 0 ? rentalWaitMinutes(story, minute) : 0;
  const wait = minutes > 0 && <button className={secondary} onClick={() => run("wait")}>
    {vi ? "Chờ " + minutes + " phút" : "Wait " + minutes + " min"}
  </button>;
  if (!d || d.requestAt === undefined) return <footer className="p-2 text-center text-sm">
    <p>{vi ? "Cuộc gọi kết thúc" : "Call ended"}</p>{wait}
  </footer>;
  const text = vi ? "Anh ơi, em vẫn đang đợi nè. Anh tới chưa anh?" : "Hi, I'm still waiting. Are you here yet?";
  const late = depositExpired(d, minute);
  return <section className="flex max-h-[58%] shrink-0 flex-col gap-2 overflow-y-auto bg-slate-900 p-3 text-sm text-white" data-touch>
    {late ? <button className={primary} onClick={() => run("dial")}>{vi ? "20:00 · Gọi lại" : "8 PM · Call again"}</button>
      : ["choose", "deferred", "linger"].includes(d.phase) ? <>
        {d.phase === "choose" && <button className={secondary} onClick={() => run("defer")}>{vi ? "Để sau" : "Decide later"}</button>}
        {wait}
        {d.phase === "linger" && <span>{vi ? "Đợi đến 20:00 hoặc tiếp tục đi dạo." : "Wait until 8 PM or keep exploring."}</span>}
      </> : d.phase === "receipt" ? <>
        <strong>{vi ? "Đã chuyển khoản" : "Transfer sent"}</strong>
        <button className={primary} onClick={() => run("confirm")}>{vi ? "Gửi xác nhận" : "Send confirmation"}</button>
      </> : d.phase === "confirmSent" ? <button className={primary} onClick={() => run("dial")}>{vi ? "Gọi lại" : "Call again"}</button>
        : d.phase === "checkMessage" ? <button className={primary} onClick={() => run("text")}>{text}</button>
        : d.phase === "retry" ? <button className={primary} onClick={() => run("retry")}>{vi ? "Thử gọi lại" : "Retry call"}</button>
        : d.phase === "unreachable" && <>
          <span role="status">{vi ? "Không thể kết nối" : "Unable to connect"}</span>
          <button className={secondary} onClick={() => setFailed(true)}>{vi ? "Thử liên lạc lại" : "Try contacting again"}</button>
          {failed && <span>{vi ? "Không gửi được tin nhắn." : "Message not delivered."}</span>}
        </>}
  </section>;
}
