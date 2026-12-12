import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeLabSession } from "../../../dev/chapterLabSessions";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import {
  DEPOSIT_WAIT, LAST_CALL_MINUTE, RENT_DEPOSIT, depositDue, depositExpired, depositSequences, type DepositAction,
} from "../../../game/narrative/chapter1/rentalDeposit";
import { RENT_MEETING_MINUTE } from "../../../game/narrative/chapter1/rentalMeeting";
import { selectDeviceView } from "../../../game/narrative/device";
import { chapterReducer } from "../../../game/narrative/reducer";
import type { CoreAction } from "../../../game/narrative/types";
import { elapsedMinutes } from "../../../game/narrative/world";
import { encodeProgress, restoreProgress } from "../../../game/saves/chapterProgress";
import { RentalThread, rentalChat } from "./RentalSearch";
import { DEFAULT_SETTINGS } from "../../../app/settingsStorage";
import type { ChapterStore } from "../../../game/narrative/store";
import { RoomChapterLayer, type RoomChapterLayerProps } from "./RoomChapterLayer";
import { RoomStoryBridge } from "./roomStoryBridge";
import { fakeCommands, nullSaveSource } from "./testHarness";

vi.mock("../../../game/narrative/activeScenario", async (original) => original());
vi.mock("../../../i18n/narrative/lastSubmission.vi", async (original) => original());

function visit() {
  const session = makeLabSession({ scene: "07", meal: "empty", dish: "braised", light: "authored", paidDeposit: false });
  let state = session.restored!.state;
  const balance = state.resources.cash;
  const step = (action: CoreAction) => {
    const result = chapterReducer(state, action, scenario);
    if (!result.accepted) throw Error(result.reason);
    state = result.state;
  };
  const send = (name: DepositAction["step"], line?: string) => step({ type: "STORY_DEPOSIT", step: name, line });
  const hear = (seq: keyof typeof depositSequences) => depositSequences[seq].forEach(line => send("heard", line));
  const now = () => elapsedMinutes(state, scenario);
  const until = (minute: number) => {
    while (now() < minute) step({ type: "ADVANCE_TIME", minutes: Math.min(minute - now(), 120) });
  };
  const restore = () => {
    const save = encodeProgress(state, session.restored!.pose, "start");
    const result = restoreProgress(JSON.parse(JSON.stringify(save)), scenario);
    if (!result.ok) throw Error(result.reason);
    expect(result.state.story).toEqual(state.story);
    expect(result.state.device.ledger).toEqual(state.device.ledger);
    expect(result.state.resources.cash).toBe(state.resources.cash);
    state = result.state;
  };
  const display = (locale: "en" | "vi" = "vi") => <RentalThread story={state.story!} minute={now()} phone locale={locale}
    balance={state.resources.cash} sound={false} paused back={() => {}} atGate send={action => {
      step(action);
      return state.story;
    }} />;
  const bank = () => selectDeviceView(state, scenario, "phone").bank;
  return { send, hear, now, until, restore, display, bank, balance, story: () => state.story!,
    session: () => ({ ...session, restored: { state, pose: session.restored!.pose } }) };
}

describe("S07: Messages and the fictional bank share a replayable decision", () => {
  it("rejects a stale confirmation and ring callback before the 20:00 render commits", () => {
    const v = visit();
    v.hear("request");
    v.until(LAST_CALL_MINUTE - 1);
    let store!: ChapterStore;
    let context!: Parameters<NonNullable<RoomChapterLayerProps["onStoryContext"]>>[0];
    const bridge = new RoomStoryBridge();
    bridge.commands = fakeCommands();
    render(<RoomChapterLayer session={v.session()} clockPaused bridge={bridge} settings={DEFAULT_SETTINGS}
      saveSource={nullSaveSource} onStoreReady={s => { store = s; }} onStoryContext={s => { context = s; }} />);
    const previous = context.dispatchStory!;
    act(() => {
      expect(store.dispatch({ type: "ADVANCE_TIME", minutes: 1 }).accepted).toBe(true);
      for (const step of ["pay", "later", "defer"] as const) expect(previous({ type: "STORY_DEPOSIT", step })).toBeUndefined();
      expect(previous({ type: "STORY_DEPOSIT", step: "dial" })?.deposit?.sequence).toBe("late");
    });
    expect(store.getState().device.ledger).toHaveLength(0);
    expect(store.getState().resources.cash).toBe(v.balance);
  });

  it.each(["choose", "deferred", "linger"])("expires the open payment review at 20:00 from %s", stage => {
    const v = visit();
    v.hear("request");
    if (stage !== "choose") v.send("defer");
    if (stage === "linger") {
      v.until(v.now() + DEPOSIT_WAIT);
      v.send("answer");
      v.hear("remind");
    }
    v.until(LAST_CALL_MINUTE - 1);
    const { rerender } = render(v.display());
    fireEvent.click(screen.getByText("Chuyển khoản"));
    expect(screen.getByText(/Xác nhận chuyển 2.000.000/)).toBeTruthy();
    v.until(LAST_CALL_MINUTE);
    v.restore();
    rerender(v.display());
    expect(depositDue(v.story(), v.now())).toBe(false);
    expect(screen.queryByText(/Xác nhận chuyển/)).toBeNull();
    fireEvent.click(screen.getByText("20:00 · Gọi lại"));
    expect(v.story().deposit?.sequence).toBe("late");
    v.hear("late");
    v.send("text");
    v.restore();
    rerender(v.display());
    expect(screen.getByText("Anh ơi, em vẫn đang đợi nè. Anh tới chưa anh?")).toBeTruthy();
    expect(screen.getByText("Không gửi được")).toBeTruthy();
    fireEvent.click(screen.getByText("Thử gọi lại"));
    rerender(v.display());
    expect(screen.getByText("Không thể kết nối")).toBeTruthy();
    v.hear("final");
    v.restore();
    rerender(v.display("en"));
    expect(screen.getByText("Not delivered")).toBeTruthy();
    expect(v.bank().balance).toBe(v.balance);
    expect(v.bank().ledger).toHaveLength(0);
  });

  it("keeps a missed reminder pending for five minutes, but never rings over the final call", () => {
    const v = visit();
    expect(v.now()).toBe(RENT_MEETING_MINUTE + DEPOSIT_WAIT);
    v.hear("request");
    v.send("defer");
    v.until(v.now() + DEPOSIT_WAIT - 1);
    expect(depositDue(v.story(), v.now())).toBe(false);
    v.until(v.now() + 1);
    expect(depositDue(v.story(), v.now())).toBe(true);
    v.send("later");
    v.restore();
    expect(depositDue(v.story(), v.now() + 4)).toBe(false);
    expect(depositDue(v.story(), v.now() + 5)).toBe(true);
    expect(depositDue(v.story(), LAST_CALL_MINUTE)).toBe(false);
    expect(v.bank().balance).toBe(v.balance);
  });

  it.each([0, 1])("round-trips already recorded late transfers without invalidating older v3 saves (%i)", delayed => {
    const v = visit();
    v.hear("request");
    if (delayed) v.send("defer");
    v.until(LAST_CALL_MINUTE);
    expect(depositExpired(v.story().deposit, v.now())).toBe(true);
    // Replay a log recorded before the phone deadline was enforced.
    v.send("pay");
    v.restore();
    expect(v.bank().balance).toBe(v.balance - RENT_DEPOSIT);
    expect(v.bank().ledger).toHaveLength(1);
    expect(depositExpired(v.story().deposit, v.now())).toBe(false);
    expect(v.story().deposit?.phase).toBe("receipt");
  });

  it("never double-debits on dismissal, confirmation, failed dial, save, reopen or contact retry", () => {
    const v = visit();
    v.hear("request");
    const { rerender, unmount } = render(v.display());
    fireEvent.click(screen.getByText("Chuyển khoản"));
    fireEvent.click(screen.getByText("Quay lại"));
    expect(v.bank().balance).toBe(v.balance);
    expect(v.bank().ledger).toHaveLength(0);
    fireEvent.click(screen.getByText("Chuyển khoản"));
    fireEvent.click(screen.getByText(/Xác nhận chuyển/));
    v.restore();
    v.until(LAST_CALL_MINUTE);
    rerender(v.display());
    expect(screen.getByText("Giao dịch thành công")).toBeTruthy();
    fireEvent.click(screen.getByText("Gửi xác nhận"));
    rerender(v.display());
    expect(screen.queryByText("Không gửi được")).toBeNull();
    fireEvent.click(screen.getByText("Gọi lại"));
    rerender(v.display());
    expect(screen.getByText("Không thể kết nối")).toBeTruthy();
    expect(screen.queryByText(/Đang gọi/)).toBeNull();
    v.hear("paid");
    v.restore();
    unmount();
    render(v.display());
    const confirmation = screen.getByTestId("conversation-line-maskbook.confirm");
    expect(within(confirmation).getByText("Không gửi được")).toBeTruthy();
    expect(rentalChat(v.story(), "vi")).toMatchObject({ read: true, tracksUnread: false });
    fireEvent.click(screen.getByText("Thử liên lạc lại"));
    expect(screen.getByText("Không gửi được tin nhắn.")).toBeTruthy();
    expect(v.bank().balance).toBe(v.balance - RENT_DEPOSIT);
    expect(v.bank().ledger).toHaveLength(1);
    expect(v.bank().ledger[0]).toMatchObject({ label: "Room deposit · Cho Lon", amount: -RENT_DEPOSIT });
  });
});
