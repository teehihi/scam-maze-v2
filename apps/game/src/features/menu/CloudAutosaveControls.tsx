import { useState, useSyncExternalStore } from "react";
import type { SavedGameV3 } from "../../game/saves/saveGame";
import { cloudAutosave } from "../../game/saves/cloudAutosave";
import { cloudSaveConfig, hasCloudSession, readCloudSave, startCloudSignIn, writeCloudSave } from "../../game/saves/cloudSaveClient";

export function useCloudAutosaveStatus() {
  return useSyncExternalStore(cloudAutosave.subscribe, cloudAutosave.getStatus, cloudAutosave.getStatus);
}

export function CloudAutosaveControls({ language, checkpoint, disabled, showSignIn = false }: {
  language: string;
  checkpoint?: () => SavedGameV3 | undefined;
  disabled?: boolean;
  showSignIn?: boolean;
}) {
  const status = useCloudAutosaveStatus();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const config = cloudSaveConfig();
  if (!config) return null;
  const tr = (vi: string, en: string) => language === "vi" ? vi : en;
  const signedIn = hasCloudSession();
  if (!signedIn && (showSignIn || status === "off")) {
    if (!showSignIn) return null;
    const signIn = async () => {
      setNotice("");
      setBusy(true);
      try {
        if (checkpoint && !checkpoint()) {
          setNotice(tr("Chưa lưu được tiến trình trên máy. Hãy thử lại sau đoạn thoại.", "Could not save locally. Try again after the current scene."));
          return;
        }
        await startCloudSignIn(config);
      } catch {
        setNotice(tr("Không mở được trang đăng nhập. Hãy thử lại.", "Could not open sign-in. Try again."));
      } finally {
        setBusy(false);
      }
    };
    return (
      <div className="space-y-2">
        <p className="text-sm text-zinc-300">{tr(
          "Đăng nhập để lưu tiến trình lên đám mây. Khi về menu chính, chọn Tiếp tục để quay lại chỗ đang chơi.",
          "Sign in to save your progress to the cloud. Back at the main menu, select Continue to resume.",
        )}</p>
        <button type="button" disabled={disabled || busy} onClick={() => void signIn()}
          className="min-h-10 border border-white/20 px-3 py-1 font-menu text-sm font-semibold uppercase text-[#f3efe4] hover:border-[#b9a5f5] focus-visible:outline-2 focus-visible:outline-[#b9a5f5] disabled:opacity-50">
          {tr("Đăng nhập để lưu", "Sign in to save")}
        </button>
        {notice && <p className="text-sm text-[#ddd4f5]" role="status">{notice}</p>}
      </div>
    );
  }
  const enable = async (saveImmediately: boolean) => {
    setBusy(true);
    setNotice("");
    try {
      const current = await readCloudSave(config);
      const purpose = saveImmediately
        ? tr("Lưu một bản lên đám mây ngay bây giờ.", "Save to the cloud now.")
        : tr("Tự lưu lên đám mây ở các mốc của game trong phiên đăng nhập này.", "Automatically save game checkpoints to the cloud in this sign-in session.");
      const privacy = tr(" Bản lưu có thể chứa nội dung luận văn đã nhập trong game. Không nhập thông tin thật.", " The save may include text typed into the in-game thesis. Do not enter personal information.");
      const replace = current ? tr(" Bản lưu trên đám mây hiện có sẽ được thay bằng tiến trình ở máy này.", " Progress on this device will replace the current cloud save.") : "";
      if (!window.confirm(purpose + privacy + replace)) return;
      if (!saveImmediately) {
        cloudAutosave.arm(config, current?.revision ?? null);
        return;
      }
      const save = checkpoint?.();
      if (!save) {
        setNotice(tr("Chưa thể tạo mốc lưu lúc này. Hãy thử lại sau đoạn thoại.", "Cannot create a checkpoint right now. Try again after the current scene."));
        return;
      }
      await writeCloudSave(config, current?.revision ?? null, save);
      setNotice(tr("Đã lưu lên đám mây.", "Saved to the cloud."));
    } catch (error) {
      setNotice(error instanceof Error && error.message === "conflict"
        ? tr("Một thiết bị khác vừa cập nhật bản lưu. Game không ghi đè.", "Another device just updated the cloud save. It was not overwritten.")
        : tr("Chưa đồng bộ được. Bản lưu trên máy không đổi.", "Could not sync. Your local save is unchanged."));
    } finally {
      setBusy(false);
    }
  };
  const saveNow = async () => {
    if (status === "off") { await enable(true); return; }
    setNotice("");
    if (!checkpoint?.()) {
      setNotice(tr("Chưa thể tạo mốc mới lúc này.", "Cannot create a new checkpoint right now."));
    }
    await cloudAutosave.flush();
  };
  const messages = {
    off: "",
    ready: tr("Đã bật tự lưu cho phiên này.", "Cloud autosave is on for this session."),
    queued: tr("Có mốc đang chờ đồng bộ.", "Checkpoint waiting to sync."),
    saving: tr("Đang lưu lên đám mây…", "Saving to the cloud…"),
    saved: tr("Đã lưu lên đám mây.", "Saved to the cloud."),
    retry: tr("Chưa đồng bộ. Bản lưu trên máy vẫn còn.", "Not synced yet. Your local save is still available."),
    conflict: tr("Bản lưu trên thiết bị khác đã thay đổi. Game không ghi đè.", "Another device updated the cloud save. It was not overwritten."),
    invalid: tr("Không đồng bộ được mốc này; bản lưu trên máy vẫn còn.", "This checkpoint could not be synced. Your local save is unchanged."),
    login: tr("Phiên đã hết hạn. Đăng nhập lại ở menu chính để đồng bộ.", "Session expired. Sign in again from the main menu to sync."),
  };
  const action = "min-h-8 px-2 py-1 font-menu text-xs font-semibold uppercase text-[#f3efe4] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#b9a5f5] disabled:opacity-50";
  return (
    <div className="max-w-sm border-l-2 border-[#7654d6] bg-[#15101f]/95 px-2 py-1" data-testid="cloud-autosave">
      {checkpoint && (
        <button className={action} type="button" disabled={disabled || busy || status === "saving" || status === "conflict" || status === "login"} onClick={() => void saveNow()}>
          {tr("Lưu ngay", "Save now")}
        </button>
      )}
      <button className={action} type="button" disabled={disabled || busy || status === "saving"} onClick={() => {
        if (status === "off") { void enable(false); return; }
        if (cloudAutosave.hasPending() && !window.confirm(tr("Tắt tự lưu và giữ mốc chưa đồng bộ trên máy này?", "Turn off autosave and keep the unsynced checkpoint on this device?"))) return;
        cloudAutosave.stop();
        setNotice("");
      }}>
        {status === "off" ? tr("Bật tự lưu", "Enable autosave") : tr("Tắt tự lưu", "Disable autosave")}
      </button>
      {(notice || messages[status]) && <p className="p-1 text-xs text-[#ddd4f5]" role="status">{notice || messages[status]}</p>}
    </div>
  );
}
