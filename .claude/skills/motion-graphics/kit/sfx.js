// Synthesises a sound-effects track from a cue list, so hits land on exact frames.
// cues: [{ t, type: 'whoosh'|'thud'|'pop'|'tick'|'rip'|'chime'|'pad', gain? }]
const SR = 48000;
module.exports = function sfx(cues, duration) {
  const out = new Float32Array(Math.ceil(SR * duration)); let s = 7;
  const noise = () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1;
  const add = (t0, len, gain, fn) => { let st = {}; for (let i = 0, a = Math.round(t0 * SR); i < len * SR; i++) { const k = a + i; if (k >= 0 && k < out.length) out[k] += gain * fn(i / SR, st); } };
  const lp = (st, x, fc) => (st.y = (st.y || 0) + (1 - Math.exp(-2 * Math.PI * fc / SR)) * (x - (st.y || 0)));
  const sin = (st, f) => Math.sin(st.p = (st.p || 0) + 2 * Math.PI * f / SR);
  const T = {
    // Quiet sustained chord under a scene: { type: 'pad', dur, notes: [Hz] }
    pad: (t, g, c) => (c.notes || [110, 164.8, 220]).forEach((f, i) => add(t, c.dur || 4, g * .05, (u, st) => (sin(st, f * (1 + .0015 * Math.sin(u * 2 + i)))) * Math.min(1, u / .8, ((c.dur || 4) - u) / .8))),
    whoosh: (t, g) => add(t - .1, .42, g * 1.1, (u, st) => lp(st, noise(), 400 + 3200 * Math.sin(Math.PI * u / .42)) * Math.sin(Math.PI * u / .42) ** 2),
    thud: (t, g) => { add(t, .35, g * .8, (u, st) => sin(st, 52 + 110 * Math.exp(-u * 38)) * Math.exp(-u * 14)); add(t, .03, g * .25, u => noise() * Math.exp(-u * 160)); },
    pop: (t, g) => add(t, .12, g * .45, (u, st) => sin(st, 380 + 2600 * u) * Math.exp(-u * 32)),
    tick: (t, g) => add(t, .03, g * .3, (u, st) => sin(st, 2100) * Math.exp(-u * 190)),
    rip: (t, g) => add(t, .5, g * .55, (u, st) => lp(st, noise(), 2400) * (.4 + .6 * Math.abs(Math.sin(u * 95))) * Math.exp(-u * 5) * Math.min(1, u * 60)),
    chime: (t, g) => [659.3, 987.8, 1318.5].forEach((f, i) => add(t + i * .06, 1.1, g * .2, (u, st) => sin(st, f) * Math.exp(-u * 5) * Math.min(1, u * 300))),
  };
  for (const c of cues) { if (!T[c.type]) throw new Error('Unknown cue type: ' + c.type); T[c.type](c.t, c.gain ?? 1, c); }
  const b = Buffer.alloc(44 + out.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + out.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(out.length * 2, 40);
  out.forEach((v, i) => b.writeInt16LE(Math.round(Math.tanh(v) * 30000), 44 + i * 2));
  return b;
};
