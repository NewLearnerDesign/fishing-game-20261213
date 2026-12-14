// Small synthesized sounds, no audio files: a plip for the cast, a ding for
// the bite, a rising arpeggio when a fish lands in the ledger. The context
// is created on the first user gesture, as browsers require.

let ctx = null;

export function unlockAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
}

function tone(freqFrom, freqTo, seconds, type = 'sine', gain = 0.12, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export function playEvent(event) {
  if (!ctx) return;
  switch (event) {
    case 'cast': tone(620, 240, 0.28, 'sine', 0.05); break;
    case 'splash': tone(320, 90, 0.22, 'triangle', 0.1); break;
    case 'nibble': tone(880, 760, 0.09, 'sine', 0.06); break;
    case 'bite': tone(1240, 1240, 0.16, 'square', 0.05); tone(1560, 1560, 0.2, 'square', 0.05, 0.12); break;
    case 'hook': tone(440, 880, 0.18, 'triangle', 0.12); break;
    case 'run': tone(220, 160, 0.3, 'sawtooth', 0.035); break;
    case 'snap': tone(900, 120, 0.32, 'sawtooth', 0.09); break;
    case 'escape': tone(520, 260, 0.3, 'sine', 0.08); break;
    case 'buy': tone(990, 990, 0.09, 'square', 0.05); tone(1320, 1320, 0.14, 'square', 0.05, 0.09); break;
    case 'catch':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.11, i * 0.1));
      break;
    case 'summary':
      [392, 523, 659].forEach((f, i) => tone(f, f, 0.34, 'sine', 0.09, i * 0.16));
      break;
  }
}
