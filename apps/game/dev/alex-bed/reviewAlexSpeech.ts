import { ALEX_THESIS_START_VI } from "../../src/features/chapter1/alex-bed/alexSpeech";
import type { AlexBedPresentation } from "../../src/features/chapter1/alex-bed/createAlexBedPresentation";
import { mission01VoiceUrl } from "../../src/features/chapter1/voice/mission01Voice";
import { thesisExpression } from "./expressionBeats";
import { labels, type View } from "./labels";
import type { makeStage } from "./stage";

/** Opt-in, standalone review. The native media clock owns time, including
 * buffering and seeks. Never touch game playback or trigger a bed callback. */
export function reviewAlexSpeech(
  take: AlexBedPresentation, stage: ReturnType<typeof makeStage>, query: URLSearchParams,
) {
  const vi = query.get("lang") === "vi";
  const expressive = query.get("expression") !== "off";
  const ui = labels[vi ? "vi" : "en"];
  const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const voice = new Audio(mission01VoiceUrl("thesisStart", "vi"));
  const slider = element<HTMLInputElement>("timeline");
  const play = element<HTMLButtonElement>("play");
  const view = element<HTMLSelectElement>("view");
  const outfit = element<HTMLSelectElement>("outfit");
  const status = element("status");
  const duration = ALEX_THESIS_START_VI.durationMs / 1000;
  slider.min = "0";
  slider.max = String(duration);
  document.querySelector("nav")!.hidden = query.has("capture");
  element("skip").hidden = element("bones").hidden = true;
  if (!query.has("view")) view.value = "front";
  let frame = 0;
  function draw() {
    const t = voice.currentTime;
    if (voice.ended || document.hidden) take.setSpeech();
    else {
      take.setSpeech(ALEX_THESIS_START_VI, t, voice.paused);
      if (expressive) take.setExpression(thesisExpression(t));
    }
    slider.value = String(t);
    const label = expressive ? (vi ? "Lời và biểu cảm" : "Speech and expression")
      : (vi ? "Thử khớp lời" : "Speech only");
    element("marker").textContent = label + "  ·  M01 / VI";
    element("stamp").textContent = t.toFixed(2) + " / " + duration.toFixed(2) + " s";
    play.textContent = voice.paused ? ui.play : ui.pause;
    stage.render(0, view.value as View, false);
    cancelAnimationFrame(frame);
    if (!voice.paused && !voice.ended && !document.hidden) frame = requestAnimationFrame(draw);
  }
  const fail = () => {
    voice.pause();
    status.textContent = vi ? "Không phát được lời thoại." : "Cannot play the recorded line.";
    status.hidden = false;
    draw();
  };
  play.onclick = () => {
    if (!voice.paused) return voice.pause();
    status.hidden = true;
    if (voice.ended || voice.currentTime >= duration) voice.currentTime = 0;
    void voice.play().catch(error => { if (error.name !== "AbortError") fail(); });
  };
  voice.onplaying = voice.onpause = voice.onended = voice.onseeked = draw;
  voice.onerror = fail;
  slider.oninput = () => { voice.currentTime = Math.min(slider.valueAsNumber, duration); draw(); };
  view.onchange = draw;
  outfit.onchange = () => { take.setOutfit(outfit.value === "campus" ? "campus" : "home"); draw(); };
  element("reset").onclick = () => { voice.pause(); voice.currentTime = 0; draw(); };
  window.addEventListener("resize", draw);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) voice.pause();
    draw();
  });
  window.addEventListener("pagehide", () => { voice.pause(); take.setSpeech(); });
  status.hidden = true;
  draw();
}
