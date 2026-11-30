/**
 * Tiny synthesized audio engine (Web Audio API). No audio files are shipped,
 * so everything works offline and adds zero bytes of assets.
 */

let ctx = null;
let sfxBus = null;
let musicBus = null;

function getCtx() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC();
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.5;
    sfxBus.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Must be called from a user gesture at least once (browser autoplay policy). */
export function unlockAudio() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone({ freq, to, type = 'sine', start = 0, dur = 0.15, vol = 0.3, attack = 0.005 }) {
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(sfxBus);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const SOUNDS = {
  x: () => {
    tone({ freq: 620, to: 920, type: 'sine', dur: 0.12, vol: 0.28 });
    tone({ freq: 1240, to: 1840, type: 'sine', dur: 0.08, vol: 0.06 });
  },
  o: () => {
    tone({ freq: 520, to: 360, type: 'triangle', dur: 0.16, vol: 0.32 });
    tone({ freq: 1040, to: 720, type: 'sine', dur: 0.1, vol: 0.05 });
  },
  click: () => tone({ freq: 1400, to: 1100, type: 'sine', dur: 0.05, vol: 0.12 }),
  toggle: () => tone({ freq: 880, to: 1320, type: 'sine', dur: 0.07, vol: 0.12 }),
  undo: () => tone({ freq: 700, to: 300, type: 'sine', dur: 0.16, vol: 0.18 }),
  win: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', start: i * 0.09, dur: 0.32, vol: 0.22 }),
    );
    tone({ freq: 1567.98, type: 'sine', start: 0.36, dur: 0.6, vol: 0.08 });
  },
  lose: () => {
    [440, 392, 329.63].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', start: i * 0.13, dur: 0.34, vol: 0.2 }),
    );
  },
  draw: () => {
    tone({ freq: 587.33, type: 'sine', dur: 0.28, vol: 0.18 });
    tone({ freq: 587.33, type: 'sine', start: 0.16, dur: 0.36, vol: 0.14 });
  },
  error: () => tone({ freq: 200, to: 160, type: 'square', dur: 0.08, vol: 0.05 }),
};

export function playSound(name) {
  const c = getCtx();
  if (!c || !SOUNDS[name]) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  try {
    SOUNDS[name]();
  } catch {
    /* ignore audio failures */
  }
}

// ---------------------------------------------------------------------------
// Ambient background music: a slow, soft four-chord pad.
// ---------------------------------------------------------------------------

const CHORDS = [
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
];
const CHORD_LEN = 5.5;
let musicTimer = null;
let chordIndex = 0;
let nextChordAt = 0;

function scheduleChord(c, at) {
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.4;
  filter.connect(musicBus);
  CHORDS[chordIndex % CHORDS.length].forEach((f, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = i === 0 ? 'triangle' : 'sine';
    osc.frequency.value = f;
    osc.detune.value = (i - 1.5) * 4;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.18, at + 1.6);
    g.gain.setValueAtTime(0.18, at + CHORD_LEN - 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, at + CHORD_LEN + 1.4);
    osc.connect(g).connect(filter);
    osc.start(at);
    osc.stop(at + CHORD_LEN + 1.5);
  });
  chordIndex++;
}

export function startMusic() {
  const c = getCtx();
  if (!c || musicTimer) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setTargetAtTime(0.09, c.currentTime, 0.8);
  nextChordAt = c.currentTime + 0.05;
  const tick = () => {
    while (nextChordAt < c.currentTime + 2) {
      scheduleChord(c, nextChordAt);
      nextChordAt += CHORD_LEN;
    }
  };
  tick();
  musicTimer = setInterval(tick, 1000);
}

export function stopMusic() {
  if (!ctx || !musicTimer) return;
  clearInterval(musicTimer);
  musicTimer = null;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
}

export const isMusicPlaying = () => musicTimer != null;
