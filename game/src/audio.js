// WebAudio synth: every sound is a few oscillators, no audio files.
// A find chimes higher as the streak grows; a miss thuds; a hint sparkles.
let audioContext = null;

function ensureAudio() {
  if (!audioContext) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioContext = new AC();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freq, start, length, type, gainPeak) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

export function playFindChime(streak) {
  const base = 660 * Math.pow(1.059, Math.min(streak, 8));
  tone(base, 0, 0.22, 'sine', 0.18);
  tone(base * 1.5, 0.06, 0.28, 'sine', 0.14);
}

export function playMissThud() {
  tone(140, 0, 0.22, 'triangle', 0.22);
  tone(95, 0.02, 0.26, 'sine', 0.2);
}

export function playHintSparkle() {
  tone(1175, 0, 0.18, 'sine', 0.12);
  tone(1568, 0.09, 0.22, 'sine', 0.12);
  tone(2093, 0.18, 0.3, 'sine', 0.1);
}

export function playLevelFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.16));
}

export function playClick() {
  tone(880, 0, 0.08, 'sine', 0.08);
}
