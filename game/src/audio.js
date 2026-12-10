// Sound, synthesised with Web Audio as it plays (no sound files): the flipper's clack, the buoy
// bumpers' pop, the slingshot's snap, a ramp's rising whoosh, the lock bell, the jackpot fanfare
// and a slow foghorn on the drain. It starts on the first key or click, as browsers require.

/** Open the audio context; called from the first user gesture. */
export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  ctx = new Context();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export const sounds = {
  flipper: () => {
    noise(0.05, 0.5, 2400, 0.8);
    tone('square', 140, 70, 0.05, 0.08);
  },
  bumper: (index) => {
    tone('sine', 520 + index * 90, 180, 0.16, 0.35);
    noise(0.04, 0.35, 3200, 1.2);
  },
  sling: () => {
    noise(0.06, 0.45, 1800, 1.5);
    tone('triangle', 300, 120, 0.08, 0.15);
  },
  lane: () => tone('sine', 880, 1320, 0.12, 0.18),
  target: () => {
    noise(0.05, 0.4, 900, 2);
    tone('square', 220, 110, 0.09, 0.08);
  },
  spinner: () => tone('triangle', 1400, 1500, 0.03, 0.06),
  rampUp: () => {
    tone('sawtooth', 160, 640, 0.55, 0.06);
    noise(0.5, 0.12, 1200, 0.6);
  },
  rampMade: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.16, 0.18, i * 0.07)),
  lock: () => [392, 523, 784, 1046].forEach((f, i) => tone('sine', f, f, 0.5, 0.2, i * 0.12)),
  jackpot: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone('square', f, f * 1.01, 0.22, 0.1, i * 0.08)),
  skill: () => [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.2, 0.18, i * 0.06)),
  plunge: (power) => noise(0.12, 0.3 + power * 0.3, 700 + power * 900, 1),
  drain: () => {
    tone('sawtooth', 110, 82, 1.1, 0.12);
    tone('sine', 55, 41, 1.2, 0.2);
  },
  save: () => [659, 784].forEach((f, i) => tone('sine', f, f, 0.18, 0.2, i * 0.1)),
  tilt: () => tone('square', 90, 60, 0.4, 0.15),
};

let ctx = null;
let master = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

/** One enveloped oscillator note: `type` wave from `from` Hz gliding to `to` Hz over `length` seconds. */
function tone(type, from, to, length, volume, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

/** A short burst of filtered noise: clicks, snaps and the rush of a ramp. */
function noise(length, volume, freq, q = 1, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * length));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < frames; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    data[i] = (seed / 0x3fffffff - 1) * (1 - i / frames);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}
