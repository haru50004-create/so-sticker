// Four short paper sounds, made on the phone from noise and tones. No files, nothing to license.
// They follow the iPhone's silent switch, and need a first tap before they can play.
let ctx = null;
export function ready() {
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return;
  try { ctx ??= new A(); if (ctx.state !== 'running') ctx.resume().catch(() => { }); } catch { }
}
// [start, length, volume, filter from, filter to] of each puff of noise; [start, length, volume, from Hz, to Hz] of each tone.
const SOUND = {
  stick: { noise: [[0, .035, .5, 2600, 1200]], tone: [[0, .09, .5, 420, 190]] },
  page: { noise: [[0, .2, .6, 1500, 5200], [.13, .16, .45, 5200, 2200]] },
  write: { noise: [[0, .08, .45, 3600, 4600], [.1, .07, .4, 4600, 3400], [.19, .12, .45, 3400, 5000]] },
  stamp: { noise: [[0, .03, .35, 900, 400]], tone: [[0, .16, .8, 170, 70]] },
};
export function make(c, kind, at = c.currentTime) {
  const out = c.createGain(); out.gain.value = .5; out.connect(c.destination);
  const env = (t, len, v) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; };
  for (const [s, len, v, f1, f2] of SOUND[kind].noise || []) {
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = b; f.type = 'bandpass'; f.Q.value = .9;
    f.frequency.setValueAtTime(f1, at + s); f.frequency.linearRampToValueAtTime(f2, at + s + len); n.connect(f); f.connect(env(at + s, len, v)); n.start(at + s);
  }
  for (const [s, len, v, f1, f2] of SOUND[kind].tone || []) {
    const o = c.createOscillator(); o.frequency.setValueAtTime(f1, at + s); o.frequency.exponentialRampToValueAtTime(f2, at + s + len); o.connect(env(at + s, len, v)); o.start(at + s); o.stop(at + s + len);
  }
}
export function play(kind) { try { if (ctx?.state === 'running') make(ctx, kind); } catch { } }
