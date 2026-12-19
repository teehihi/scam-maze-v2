import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cloudSaveConfig, hasCloudSession, startCloudSignIn, writeCloudSave } from "../../game/saves/cloudSaveClient";
import { type SavedGameV3 } from "../../game/saves/saveGame";
import { CloudAutosaveControls } from "./CloudAutosaveControls";

vi.mock("../../game/saves/cloudSaveClient", () => ({
  cloudSaveConfig: vi.fn(),
  hasCloudSession: vi.fn(),
  readCloudSave: vi.fn(),
  startCloudSignIn: vi.fn(),
  writeCloudSave: vi.fn(),
}));

const config = { api: "https://api.test", cognito: "https://auth.test", client: "test", callback: "https://game.test/" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(cloudSaveConfig).mockReturnValue(config);
  vi.mocked(hasCloudSession).mockReturnValue(false);
  vi.mocked(startCloudSignIn).mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("Cloud save from gameplay settings", () => {
  it("keeps a local checkpoint before starting sign-in and does not upload it", async () => {
    const checkpoint = vi.fn(() => ({} as SavedGameV3));
    render(<CloudAutosaveControls language="vi" checkpoint={checkpoint} showSignIn />);
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập để lưu" }));
    await waitFor(() => expect(startCloudSignIn).toHaveBeenCalledWith(config));
    expect(checkpoint).toHaveBeenCalledBefore(vi.mocked(startCloudSignIn));
    expect(writeCloudSave).not.toHaveBeenCalled();
  });

  it("does not leave gameplay when there is no safe checkpoint", async () => {
    render(<CloudAutosaveControls language="en" checkpoint={() => undefined} showSignIn />);
    fireEvent.click(screen.getByRole("button", { name: "Sign in to save" }));
    expect((await screen.findByRole("status")).textContent).toContain("Could not save locally");
    expect(startCloudSignIn).not.toHaveBeenCalled();
  });

  it("shows manual save to a signed-in player", () => {
    vi.mocked(hasCloudSession).mockReturnValue(true);
    render(<CloudAutosaveControls language="en" checkpoint={() => undefined} showSignIn />);
    expect(screen.getByRole("button", { name: "Save now" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sign in to save" })).toBeNull();
  });
});
