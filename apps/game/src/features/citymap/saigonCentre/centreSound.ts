import { LINE_SPEED } from './plan';
import type { AcousticField } from './acousticField';

// Inaudible individual words. Layer softly voiced, irregular syllable envelopes
// with two formant bands and air. This uses no dialogue, user audio or network.
// Two voices share one small stereo buffer. Run it at seven different
// rates and phases so the crowd does not repeat as a single six-second
// loop. Only one seventh of the syllables need to be built on entry.
function diffuseVoices(ctx: BaseAudioContext) {
  const rate = 12000,
    count = rate * 6;
  const buffer = ctx.createBuffer(2, count, rate);
  let seed = 21991;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  // At the highest formant a full sine period spans just six samples.
  // A 4k table resolves sub-sample phase bends without per-sample trig.
  const sine = new Float32Array(4096);
  for (let i = 0; i < sine.length; i++) sine[i] = Math.sin((2 * Math.PI * i) / sine.length);
  for (let side = 0; side < 2; side++) {
    const out = buffer.getChannelData(side);
    let at = 0;
    while (at < count) {
      const n = Math.min(count - at, Math.floor(rate * (0.087 + rand() * 0.169)));
      const hz = 138 + rand() * 33,
        delta = (sine.length * hz) / rate;
      const f = Math.round((390 + rand() * 413) / hz),
        g = Math.round((1010 + rand() * 1060) / hz);
      const weight = 0.026 + 0.04 * rand(),
        slide = 0.12 * (rand() - 0.5);
      for (let i = 0; i < n; i++) {
        const t = i / n,
          p = delta * i * (1 + slide * t);
        const env = weight * Math.min(1, t * 6, (1 - t) * 3);
        out[at + i] =
          env * (sine[p & 4095] + 0.68 * sine[(f * p) & 4095] +
            0.22 * sine[(g * p) & 4095] + 0.14 * (rand() - 0.5));
      }
      at += n + Math.floor((rand() < 0.22 ? 0.21 + 0.47 * rand() : 0.016 + 0.065 * rand()) * rate);
    }
  }
  return buffer;
}

// A single bus under SaigonStreetAudio's existing unlocked effects master.
// The dry street mix and this bus never share a feedback path.
function makeInteriorBus(master: GainNode) {
  const ctx = master.context;
  const loops: AudioScheduledSourceNode[] = [];
  const all: AudioNode[] = [];
  function keep<T extends AudioNode>(n: T) {
    all.push(n);
    return n;
  }
  function gain(to: AudioNode, value = 0) {
    const g = keep(ctx.createGain());
    g.gain.value = value;
    g.connect(to);
    return g;
  }
  const main = gain(master),
    wet = gain(main),
    room = gain(main, 1);
  // Staggered early returns on opposite sides, with a damped, stable tail.
  for (const [time, side] of [
    [0.041, -0.7],
    [0.067, 0.68],
  ]) {
    const delay = keep(ctx.createDelay(0.1));
    delay.delayTime.value = time;
    const pan = keep(ctx.createStereoPanner());
    pan.pan.value = side;
    const damping = keep(ctx.createBiquadFilter());
    damping.type = 'lowpass';
    damping.frequency.value = 2580;
    room.connect(delay).connect(damping).connect(pan).connect(wet);
    damping.connect(gain(delay, 0.52));
  }
  const noise = ctx.createBuffer(1, 24000, 12000);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function loop(data: AudioBuffer, target: AudioNode, rate = 1, offset = 0) {
    const src = keep(ctx.createBufferSource());
    src.buffer = data;
    src.playbackRate.value = rate;
    src.loop = true;
    src.connect(target);
    src.start(0, offset);
    loops.push(src);
  }
  function filter(to: AudioNode, f: number, q: number) {
    const b = keep(ctx.createBiquadFilter());
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(to);
    return b;
  }
  function hum(to: AudioNode, hz: number, amplitude: number) {
    const o = keep(ctx.createOscillator());
    o.frequency.value = hz;
    o.connect(gain(to, amplitude));
    o.start();
    loops.push(o);
  }
  const air = gain(main),
    crowd = gain(room),
    drive = gain(room),
    slide = gain(room);
  loop(noise, filter(air, 242, 0.92), 0.83);
  const voices = diffuseVoices(ctx);
  const pitches = [0.708, 0.813, 0.916, 0.991, 1.107, 1.252, 1.391];
  for (const [i, speed] of pitches.entries()) loop(voices, crowd, speed, i * 0.849);
  loop(noise, filter(slide, 1050, 1.48), 1.31);
  const machine = keep(ctx.createStereoPanner());
  machine.connect(room);
  const steps = gain(machine);
  loop(noise, filter(steps, 626, 2.6), 0.92);
  hum(steps, 96.25, 0.31);
  hum(steps, 145, 0.12);
  // Link pitch is 0.4 m and nominal travel is 0.61 m/s.
  const chain = keep(ctx.createOscillator());
  chain.frequency.value = LINE_SPEED / 0.4;
  const pulse = filter(steps, 1820, 2.2);
  const grit = gain(pulse, 0.32);
  const amount = keep(ctx.createGain());
  amount.gain.value = 0.17;
  chain.connect(amount).connect(grit.gain);
  chain.start();
  loops.push(chain);
  loop(noise, grit, 0.79);
  hum(drive, 74, 0.51);
  hum(drive, 148, 0.18);
  loop(noise, filter(drive, 358, 1.3), 0.66);

  // One-shots release all their nodes on end. Unmount can also stop them
  // immediately, including the delayed toe strike from the final footfall.
  const pending = new Set<AudioScheduledSourceNode>();
  function transient(freq: number, volume: number, length: number, offset: number, pan: number, noiseQ?: number) {
    const source = noiseQ ? ctx.createBufferSource() : ctx.createOscillator();
    const at = ctx.currentTime + offset;
    const env = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    const filter = noiseQ ? ctx.createBiquadFilter() : undefined;
    stereo.pan.value = pan;
    if ('buffer' in source && filter) {
      source.buffer = noise;
      source.playbackRate.value = 0.91 + 0.18 * Math.random();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = noiseQ!;
      source.connect(filter).connect(env);
    } else if ('frequency' in source) {
      source.frequency.value = freq;
      source.connect(env);
    }
    env.gain.value = 0;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + 0.004);
    env.gain.exponentialRampToValueAtTime(0.00001, at + length);
    env.connect(stereo).connect(room);
    pending.add(source);
    source.onended = () => {
      pending.delete(source);
      source.disconnect();
      filter?.disconnect();
      env.disconnect();
      stereo.disconnect();
    };
    source.start(at);
    source.stop(at + length + 0.01);
  }
  const prior = new Map<AudioParam, number>();
  function target(p: AudioParam, n: number, t = 0.16) {
    if (Math.abs((prior.get(p) ?? -10) - n) < 0.0001) return;
    prior.set(p, n);
    p.setTargetAtTime(n, ctx.currentTime, t);
  }
  let nextClink = ctx.currentTime + 0.87,
    left = false;
  function update(f: AcousticField) {
    target(main.gain, 0.92, 0.1);
    target(air.gain, 0.068 * f.air);
    target(crowd.gain, 0.32 * f.crowd, 0.36);
    target(wet.gain, 0.36 * f.tail);
    target(steps.gain, 0.055 * f.stairs);
    target(machine.pan, f.pan);
    target(drive.gain, 0.05 * f.motor, 0.08);
    target(slide.gain, 0.059 * f.door, 0.07);
    if (f.crockery > 0.08 && ctx.currentTime > nextClink) {
      nextClink = ctx.currentTime + 1.3 + (1.1 + Math.random() * 4) / (0.45 + f.crockery);
      const pan = Math.random() * 1.5 - 0.75,
        pitch = 1800 + Math.random() * 580,
        volume = 0.009 * f.crockery;
      transient(pitch, volume, 0.25, 0, pan);
      transient(pitch * 1.63, volume * 0.64, 0.16, 0.002, pan);
      transient(pitch * 0.93, volume * 0.47, 0.18, 0.066, pan);
      transient(930, volume * 2, 0.1, 0, pan, 1.5);
    }
  }
  function footstep(surface: AcousticField['surface']) {
    left = !left;
    const pan = left ? -0.13 : 0.13;
    const muted = surface === 'carpet',
      metal = surface === 'metal',
      wood = surface === 'wood';
    const scale = 0.94 + 0.11 * Math.random();
    transient((wood ? 151 : metal ? 270 : 196) * scale, muted ? 0.16 : 0.31, 0.18, 0, pan, 1.28);
    transient((metal ? 3600 : wood ? 1160 : 2310) * scale, muted ? 0.01 : metal ? 0.076 : 0.054, 0.079, 0.005, pan, 1.09);
    transient((surface === 'paving' ? 1490 : 980) * scale, muted ? 0.018 : 0.058, 0.079, 0.067, pan, 0.76);
    if (metal || wood) transient((metal ? 791 : 228) * scale, 0.018, metal ? 0.24 : 0.1, 0.009, pan);
  }
  function dispose() {
    for (const s of [...loops, ...pending]) {
      s.stop();
      s.disconnect();
    }
    for (const node of all) node.disconnect();
    loops.length = 0;
    pending.clear();
    all.length = 0;
    prior.clear();
  }
  return { update, footstep, dispose, fade: () => target(main.gain, 0, 0.12) };
}

export function centreSound(read: () => AcousticField | undefined) {
  let field: AcousticField | undefined, bus: ReturnType<typeof makeInteriorBus> | undefined;
  let silence = 0,
    steps = 0,
    retired = false;
  return {
    update(master: GainNode, enabled: boolean) {
      if (retired) return 1;
      field = enabled ? read() : undefined;
      if (!field) {
        if (bus) {
          const now = master.context.currentTime;
          if (!silence) {
            bus.fade();
            silence = now + 0.85;
          }
          if (now >= silence) {
            bus.dispose();
            bus = undefined;
          }
        }
        return 1;
      }
      silence = 0;
      bus ??= makeInteriorBus(master);
      bus.update(field);
      return field.street;
    },
    footstep() {
      if (!field || !bus) return false;
      bus.footstep(field.surface);
      steps++;
      return true;
    },
    state: () => ({ field, active: !!bus, steps }),
    dispose() {
      retired = true;
      bus?.dispose();
      bus = undefined;
      field = undefined;
    },
  };
}
