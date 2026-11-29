/**
 * Tiny Web Audio synth for the sorting office. No audio files, nothing to
 * license, and nothing plays unless the visitor turns sound on.
 */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Rubber stamp hitting paper: a low thump plus a short papery slap. */
export function playThunk() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.55, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.3);

  const slap = c.createBufferSource();
  slap.buffer = noiseBuffer(c, 0.08);
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  const sg = c.createGain();
  sg.gain.setValueAtTime(0.25, t);
  sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  slap.connect(filter).connect(sg).connect(c.destination);
  slap.start(t);
}

/** Envelope being picked up: a soft papery rustle. */
export function playRustle() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 0.22);
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 2600;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.09, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t);
}

/** Counter bell: two bright, short notes. */
export function playBell() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  [1318.5, 1760].forEach((freq, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const start = t + i * 0.11;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.18, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
    osc.connect(g).connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.65);
  });
}

/** Wrong drawer: a wooden rattle. */
export function playRattle() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  for (let i = 0; i < 3; i++) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "square";
    osc.frequency.value = 180 - i * 20;
    const s = t + i * 0.06;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.06, s + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.05);
    osc.connect(g).connect(c.destination);
    osc.start(s);
    osc.stop(s + 0.06);
  }
}

/** Two knocks on a wooden door. */
export function playKnock() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  [0, 0.16].forEach((offset) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, t + offset);
    osc.frequency.exponentialRampToValueAtTime(90, t + offset + 0.08);
    g.gain.setValueAtTime(0.0001, t + offset);
    g.gain.exponentialRampToValueAtTime(0.35, t + offset + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.11);
    osc.connect(g).connect(c.destination);
    osc.start(t + offset);
    osc.stop(t + offset + 0.14);
  });
}
