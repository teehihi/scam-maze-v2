import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useEffect, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { readContinueAvailability, resolveContinue } from "../../../app/continueAvailability";
import { DEFAULT_SETTINGS } from "../../../app/settingsStorage";
import { getChapter } from "../../../game/chapters/chapterRegistry";
import { applyRestoredProgress, createNewChapterSession, restoreChapterSession, type ChapterSession } from "../../../game/chapters/chapterSession";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import { createLocalStorageSaveSource, PLAYER_PLACEMENT_VERSION, type SavedPlayerPose } from "../../../game/saves/saveGame";
import { applyLocale } from "../../../i18n";
import { RoomChapterPage } from "./RoomChapterPage";
import type { MovementMeter } from "./movementMeter";
import type { RoomStoryBridge } from "./roomStoryBridge";
import { fakeCommands, finishIntro } from "./testHarness";

vi.mock("../../../game/narrative/activeScenario", async (original) => original());
vi.mock("../../../i18n/narrative/lastSubmission.vi", async (original) => original());
vi.mock("../../../game/loading/gameAssetCache", () => ({ prefetchStreetStarter: vi.fn() }));
vi.mock("./roomPreloader", () => ({
  peekReadyRoom: () => null, discardRoomPreload: vi.fn(), consumeRoomPreload: vi.fn(),
}));
vi.mock("./useOutsideWorld", () => ({
  useOutsideWorld: () => ({ outdoors: false, ready: true }),
  OutsideHud: () => null,
}));

// Stub the room renderer and exterior. The chapter page, layer, meter and local saver mount together.
const pose: SavedPlayerPose = {
  position: [0.1, 0, -0.2], yaw: 0.5,
  placement: { space: "room-607", pitch: -0.1, version: PLAYER_PLACEMENT_VERSION },
};
const restorePose = vi.fn(() => true);
let host: { movement?: MovementMeter };
let bridge: RoomStoryBridge;
let beginInspect: () => void;
vi.mock("../../roomv2", () => ({
  RoomV2Page: ({ onReady, onUI, story, overlay }: {
    onReady(engine: object): void;
    onUI(ui: object): void;
    story: RoomStoryBridge;
    overlay: ReactNode;
  }) => {
    useEffect(() => {
      bridge = story;
      const engine = {
        ...fakeCommands(), audio: { setMuted: vi.fn() }, resumeCheckpointControls: vi.fn(),
        getCheckpointPose: () => pose, finishCheckpointRestore: restorePose, movement: undefined,
      };
      host = engine;
      onReady(engine);
      const ui = { started: true, locked: true, ended: null };
      onUI(ui);
      beginInspect = () => onUI({ ...ui, inspecting: { title: "Bed", actions: [] } });
    }, [onReady, onUI, story]);
    return overlay;
  },
}));

const chapter = getChapter("chapter-1")!;
const guest = createLocalStorageSaveSource();
afterEach(() => { vi.useRealTimers(); guest.clear?.(); });

function resume() {
  expect(resolveContinue(readContinueAvailability(guest), null, false)).toEqual({ available: true });
  const saved = guest.read();
  if (saved.status !== "valid") throw new Error("Missing local chapter checkpoint");
  const loaded = restoreChapterSession(chapter, saved.save);
  if (!loaded.ok) throw new Error(loaded.reason);
  const replay = applyRestoredProgress(loaded.session, scenario);
  if (!replay.ok) throw new Error(replay.reason);
  expect(replay.session.saveTrimmed).toBeUndefined();
  return replay.session;
}

function enter(session: ChapterSession) {
  return render(<RoomChapterPage session={session} settings={{ ...DEFAULT_SETTINGS, language: "vi", soundEnabled: false }}
    onUpdateSettings={vi.fn()} onReturnToMenu={vi.fn()} saveSource={guest} />);
}

it("carries real movement, run lock, recovery, and one night across guest Save and Continue", async () => {
  applyLocale("vi");
  expect(readContinueAvailability(guest)).toMatchObject({ available: false });
  const game = enter(createNewChapterSession(chapter));
  await screen.findByTestId("chapter-intro-hint", {}, { timeout: 5000 });
  finishIntro();
  const steps = (n: number, gait: "walk" | "run" | "idle") => act(() => {
    for (let i = 0; i < n; i++) host.movement!.step(0.05, gait === "idle" ? 0 : gait === "run" ? 0.4 : 0.2, gait);
  });
  steps(400, "walk");
  expect(resume().restored?.state.resources.fatigue).toBe(21);
  vi.useFakeTimers();
  steps(49 * 80, "run");
  expect(host.movement!.canRun()).toBe(false);
  act(() => { vi.advanceTimersByTime(2000); });
  expect(screen.getAllByText("Bạn đã quá mệt")).toHaveLength(1);
  expect(bridge.saveCheckpoint?.()).toBe(true);
  game.unmount();
  vi.useRealTimers();
  expect(host.movement).toBeUndefined();

  const saved = resume();
  expect(saved.restored?.state.resources.fatigue).toBe(70);
  expect(saved.restored?.pose).toEqual(pose);
  const continued = enter(saved);
  await waitFor(() => expect(host.movement?.canRun()).toBe(false));
  expect(restorePose).toHaveBeenCalledExactlyOnceWith(pose);
  expect(screen.queryByTestId("chapter-intro")).toBeNull();
  vi.useFakeTimers();
  act(() => { vi.advanceTimersByTime(2400); });
  expect(screen.queryByTestId("indoor-rest-hint")).toBeNull();
  steps(120, "idle");
  expect(host.movement!.canRun()).toBe(true);
  expect(resume().restored?.state.resources.fatigue).toBe(65);
  // The same R key opens the radio. Between interaction and inspect-ready it must do neither.
  act(() => { bridge.onProp("bed", "interact"); beginInspect(); });
  fireEvent.keyDown(window, { code: "KeyR", key: "r" });
  expect(screen.queryByTestId("chapter-radio-picker")).toBeNull();
  expect(bridge.onInspectKey("bed", "R")).toBe(false);
  expect(resume().progress?.actions.some(action => action.type === "REST")).toBe(false);
  act(() => bridge.onProp("bed", "inspect-ready"));
  act(() => { expect(bridge.onInspectKey("bed", "R")).toBe(true); });
  expect(bridge.onInspectKey("bed", "R")).toBe(false);
  continued.unmount();
  const morning = resume();
  expect(morning.progress?.actions.filter(action => action.type === "REST")).toEqual([
    { type: "REST", mode: "sleep", until: "first-morning" },
  ]);
  expect(morning.restored!.state.resources.fatigue).toBeLessThan(65);
}, 15000);
