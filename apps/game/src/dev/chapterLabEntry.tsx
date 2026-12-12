import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import type { GameSettings } from "@scammaze/shared-types";
import { DEFAULT_SETTINGS } from "../app/settingsStorage";
import { RoomChapterPage, type RoomEntryStatus } from "../features/chapter1/room/RoomChapterPage";
import type { ChapterSession } from "../game/chapters/chapterSession";
import type { SaveGameSource } from "../game/saves/saveGame";
import { i18n, initI18n, applyLocale } from "../i18n";
import { labScenes, makeLabSession, type LabOptions } from "./chapterLabSessions";
import { riceMenu } from "../game/narrative/chapter1/riceMeal";
import "../styles/index.css";

const disabledSave: SaveGameSource = {
  read: () => ({ status: "none" }),
  // The lab does not have persistent save slots, even when the real HUD asks to checkpoint.
  clear: () => true,
};

function FrameClock() {
  const [sample, setSample] = useState("Đang lấy mẫu…");
  useEffect(() => {
    let start = 0, last = 0, frame = 0, samples: number[] = [];
    const tick = (now: number) => {
      if (document.hidden) { start = last = 0; samples = []; }
      else {
        if (!start) start = now;
        if (last) samples.push(now-last);
        if (now-start >= 1000 && samples.length) {
          const fps = Math.round(1000*samples.length / (now-start));
          const ordered = [...samples].sort((a,b)=>a-b);
          const p95 = ordered[Math.min(ordered.length-1,Math.floor(ordered.length*.95))];
          setSample(`${fps} FPS · p95 ${p95.toFixed(1)} ms (rAF)`);
          start = now;
          samples = [];
        }
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <output className="fixed right-3 top-3 z-[10001] rounded bg-black/80 px-3 py-2 text-xs font-mono text-white pointer-events-none">{sample}</output>;
}

function ChapterLab() {
  const [options, update] = useState<LabOptions>({scene:"00",light:"authored",meal:"empty",dish:"pork",paidDeposit:false});
  const [settings, setSettings] = useState<GameSettings>({...DEFAULT_SETTINGS,language:"vi",graphicsQuality:"low"});
  const [run, setRun] = useState<{id:number;session:ChapterSession}|null>(null);
  const [panel, setPanel] = useState(true);
  const [stats, setStats] = useState(false);
  const [entry, setEntry] = useState<RoomEntryStatus>();
  const [error, setError] = useState("");
  const vi = settings.language === "vi";
  useEffect(() => { applyLocale(settings.language); }, [settings.language]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.code !== "F2" || event.repeat) return;
      event.preventDefault();
      if (document.pointerLockElement) document.exitPointerLock();
      setPanel(value=>!value);
    };
    window.addEventListener("keydown",key,true);
    return ()=>window.removeEventListener("keydown",key,true);
  }, []);
  function start() {
    try {
      const session = makeLabSession(options);
      setRun(old=>({id:(old?.id??0)+1,session}));
      setEntry(undefined);
      setError("");
      setPanel(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }
  return <>
    {run && <div className="fixed inset-0">
      <RoomChapterPage key={run.id} session={run.session} settings={settings} saveSource={disabledSave}
        onEntryStatus={setEntry} onReturnToMenu={()=>setPanel(true)}
        onUpdateSettings={patch=>setSettings(previous=>({...previous,...patch}))} />
    </div>}
    {stats && run && <FrameClock/>}
    {!panel && entry?.phase !== "ready" && <div className="fixed top-4 left-4 z-[10000] rounded bg-slate-950/90 px-3 py-2 text-sm text-white pointer-events-none">
      {entry?.error ? entry.error.message : vi ? "Đang tải cảnh · F2 mở lab" : "Loading scene · F2 opens lab"}
    </div>}
    {panel && <div className="fixed inset-0 z-[10000] grid place-items-center overflow-auto bg-slate-950/85 p-4 text-slate-100">
      <form onSubmit={event=>{event.preventDefault();start();}} className="w-full max-w-xl space-y-4 rounded-2xl border border-slate-600 bg-slate-900 p-5 shadow-2xl">
        <header>
          <p className="text-xs tracking-widest text-emerald-300">SCAMMAZE V2 · DEVELOPMENT ONLY</p>
          <h1 className="mt-1 text-xl font-semibold">{vi?"Phòng kiểm thử Chapter 1":"Chapter 1 Lab"}</h1>
          <p className="mt-1 text-sm text-slate-300">{vi?"Chạy cảnh bằng game thật. Điểm bắt đầu của lab không ghi đè save. F2 mở lại bảng này.":"Uses the real game. Lab starts do not overwrite saves. Press F2 to reopen this panel."}</p>
        </header>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&_select]:block [&_select]:w-full [&_select]:rounded-lg [&_select]:bg-slate-800 [&_select]:p-2">
          <label>{vi?"Phân cảnh":"Scene"}
            <select value={options.scene} onChange={event=>update({...options,scene:event.currentTarget.value as LabOptions["scene"]})}>
              {labScenes.map(([scene,vn,en])=><option key={scene} value={scene}>{scene} · {vi?vn:en}</option>)}
            </select>
          </label>
          <label>{vi?"Ngôn ngữ":"Language"}
            <select value={settings.language} onChange={event=>setSettings(previous=>({...previous,language:event.target.value==="en"?"en":"vi"}))}>
              <option value="vi">Tiếng Việt</option><option value="en">English</option>
            </select>
          </label>
          <label>{vi?"Ánh sáng":"Lighting"}
            <select value={options.light} onChange={event=>update({...options,light:event.currentTarget.value as LabOptions["light"]})}>
              <option value="authored">{vi?"Giờ kịch bản":"Story time"}</option>
              <option value="day">{vi?"12:00 trưa (ghi đè)":"12:00 noon (override)"}</option>
              <option value="night">{vi?"21:00 tối (ghi đè)":"21:00 night (override)"}</option>
            </select>
          </label>
          <label>{vi?"Món ăn":"Meal item"}
            <select value={options.dish} onChange={event=>update({...options,dish:event.currentTarget.value as LabOptions["dish"]})}>
              {Object.entries(riceMenu).map(([id,dish])=><option key={id} value={id}>{dish[vi?"vi":"en"]}</option>)}
            </select>
          </label>
          <label>{vi?"Trạng thái đĩa cơm":"Plate state"}
            <select value={options.meal} onChange={event=>update({...options,meal:event.currentTarget.value as LabOptions["meal"]})}>
              <option value="empty">{vi?"Chưa gọi món":"No order"}</option>
              <option value="full">{vi?"Đĩa đầy":"Full plate"}</option>
              <option value="half">{vi?"Đã ăn 3/6 lượt":"3/6 bites taken"}</option>
              <option value="finished">{vi?"Đã ăn xong":"Finished"}</option>
            </select>
          </label>
          <div className="space-y-2 self-end">
            <label className="block"><input type="checkbox" checked={options.paidDeposit} onChange={event=>update({...options,paidDeposit:event.currentTarget.checked})}/> {vi?"Nhánh đã chuyển cọc":"Deposit paid branch"}</label>
            <label className="block"><input type="checkbox" checked={stats} onChange={event=>setStats(event.currentTarget.checked)}/> FPS / frame time</label>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="rounded-lg bg-emerald-300 px-4 py-3 font-semibold text-slate-950">{run?(vi?"Nạp lại phân cảnh":"Reset scene"):(vi?"Vào phân cảnh":"Open scene")}</button>
          {run && <button type="button" onClick={()=>setPanel(false)} className="rounded-lg border border-slate-400 px-4 py-3">{vi?"Quay lại game":"Return to the game"}</button>}
        </div>
      </form>
    </div>}
  </>;
}

if (import.meta.env.DEV) {
  initI18n("vi");
  const root = document.getElementById("root");
  if (root) createRoot(root).render(<I18nextProvider i18n={i18n}><ChapterLab/></I18nextProvider>);
}
