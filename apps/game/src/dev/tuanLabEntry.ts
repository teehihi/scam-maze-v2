import "./tuanLab.css";
import { STREET_BEAT_MS } from "../features/chapter1/room/streetBeat";
import { landlordExpressions, type LandlordMood } from "../features/testbus/openworld/simulation/landlordFace";
import { branches, modes, readThrough, type Branch, type Mode } from "./tuanLabTakes";
import { createActorLab } from "./tuanLabStage";

const get = (id:string) => document.getElementById(id)!;
const select = (id:string) => get(id) as HTMLSelectElement;
const input = (id:string) => get(id) as HTMLInputElement;
const report = (text:string) => { get("status").textContent = text; };
const expressions: Record<LandlordMood,string> = {
  neutral:"Thư giãn",friendly:"Thân thiện",smile:"Cười",focused:"Tập trung",
  question:"Thắc mắc",surprise:"Bất ngờ",irritated:"Bực mình",serious:"Nghiêm túc",
  worried:"Lo lắng",listening:"Lắng nghe",
};
const durations: Record<Exclude<Mode,"story">,number> = {
  face:12,listen:10,phone:9,call:10.7,ledger:6,coffee:5.8,keys:6.4,
};

async function start() {
  get("actor-lab").hidden = false;
  const stage = await createActorLab(get("stage"));
  const branch = select("branch"), locale = select("locale"), mode = select("mode");
  const line = select("take"), expression = select("expression"), camera = select("camera");
  for (const [value,label] of Object.entries(branches)) branch.add(new Option(label,value));
  for (const value of Object.keys(landlordExpressions) as LandlordMood[]) expression.add(new Option(expressions[value],value));
  // Reset persisted form state (including Firefox's reload restoration).
  for (const field of document.querySelectorAll("select")) field.selectedIndex = 0;
  for (const field of document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) field.checked = true;
  const audio = new Audio();
  const seek = input("seek");
  let takes = readThrough("extend","vi");
  let take = takes[0];
  let seconds = 0, length = 0, elapsed = 0, gap = 0, playId = 0;
  let running = false, sound = false, inspect = false;
  let current: Mode = "story";

  function stop() {
    ++playId;
    stage.stopEffects();
    audio.pause();
    running = false;
    gap = 0;
    inspect = false;
    get("play").textContent = "Phát";
  }
  function blocked() {
    stop();
    report("Không phát được MP3. Kiểm tra tệp hoặc quyền âm thanh rồi nhấn Phát lại.");
  }
  function label() {
    report(current !== "story" ? "Chế độ thử động tác · Không có thoại."
      : sound ? "Bản thu gốc · " + take.id : "Thiếu bản thu · Chỉ đọc phụ đề, không thay giọng.");
  }
  function play() {
    if (seconds >= length) rewind();
    inspect = false;
    running = true;
    label();
    get("play").textContent = "Tạm dừng";
    if (sound) {
      const id = ++playId;
      report("Đang nạp bản thu…");
      void audio.play().then(()=>{
        if (id === playId) report("MP3 gốc · " + take.id);
      }).catch(()=>{ if (id === playId) blocked(); });
    }
  }
  function rewind() {
    stop();
    seconds = 0;
    if (sound) audio.currentTime = 0;
    label();
  }
  function load() {
    stop();
    audio.removeAttribute("src");
    audio.load();
    current = modes[mode.selectedIndex];
    const story = current === "story";
    take = takes[line.selectedIndex];
    sound = story && !!take.url;
    if (sound) audio.src = take.url!;
    seconds = 0;
    length = current === "story" ? take.duration : durations[current];
    seek.max = String(length);
    get("caption").hidden = !story;
    get("story").hidden = !story;
    get("face").hidden = current !== "face";
    get("focus").hidden = !story && current !== "listen" && current !== "face";
    camera.disabled = current === "face";
    get("line").textContent = take.text;
    get("speaker").textContent = take.speaker.toUpperCase() + (sound ? "" : " · CHỈ PHỤ ĐỀ");
    label();
  }
  function loadBranch(index=0) {
    takes = readThrough(branch.value as Branch,locale.value === "vi" ? "vi" : "en");
    line.replaceChildren(...takes.map((t,i)=>new Option((i+1)+" · "+t.speaker,t.id)));
    line.selectedIndex = Math.min(index,takes.length-1);
    load();
  }
  function finish() {
    seconds = length;
    if (current === "story" && input("chain").checked && line.selectedIndex < takes.length - 1) {
      gap = STREET_BEAT_MS/1000;
    } else stop();
  }
  function pause() { stop(); report("Đã dừng · Kéo thanh thời gian để xem từng khung."); }
  function background() { if (document.hidden) pause(); }
  document.addEventListener("visibilitychange",background);
  audio.onerror = () => { if (running && sound && audio.error) blocked(); };
  get("play").onclick = ()=>running ? pause() : play();
  get("rewind").onclick = rewind;
  get("reset").onclick = () => { stop(); window.location.reload(); };
  mode.onchange = ()=>{
    load();
    camera.value = current==="face" ? "face" : current==="keys" || current==="phone" ? "hands" : "eyes";
    if(current!=="story") play();
  };
  branch.onchange = ()=>loadBranch();
  locale.onchange = ()=>loadBranch(line.selectedIndex);
  line.onchange = load;
  get("blink").onclick = ()=>{ seconds=1.32; play(); };
  expression.onchange = ()=>{ if (!running) play(); };
  select("gaze").onchange = ()=>{ if (current === "face" && !running) play(); };
  seek.oninput = ()=>{
    stop();
    seconds = seek.valueAsNumber;
    if (sound) audio.currentTime = seconds;
    inspect = true;
    report("Xem khung tĩnh · Không phát âm thanh.");
  };
  loadBranch();
  document.querySelector("fieldset")!.disabled = false;
  let last = 0, samples:number[] = [];
  function tick(now:number) {
    const delta = last ? now-last : 0;
    last = now;
    if (document.hidden) { samples=[]; last=0; return; }
    const dt = Math.min(.1,delta/1000);
    elapsed += dt;
    if (running) {
      if (gap > 0) {
        gap -= delta/1000;
        if (gap <= 0) {
          if (input("chain").checked) { line.selectedIndex++; load(); play(); }
          else stop();
        }
      } else if (sound) {
        seconds = audio.currentTime;
        if (audio.ended) finish();
      } else {
        seconds += current === "story" ? delta/1000 : dt;
        if (seconds >= length) finish();
      }
    }
    const voice = sound && (inspect || (running && !gap && !audio.paused && !audio.seeking && audio.readyState>=2))
      ? take.track : undefined;
    stage.draw({ running,mode:current,branch:branch.value as Branch,dt:dt||1/60,time:elapsed,seconds,
      voice,lips:input("lips").checked,cues:input("head").checked,
      hour:Number(select("hour").value),mood:expression.value as LandlordMood,
      gaze:Number(select("gaze").value),camera:camera.value });
    seek.value = String(seconds);
    get("info").textContent = seconds.toFixed(2)+" / "+length.toFixed(2)+" s";
    if (delta>0) samples.push(delta);
    const total = samples.reduce((a,b)=>a+b,0);
    if (total>=1000) {
      samples.sort((a,b)=>a-b);
      get("stats").textContent = (1000*samples.length/total).toFixed(1)+" FPS · p95 "+
        samples[Math.ceil(samples.length*.95)-1].toFixed(1)+" ms (rAF)";
      samples=[];
    }
  }
  let raf=0;
  function next(now:number) { tick(now); raf=requestAnimationFrame(next); }
  next(performance.now());
  window.addEventListener("pagehide",event=>{
    stop();
    if (event.persisted) return;
    document.removeEventListener("visibilitychange",background);
    cancelAnimationFrame(raf);
    stage.dispose();
  });
}
if (import.meta.env.DEV) void start().catch(error=>report(String(error)));
