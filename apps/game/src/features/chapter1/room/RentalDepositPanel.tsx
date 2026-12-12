import { useState } from "react";
import { LAST_CALL_MINUTE, rentalWaitMinutes, RENT_DEPOSIT, type DepositAction } from "../../../game/narrative/chapter1/rentalDeposit";
import type { RentalProps } from "./RentalSearch";

const primary = "rounded-lg bg-blue-600 px-3 py-2 text-white disabled:bg-slate-700";
const secondary = "rounded-lg bg-slate-700 px-3 py-2 text-white";

// Only the final, explicit confirmation dispatches pay. Leaving the phone never chooses a branch.
export function RentalDepositPanel({ story, minute, locale, send, balance = 0, reserved = 0 }: RentalProps) {
  const [review, setReview] = useState(false);
  const [failed, setFailed] = useState(false);
  const d = story.deposit;
  const vi = locale === "vi";
  const run = (step: DepositAction["step"]) => {
    setReview(false);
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
  const late = d.phase === "linger" && minute >= LAST_CALL_MINUTE;
  const available = balance - reserved >= RENT_DEPOSIT;
  return <section className="flex max-h-[58%] shrink-0 flex-col gap-2 overflow-y-auto bg-slate-900 p-3 text-sm text-white" data-touch>
    {late ? <button className={primary} onClick={() => run("dial")}>{vi ? "20:00 · Gọi lại" : "8 PM · Call again"}</button>
      : ["choose", "deferred", "linger"].includes(d.phase) ? <>
        {review ? <>
          <strong>{vi ? "Đặt cọc 2 tháng · Chợ Lớn" : "Two months’ deposit · Cho Lon"}</strong>
          <span>{vi ? "Số dư" : "Balance"}: {balance.toLocaleString("vi-VN")} ₫</span>
          {reserved > 0 && <span>{vi ? "Tiền cơm chưa trả" : "Outstanding meal"}: {reserved.toLocaleString("vi-VN")} ₫</span>}
          <button className={primary} disabled={!available} onClick={() => run("pay")}>
            {available ? (vi ? "Xác nhận chuyển 2.000.000 ₫" : "Confirm transfer · VND 2,000,000") : vi ? "Không đủ số dư khả dụng" : "Insufficient available funds"}
          </button>
          <button className={secondary} onClick={() => setReview(false)}>{vi ? "Quay lại" : "Back"}</button>
        </> : <button className={primary} onClick={() => setReview(true)}>{vi ? "Chuyển khoản" : "Transfer"}</button>}
        {d.phase === "choose" && <button className={secondary} onClick={() => run("defer")}>{vi ? "Để sau" : "Decide later"}</button>}
        {!review && wait}
        {d.phase === "linger" && <span>{vi ? "Đợi đến 20:00 hoặc tiếp tục đi dạo." : "Wait until 8 PM or keep exploring."}</span>}
      </> : d.phase === "receipt" ? <>
        <strong>{vi ? "Giao dịch thành công" : "Transfer successful"}</strong>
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
