import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cloudSaveConfig, finishCloudSignIn, hasCloudSession, startCloudSignIn } from "../../game/saves/cloudSaveClient";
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
