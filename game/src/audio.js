// Tiny WebAudio synth: no files, every sound is two oscillators.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  play: () => { tone(392, 0.12, 'triangle', 0.09); tone(587, 0.14, 'triangle', 0.07, 0, 0.05); },
  trick: () => tone(880, 0.18, 'sine', 0.08, 440),
  strike: () => tone(180, 0.12, 'square', 0.05, -90),
  hurt: () => tone(140, 0.16, 'sawtooth', 0.05, -60),
  heal: () => { tone(523, 0.14, 'sine', 0.07); tone(784, 0.18, 'sine', 0.07, 0, 0.08); },
  combo: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, 0, i * 0.06)),
  win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, 0, i * 0.11)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.08, 0, i * 0.14)),
  error: () => tone(220, 0.1, 'square', 0.04),
};
