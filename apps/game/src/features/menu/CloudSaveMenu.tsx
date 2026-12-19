import { useEffect, useRef, useState } from "react";
import {
  cloudSaveConfig, deleteCloudSave, endCloudSession, finishCloudSignIn,
  hasCloudSession, readCloudSave, startCloudSignIn, writeCloudSave,
} from "../../game/saves/cloudSaveClient";
import { parseSaveEnvelopeV3, type SavedGame, type SaveGameSource } from "../../game/saves/saveGame";

export function CloudSaveMenu({ source, onContinue, language }: {
  source: SaveGameSource;
  onContinue: (save: SavedGame) => void;
  language: string;
}) {
  const [config] = useState(cloudSaveConfig);
  const [signed, setSigned] = useState(hasCloudSession);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const started = useRef(false);
  const vi = language === "vi";
  const tr = (a: string, b: string) => vi ? a : b;

  useEffect(() => {
    if (!config || started.current) return;
    started.current = true;
    void finishCloudSignIn(config).then((ok) => { if (ok) setSigned(true); }).catch(() =>
      setStatus(language === "vi" ? "Đăng nhập chưa xong. Thử lại." : "Sign-in did not finish. Try again."));
  }, [config, language]);
  if (!config) return null;

  const run = async (action: "upload" | "continue" | "delete") => {
    setBusy(true);
    setStatus("");
    try {
      const local = action === "upload" ? source.read() : null;
      if (local && local.status !== "valid") {
        setStatus(tr("Máy này chưa có bản lưu hợp lệ.", "No valid save on this device."));
        return;
      }
      const current = await readCloudSave(config);
      const when = current ? new Date(current.updatedAt).toLocaleString(language) : "";
      if (action === "upload" && local?.status === "valid") {
        const prompt = tr(
          "Sao lưu tiến trình và nội dung luận văn bạn đã gõ trong game. Không nhập thông tin thật. ",
          "This backs up game progress and any thesis text typed in the game. Do not include personal information. ",
        ) + (current ? tr("Bản sao lưu hiện tại sẽ bị thay thế: ", "This replaces the cloud save dated ") + when : "");
        if (!window.confirm(prompt)) return;
        await writeCloudSave(config, current?.revision ?? null, local.save);
        setStatus(tr("Đã sao lưu. Đăng nhập cùng tài khoản trên máy khác để chơi tiếp.", "Saved. Sign in with the same account on another device to continue."));
      } else {
        if (!current) {
          setStatus(tr("Tài khoản này chưa có bản sao lưu.", "This account has no cloud save."));
          return;
        }
        if (action === "delete") {
          if (!window.confirm(tr("Xóa bản lưu đám mây? Bản trên máy vẫn giữ nguyên.", "Delete the cloud save? The local save stays unchanged."))) return;
          await deleteCloudSave(config, current.revision);
          setStatus(tr("Đã xóa bản lưu đám mây.", "Cloud save deleted."));
          return;
        }
        const result = parseSaveEnvelopeV3(current.save);
        if (result.status !== "valid") throw new Error("invalid");
        if (!window.confirm(tr("Chơi tiếp từ bản ", "Continue from the save dated ") + when +
             tr("? Sau khi chơi, game có thể lưu tiến trình mới đè lên bản trên máy này.",
               "? As you play, autosave may replace the existing local progress on this device."))) return;
        onContinue(result.save);
      }
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (code === "login") setSigned(false);
      setStatus(code === "conflict" ? tr("Bản sao lưu vừa đổi ở máy khác. Kiểm tra lại.", "Another device updated the cloud save. Check again.")
        : code === "too-large" ? tr("Bản lưu vượt 50 KiB.", "This save exceeds 50 KiB.")
        : code === "login" ? tr("Phiên đăng nhập hết hạn.", "Sign-in expired.")
        : code === "invalid" ? tr("Bản lưu không khớp phiên bản game.", "This save is not compatible with the game.")
        : tr("Chưa kết nối được. Bản lưu trên máy không đổi.", "Could not connect. The local save was not changed."));
    } finally { setBusy(false); }
  };
  const button = "rounded border border-white/30 px-2 py-1 hover:bg-white/15 focus:outline-2 focus:outline-white";
  return <aside aria-label={tr("Lưu đám mây", "Cloud save")} className="absolute right-3 top-3 z-30 max-w-xs rounded bg-black/85 p-3 text-xs text-white">
    <div className="flex flex-wrap gap-1.5">
      {signed ? <>
        <button type="button" className={button} disabled={busy} onClick={() => void run("upload")}>{tr("Sao lưu", "Back up")}</button>
        <button type="button" className={button} disabled={busy} onClick={() => void run("continue")}>{tr("Chơi tiếp từ đám mây", "Cloud continue")}</button>
        <button type="button" className={button} disabled={busy} onClick={() => void run("delete")}>{tr("Xóa bản cloud", "Delete cloud save")}</button>
        <button type="button" className={button} disabled={busy} onClick={() => endCloudSession(config)}>{tr("Đăng xuất", "Sign out")}</button>
      </> : <button type="button" className={button} onClick={() =>
         void startCloudSignIn(config).catch(() => setStatus(tr("Không mở được đăng nhập.", "Could not start sign-in.")))}>
        {tr("Đăng nhập để lưu đám mây", "Sign in for cloud saves")}
      </button>}
    </div>
    <p className="mt-1" role="status">{busy ? tr("Đang kết nối…", "Connecting…") : status}</p>
  </aside>;
}
