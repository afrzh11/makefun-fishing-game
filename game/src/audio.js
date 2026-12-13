// Ember Tide sound: tiny WebAudio plinks, splashes and a reel ratchet.
// No audio files — every sound is synthesized, and M mutes the lot.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.15, lowpass = 900) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast() { tone(520, 0.28, 'sine', 0.06, 180); },
  splash() { noiseBurst(0.32, 0.18, 700); tone(210, 0.18, 'sine', 0.05, 90); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1180, 0.12, 'triangle', 0.11); setTimeout(() => tone(1560, 0.14, 'triangle', 0.11), 90); },
  hook() { noiseBurst(0.2, 0.2, 1400); tone(340, 0.2, 'square', 0.05, 620); },
  reelTick() { tone(1900, 0.03, 'square', 0.018); },
  snap() { noiseBurst(0.12, 0.22, 2600); tone(1500, 0.3, 'sawtooth', 0.06, 220); },
  coin() { tone(1320, 0.09, 'triangle', 0.09); setTimeout(() => tone(1760, 0.16, 'triangle', 0.09), 80); },
  caught(rarity) {
    const base = rarity === 'legendary' ? [659, 880, 1108, 1318] : rarity === 'rare' ? [587, 880, 1174] : [523, 784];
    base.forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 110));
  },
  buy() { sfx.coin(); },
  denied() { tone(196, 0.18, 'square', 0.06); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
