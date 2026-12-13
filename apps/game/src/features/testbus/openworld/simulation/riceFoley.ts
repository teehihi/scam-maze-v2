// Short CC0 recordings; provenance and exact edits in docs/assets/scene06-foley.md.
// Use one channel per active order. No overlapping chews on interrupted/repeated input.
const levels = {
  serve: .57, 'ceramic-1': .56, 'ceramic-2': .49, 'chew-1': .43, 'chew-2': .63, swallow: .61, tea: .65, pour: .36,
};
type Clip = keyof typeof levels;

export function createRiceFoley() {
  const clips = new Map<Clip, HTMLAudioElement>();
  let active: HTMLAudioElement | undefined;
  let scale = 1, volume = 0, variant = 0;
  function stop() {
    active?.pause();
    active = undefined;
  }
  function play(name: Clip) {
    stop();
    const clip = clips.get(name);
    if (!clip || volume <= 0) return;
    active = clip;
    scale = levels[name];
    clip.volume = volume * scale;
    clip.currentTime = 0;
    void clip.play().catch(() => { /* Muted or blocked playback must not delay a bite. */ });
  }
  return {
    setGain(gain: number) {
      volume = Number.isFinite(gain) ? Math.max(0, Math.min(1, gain)) : 0;
      if (volume > 0 && !clips.size && typeof Audio !== 'undefined') {
        for (const id of Object.keys(levels) as Clip[]) {
          const clip = new Audio('/audio/chapter1/rice/' + id + '.mp3');
          clip.preload = 'auto';
          clips.set(id, clip);
        }
      }
      if (active) active.volume = volume * scale;
    },
    playCue(cue: 'set-down' | 'scoop' | 'chew' | 'swallow' | 'tea' | 'pour') {
      if (cue === 'scoop') variant ^= 1;
      play(cue === 'set-down' ? 'serve' : cue === 'scoop' ? (variant ? 'ceramic-1' : 'ceramic-2')
        : cue === 'chew' ? (variant ? 'chew-1' : 'chew-2') : cue);
    },
    stop,
    dispose() {
      stop();
      for (const clip of clips.values()) clip.removeAttribute('src');
      clips.clear();
    },
  };
}
