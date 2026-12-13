// Reuse OwlStorm's CC0 Sip and Swallow cuts (docs/assets/scene06-foley.md).
// The sip starts after the straw has reached the mouth, not while lifting.
const cues = [[2.36, "tea", .65], [3.23,"swallow",.42]] as const;
export function createCoffeeFoley() {
  let previous = -1;
  let channel: HTMLAudioElement | undefined;
  let level = 0;
  function stop(){
    channel?.pause();
    previous=-1;
  }
  return {
    stop,
    sample(seconds:number, gain:number) {
      if (!Number.isFinite(gain) || gain <= 0 || !Number.isFinite(seconds) || seconds < 0) return stop();
      const before=previous;
      previous=seconds;
      // The lab can seek, and gameplay can cold-restore or jump in from LOD.
      // Never replay earlier sounds on a scrub or a resumed late sample.
      if (before<0 || seconds<before || seconds-before>.25) {
        channel?.pause();
        return;
      }
      for(const [time,name,amount] of cues) {
        if(before>=time || seconds<time || typeof Audio==="undefined") continue;
        channel ??= new Audio();
        level=amount;
        channel.src="/audio/chapter1/rice/"+name+".mp3";
        channel.volume=level*Math.min(1,gain);
        void channel.play().catch(()=>{ /* An unavailable clip cannot block animation. */ });
      }
      if(channel) channel.volume=level*Math.min(1,gain);
    },
    dispose() { stop();channel?.removeAttribute("src");channel=undefined; },
  };
}
