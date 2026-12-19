import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cloudSaveConfig, finishCloudSignIn, hasCloudSession, readCloudSave, startCloudSignIn } from "../../game/saves/cloudSaveClient";
import { SAVE_CONTENT_VERSION, SAVE_FORMAT_VERSION_V3, START_CHECKPOINT_ID, type SavedGameV3 } from "../../game/saves/saveGame";
import { CloudSaveMenu } from "./CloudSaveMenu";

vi.mock("../../game/saves/cloudSaveClient", () => ({
  cloudSaveConfig: vi.fn(),
  deleteCloudSave: vi.fn(),
  endCloudSession: vi.fn(),
  finishCloudSignIn: vi.fn(),
  hasCloudSession: vi.fn(),
  readCloudSave: vi.fn(),
  startCloudSignIn: vi.fn(),
  writeCloudSave: vi.fn(),
}));
const config = {
  api: "https://demo.execute-api.ap-southeast-1.amazonaws.com",
  cognito: "https://demo.auth.ap-southeast-1.amazoncognito.com",
  client: "browserclient",
  callback: "https://example.test/",
};
function mount() {
  return render(<CloudSaveMenu language="en" source={{ read: () => ({ status: "none" }) }} onContinue={vi.fn()} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(cloudSaveConfig).mockReturnValue(config);
  vi.mocked(finishCloudSignIn).mockResolvedValue(false);
  vi.mocked(hasCloudSession).mockReturnValue(false);
  vi.mocked(startCloudSignIn).mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("CloudSaveMenu launcher", () => {
  it("does not mount for a guest-only build", () => {
    vi.mocked(cloudSaveConfig).mockReturnValue(undefined);
    mount();
    expect(screen.queryByRole("complementary", { name: "Cloud save" })).toBeNull();
    expect(finishCloudSignIn).not.toHaveBeenCalled();
  });

  it("starts sign-in with one click from the signed-out launcher", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Sign in for cloud saves" }));
    expect(startCloudSignIn).toHaveBeenCalledWith(config);
  });

  it("checks a cloud save after login without a menu click or local write", async () => {
    const save: SavedGameV3 = {
      formatVersion: SAVE_FORMAT_VERSION_V3, contentVersion: SAVE_CONTENT_VERSION,
      chapterId: "chapter-1", sceneId: "apartment", savedAt: "2026-12-19T09:57:30.476Z",
      progress: { checkpointId: START_CHECKPOINT_ID, actions: [{ type: "START_CHAPTER" }], playerPose: null },
    };
    vi.mocked(finishCloudSignIn).mockResolvedValue(true);
    vi.mocked(readCloudSave).mockResolvedValue({ revision: "r1", updatedAt: save.savedAt, save });
    const onCloudCheckpoint = vi.fn();
    const write = vi.fn();
    render(<CloudSaveMenu language="en" source={{ read: () => ({ status: "none" }), write }}
      onCloudCheckpoint={onCloudCheckpoint} onContinue={vi.fn()} />);
    await waitFor(() => expect(onCloudCheckpoint).toHaveBeenLastCalledWith(save));
    expect(readCloudSave).toHaveBeenCalledExactlyOnceWith(config);
    expect(write).not.toHaveBeenCalled();
  });

  it("expands all four actions, then Escape closes and restores focus", () => {
    vi.mocked(hasCloudSession).mockReturnValue(true);
    mount();
    expect(screen.queryByRole("button", { name: "Back up" })).toBeNull();
    const launcher = screen.getByRole("button", { name: "Cloud save" });
    expect(launcher.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(launcher);
    expect(launcher.getAttribute("aria-expanded")).toBe("true");
    ["Back up", "Cloud continue", "Delete cloud save", "Sign out"].forEach((name) => {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    });
    const action = screen.getByRole("button", { name: "Cloud continue" });
    action.focus();
    fireEvent.keyDown(action, { key: "Escape" });
    expect(launcher.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Cloud continue" })).toBeNull();
    expect(document.activeElement).toBe(launcher);
  });
});
