import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Cloud, CloudUpload, Download, LogOut, Trash2 } from "lucide-react";
import {
  cloudSaveConfig, deleteCloudSave, endCloudSession, finishCloudSignIn,
  hasCloudSession, readCloudSave, startCloudSignIn, writeCloudSave,
} from "../../game/saves/cloudSaveClient";
import { cloudAutosave } from "../../game/saves/cloudAutosave";
import { CloudAutosaveControls, useCloudAutosaveStatus } from "./CloudAutosaveControls";
import { parseSaveEnvelopeV3, type SavedGame, type SaveGameSource } from "../../game/saves/saveGame";

export function CloudSaveMenu({ source, onContinue, onCloudCheckpoint, language }: {
  source: SaveGameSource;
  onContinue: (save: SavedGame) => void;
  onCloudCheckpoint?: (save: SavedGame | null) => void;
  language: string;
}) {
  const [config] = useState(cloudSaveConfig);
  const [signed, setSigned] = useState(hasCloudSession);
  const saveStatus = useCloudAutosaveStatus();
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [status, setStatus] = useState("");
  const started = useRef(false);
  const checkpointVersion = useRef(0);
  const vi = language === "vi";
  const tr = (a: string, b: string) => vi ? a : b;

  useEffect(() => {
    if (!config || started.current) return;
    started.current = true;
    void finishCloudSignIn(config).then((ok) => { if (ok) setSigned(true); }).catch(() =>
      setStatus(language === "vi" ? "Đăng nhập chưa xong. Thử lại." : "Sign-in did not finish. Try again."));
  }, [config, language]);
  useEffect(() => {
    if (!onCloudCheckpoint) return;
    if (!config || !signed) {
      onCloudCheckpoint(null);
      return;
    }
    let active = true;
    const version = checkpointVersion.current;
    void readCloudSave(config).then((current) => {
      if (!active || version !== checkpointVersion.current) return;
      const result = current && parseSaveEnvelopeV3(current.save);
      onCloudCheckpoint(result?.status === "valid" ? result.save : null);
    }).catch(() => {
      if (active && version === checkpointVersion.current) onCloudCheckpoint(null);
    });
    return () => { active = false; };
  }, [config, signed, onCloudCheckpoint]);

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
        cloudAutosave.stop();
        await writeCloudSave(config, current?.revision ?? null, local.save);
        checkpointVersion.current++;
        onCloudCheckpoint?.(local.save);
        setStatus(tr("Đã sao lưu. Đăng nhập cùng tài khoản trên máy khác để chơi tiếp.", "Saved. Sign in with the same account on another device to continue."));
      } else {
        if (!current) {
          setStatus(tr("Tài khoản này chưa có bản sao lưu.", "This account has no cloud save."));
          return;
        }
        if (action === "delete") {
          if (!window.confirm(tr("Xóa bản lưu đám mây? Bản trên máy vẫn giữ nguyên.", "Delete the cloud save? The local save stays unchanged."))) return;
          cloudAutosave.stop();
          await deleteCloudSave(config, current.revision);
          checkpointVersion.current++;
          onCloudCheckpoint?.(null);
          setStatus(tr("Đã xóa bản lưu đám mây.", "Cloud save deleted."));
          return;
        }
        const result = parseSaveEnvelopeV3(current.save);
        if (result.status !== "valid") throw new Error("invalid");
        if (!window.confirm(tr("Chơi tiếp từ bản ", "Continue from the save dated ") + when +
             tr("? Sau khi chơi, game có thể lưu tiến trình mới đè lên bản trên máy này.",
               "? As you play, autosave may replace the existing local progress on this device."))) return;
        cloudAutosave.stop();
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
  const label = signed ? tr("Lưu đám mây", "Cloud save") : tr("Đăng nhập để lưu đám mây", "Sign in for cloud saves");
  const manualBusy = busy || saveStatus === "saving";
  const statusText = busy ? tr("Đang kết nối…", "Connecting…") : status;
  const actionButton = "group flex min-h-11 w-full items-center gap-2.5 border-l-2 border-transparent px-3 py-2 text-left font-menu text-xs font-semibold uppercase leading-tight tracking-[0.05em] text-[#f3efe4] hover:border-[#7654d6] hover:bg-[#f3efe4] hover:text-[#15101f] focus-visible:border-[#7654d6] focus-visible:bg-[#f3efe4] focus-visible:text-[#15101f] focus-visible:outline-none disabled:cursor-wait disabled:opacity-50";

  return (
    <aside
      aria-label={tr("Lưu đám mây", "Cloud save")}
      data-menu-widget="cloud-save"
      className="absolute z-10 flex flex-col-reverse items-end gap-1.5"
      style={{
        right: "max(clamp(12px, 3.5vw, 60px), calc(env(safe-area-inset-right, 0px) + 12px))",
        bottom: "max(clamp(10px, 3.4vh, 38px), calc(env(safe-area-inset-bottom, 0px) + 8px))",
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !signed || !expanded) return;
        event.preventDefault();
        event.stopPropagation();
        setExpanded(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={signed ? expanded : undefined}
        aria-controls={signed ? panelId : undefined}
        className="group flex min-h-11 max-w-[50vw] items-center gap-2 border border-[#b9a5f5]/30 border-l-2 border-l-[#7654d6] bg-[#15101f]/95 px-3 py-2 text-left font-menu text-xs font-semibold uppercase leading-tight tracking-[0.08em] text-[#f3efe4] shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-colors hover:bg-[#f3efe4] hover:text-[#15101f] focus-visible:bg-[#f3efe4] focus-visible:text-[#15101f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b9a5f5]"
        onClick={() => {
          if (signed) { setExpanded((open) => !open); return; }
          void startCloudSignIn(config).catch(() => setStatus(tr("Không mở được đăng nhập.", "Could not start sign-in.")));
        }}
      >
        <Cloud size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
        <span>{label}</span>
        {signed && (expanded
          ? <ChevronDown size={14} className="shrink-0" aria-hidden="true" />
          : <ChevronUp size={14} className="shrink-0" aria-hidden="true" />)}
      </button>
      {signed && (
        <div
          id={panelId}
          hidden={!expanded}
          className="w-[min(18rem,50vw)] overflow-y-auto overscroll-contain border border-[#b9a5f5]/25 border-t-[#7654d6] bg-[#15101f]/95 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.55)]"
          style={{ maxHeight: "min(22rem, calc(100dvh - 84px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)))" }}
        >
          <button type="button" className={actionButton} disabled={manualBusy} onClick={() => void run("upload")}>
            <CloudUpload size={15} className="shrink-0" aria-hidden="true" />{tr("Sao lưu", "Back up")}
          </button>
          <button type="button" className={actionButton} disabled={manualBusy} onClick={() => void run("continue")}>
            <Download size={15} className="shrink-0" aria-hidden="true" />{tr("Chơi tiếp từ đám mây", "Cloud continue")}
          </button>
          <div className="mx-3 my-1 h-px bg-gradient-to-r from-[#7654d6]/80 to-transparent" aria-hidden="true" />
          <button type="button" className={actionButton} disabled={manualBusy} onClick={() => void run("delete")}>
            <Trash2 size={15} className="shrink-0" aria-hidden="true" />{tr("Xóa bản cloud", "Delete cloud save")}
          </button>
          <button type="button" className={actionButton} disabled={manualBusy} onClick={() => {
            if (cloudAutosave.hasPending() && !window.confirm(tr("Đăng xuất và giữ mốc chưa đồng bộ trên máy này?", "Sign out and keep the unsynced checkpoint on this device?"))) return;
            cloudAutosave.stop();
            checkpointVersion.current++;
            onCloudCheckpoint?.(null);
            endCloudSession(config);
          }}>
            <LogOut size={15} className="shrink-0" aria-hidden="true" />{tr("Đăng xuất", "Sign out")}
          </button>
          <CloudAutosaveControls language={language} disabled={manualBusy} />
          {statusText && <p className="px-3 pt-1 pb-2 text-[11px] leading-snug text-[#ddd4f5]" role="status">{statusText}</p>}
        </div>
      )}
      {!signed && statusText && (
        <p className="max-w-[50vw] bg-[#15101f]/95 px-2 py-1 text-right text-[11px] leading-tight text-[#ddd4f5]" role="status">{statusText}</p>
      )}
    </aside>
  );
}
