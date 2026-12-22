import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../../../app/settingsStorage";
import { makeLabSession } from "../../../dev/chapterLabSessions";
import type { ChapterSession } from "../../../game/chapters/chapterSession";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import { MISSION_02_CONFIG as times } from "../../../game/narrative/chapter1/mission02";
import { createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore, type ChapterStore } from "../../../game/narrative/store";
import { elapsedMinutes } from "../../../game/narrative/world";
import { restoreProgress } from "../../../game/saves/chapterProgress";
import type { SavedGameV3 } from "../../../game/saves/saveGame";
import type { SaigonRadarData } from "../hud/SaigonMinimap";
import { ChapterTimeline } from "../world/chapterTimeline";
import { RoomChapterLayer, type RoomChapterLayerProps } from "./RoomChapterLayer";
import { RoomStoryBridge } from "./roomStoryBridge";
import { fakeCommands, nullSaveSource } from "./testHarness";
import type { ReturnHomeController } from "./useReturnHome";
import { INCOMING_RING_DELAY_MS, INCOMING_RING_TIMEOUT_MS } from "./useIncomingCall";
import { ROOM_607_LANDING } from "./storyGuidance";

vi.mock("../../../game/narrative/activeScenario", async (importOriginal) => importOriginal());
vi.mock("../../../i18n/narrative/lastSubmission.vi", async (importOriginal) => importOriginal());

const stall: SaigonRadarData = { position: { x: -17.3, z: -129 }, headingDeg: 0, zone: "Market" };
const lost: SaigonRadarData = { position: { x: 65, z: -90 }, headingDeg: 90, zone: "Side street" };
const press = (code: string) => fireEvent.keyDown(window, { code });
function load(stage: "evening" | "morning" | "courtyard", radar: SaigonRadarData | null = null) {
  const scratch = createChapterStore(createInitialState(scenario), scenario);
  scratch.dispatch({ type: "START_CHAPTER" });
  if (stage === "morning") scratch.dispatch({ type: "REST", mode: "sleep", until: "first-morning" });
  const session: ChapterSession = stage === "courtyard"
    ? makeLabSession({ scene: "03", light: "authored", meal: "empty", dish: "pork", paidDeposit: false })
    : { chapterId: "chapter-1", chapterNumber: 1, sceneId: "apartment", origin: "saved-game", restored: { state: scratch.getState(), pose: null } };
  const bridge = new RoomStoryBridge();
  const watch = vi.fn();
  bridge.commands = { ...fakeCommands(), watchTaskMarker: watch };
  const timeline = new ChapterTimeline();
  timeline.setHostPaused(true);
  let store: ChapterStore | undefined;
  const saves: SavedGameV3[] = [];
  const props: RoomChapterLayerProps = {
    session, bridge, settings: DEFAULT_SETTINGS, outsideDoor: true,
    outdoors: !!radar, outsideRadar: radar, timeline,
    saveSource: { ...nullSaveSource, write: (save) => { saves.push(save); return true; } },
    onStoreReady: (ready) => { store = ready; },
  };
  const view = render(<RoomChapterLayer {...props} />);
  if (!store) throw new Error("Missing chapter store");
  return {
    bridge, store: store as ChapterStore, watch, saves,
    update(next: Partial<RoomChapterLayerProps>) {
      Object.assign(props, next);
      view.rerender(<RoomChapterLayer {...props} />);
    },
  };
}

describe("the live journal in the room layer", () => {
  it("never pins a bed from the journal or N, and only physical confirmation commits a night", () => {
    const { store, bridge, watch } = load("evening");
    const before = store.getState();
    expect(screen.queryByTestId("journey-cue")).toBeNull();
    expect(screen.queryByTestId("indoor-rest-hint")).toBeNull();
    expect(bridge.label("bed")).toBe("Rest");
    press("KeyN");
    expect(watch).not.toHaveBeenCalledWith("bed", expect.any(Function));
    expect(bridge.doorLocked()).toBe(false);
    press("KeyT");
    expect(screen.getByTestId("journey-journal").textContent).toContain("Free evening");
    expect(screen.queryByTestId("journal-pin")).toBeNull();
    press("KeyT");
    expect(watch).not.toHaveBeenCalledWith("bed", expect.any(Function));
    expect(store.getState()).toBe(before);
    act(() => bridge.onProp("bed", "inspect-ready"));
    act(() => { bridge.onInspectKey("bed", "R"); });
    act(() => bridge.onProp("bed", "inspect-end"));
    expect(store.getState().events.filter(e => e.action.type === "REST")).toHaveLength(1);
    expect(store.getState().device.items["mail.clearance"].read).toBe(false);
    expect(bridge.doorLocked()).toBe(false);
    press("KeyT");
    expect(screen.getByTestId("journey-journal").textContent).toContain("11:30");
  });

  it("debounces the tired episode, waits out the journal and never repeats on a brief recovery", () => {
    vi.useFakeTimers();
    try {
      const rig = load("evening");
      const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
      const hint = () => screen.queryByTestId("indoor-rest-hint");
      const travel = (points: number) => act(() => {
        for (let i = 0; i < points; i++) {
          expect(rig.store.dispatch({ type: "MOVEMENT_FATIGUE", kind: "travel" }).accepted).toBe(true);
        }
      });
      travel(49);
      expect(rig.store.getState().resources.fatigue).toBe(69);
      advance(2500);
      expect(hint()).toBeNull();
      press("KeyT");
      travel(1);
      expect(rig.store.getState().resources.fatigue).toBe(70);
      advance(2500);
      expect(hint()).toBeNull();
      press("KeyT");
      advance(500);
      expect(hint()).toBeNull();
      advance(1500);
      expect(hint()?.closest('[data-testid="chapter-notification-rail"]')).toBeTruthy();
      expect(hint()?.getAttribute("role")).toBe("status");
      expect(screen.getAllByText(/You’re exhausted|Bạn đã quá mệt/)).toHaveLength(1);
      expect(screen.queryByTestId("room-care-notice")).toBeNull();
      expect(screen.getByTestId("task-current").closest("[hidden]")).toBeNull();
      expect(rig.watch).not.toHaveBeenCalledWith("bed", expect.any(Function));
      advance(4600);
      expect(hint()).toBeTruthy();
      advance(400);
      expect(hint()).toBeNull();
      act(() => { rig.store.dispatch({ type: "MOVEMENT_FATIGUE", kind: "breather" }); });
      expect(rig.store.getState().resources.fatigue).toBe(65);
      advance(200);
      travel(5);
      advance(2200);
      expect(hint()).toBeNull();
      act(() => { rig.store.dispatch({ type: "REST", mode: "nap" }); });
      expect(rig.store.getState().resources.fatigue).toBe(64);
      // The half-hour nap delivered the first email. Minh's call owns the notification rail.
      advance(INCOMING_RING_DELAY_MS);
      expect(screen.getByTestId("incoming-call-notice")).toBeTruthy();
      travel(6);
      expect(rig.store.getState().resources.fatigue).toBe(70);
      advance(2200);
      expect(hint()).toBeNull();
      advance(INCOMING_RING_TIMEOUT_MS);
      expect(screen.getByTestId("missed-call-notice")).toBeTruthy();
      advance(6500);
      advance(2200);
      expect(hint()).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("hands a walk home to the room controller without changing the day on skip", () => {
    const rig = load("evening", lost);
    const dispose = vi.fn();
    const start = vi.fn<ReturnHomeController["start"]>(() => dispose);
    rig.update({ returnHomeController: { start } });
    const before = rig.store.getState();
    press("KeyT");
    fireEvent.click(screen.getByTestId("journal-walk"));
    expect(start).toHaveBeenCalledOnce();
    const request = start.mock.calls[0][0];
    expect(request.destination).toEqual(ROOM_607_LANDING);
    act(() => { request.onSkip(); request.onComplete(); });
    expect(dispose).toHaveBeenCalledOnce();
    expect(rig.store.getState()).toBe(before);
    expect(restoreProgress(rig.saves.at(-1)!.progress, scenario)).toMatchObject({ ok: true, state: before });
  });

  it("queues a pin inside, carries it into the street and waits at the stall exactly once", () => {
    const rig = load("morning");
    expect(screen.getByTestId("journey-cue").textContent).toContain("11:30");
    rig.update({ cameraBusy: true });
    expect(screen.queryByTestId("journey-cue")).toBeNull();
    expect(screen.getByTestId("task-current").closest("[hidden]")).not.toBeNull();
    rig.update({ cameraBusy: false });
    press("KeyT");
    const pin = screen.getByTestId("journal-pin");
    fireEvent.click(pin);
    expect(pin.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByTestId("journal-wait")).toBeNull();
    press("KeyT");
    rig.update({ outdoors: true, outsideRadar: lost });
    expect(screen.getByRole("img", { name: /Side street/ }).getAttribute("data-quest-pin")).toBe("Cô Ba");
    press("KeyT");
    expect(screen.getByTestId("journal-pin").getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByTestId("journal-wait")).toBeNull();
    press("KeyT");
    rig.update({ outsideRadar: stall });
    const before = rig.store.getState();
    press("KeyT");
    expect(within(screen.getByTestId("journey-journal")).getByText(/serving customers/)).toBeTruthy();
    const wait = screen.getByTestId("journal-wait");
    fireEvent.click(wait);
    fireEvent.click(wait);
    const after = rig.store.getState();
    expect(after.events).toHaveLength(before.events.length + 1);
    expect(elapsedMinutes(after, scenario)).toBe(times.interviewStartMinute);
    expect(after.persistent.interviewStarted).toBe(false);
    expect(restoreProgress(rig.saves.at(-1)!.progress, scenario)).toMatchObject({ ok: true, state: after });
    expect(screen.queryByTestId("task-list")).toBeNull();
    press("KeyT");
    expect(screen.queryByTestId("journal-wait")).toBeNull();
  });

  it("keeps the courtyard entry after a detour without completing Tuấn's scene", () => {
    const rig = load("courtyard", stall);
    const before = rig.store.getState();
    press("KeyT");
    fireEvent.click(screen.getByTestId("journal-pin"));
    press("KeyT");
    rig.update({ outsideRadar: lost });
    expect(screen.getByRole("img", { name: /Side street/ }).getAttribute("data-quest-pin")).toContain("462/14");
    press("KeyT");
    expect(screen.getByTestId("journey-journal").textContent).toContain("Tuấn");
    expect(screen.getByTestId("journal-pin").getAttribute("aria-pressed")).toBe("true");
    expect(rig.store.getState()).toBe(before);
    expect(before.persistent.tuanSpoken).toBe(false);
  });
});
