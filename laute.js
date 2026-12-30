// Geräusche für die Pechmomente im großen Ausbruch, alle aus Schwingungen und Rauschen gebaut
const hiss = (ctx, len) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ctx.createBufferSource(); n.buffer = b; return n; };
const curve = (p, at, pts) => pts.forEach(([t, v], i) => (i ? p.linearRampToValueAtTime(v, at + t) : p.setValueAtTime(v, at + t)));
// Stimme: Sägezahn durch die Resonanzen eines Vokals. pitch und loud sind Verläufe aus [Sekunde, Wert]
const voice = (ctx, out, at, len, pitch, loud, forms) => {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; curve(o.frequency, at, pitch); curve(g.gain, at, loud); g.connect(out);
  for (const [f0, f1, q, v] of forms) { const b = ctx.createBiquadFilter(), k = ctx.createGain(); b.type = 'bandpass'; b.Q.value = q; curve(b.frequency, at, [[0, f0], [len, f1]]); k.gain.value = v; o.connect(b).connect(k).connect(g); }
  o.start(at); o.stop(at + len);
};
const breath = (ctx, out, at, len, type, f, q, loud) => { const n = hiss(ctx, len), b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = type; b.Q.value = q; curve(b.frequency, at, f); curve(g.gain, at, loud); n.connect(b).connect(g).connect(out); n.start(at); };
// Ha … Haaa … TSCHI!
export function sneeze(ctx, out, at) {
  const A = [[760, 820, 6, 2.2], [1200, 1320, 8, 1.5], [2700, 2800, 9, 0.6]], I = [[300, 280, 5, 2], [2250, 2100, 9, 1.6], [3000, 2800, 9, 0.8]];
  voice(ctx, out, at, 0.2, [[0, 210], [0.2, 250]], [[0, 0], [0.04, 0.35], [0.14, 0.3], [0.2, 0]], A); breath(ctx, out, at, 0.22, 'bandpass', [[0, 1200], [0.22, 1700]], 1, [[0, 0], [0.05, 0.16], [0.22, 0]]);
  voice(ctx, out, at + 0.32, 0.42, [[0, 230], [0.42, 390]], [[0, 0], [0.08, 0.35], [0.34, 0.5], [0.42, 0]], A); breath(ctx, out, at + 0.32, 0.44, 'bandpass', [[0, 1300], [0.44, 2400]], 1, [[0, 0], [0.1, 0.16], [0.4, 0.3], [0.44, 0]]);
  const t = at + 0.84; breath(ctx, out, t, 0.03, 'highpass', [[0, 1500]], 0.7, [[0, 1], [0.03, 0]]); breath(ctx, out, t + 0.02, 0.24, 'bandpass', [[0, 3400], [0.24, 2700]], 1.1, [[0, 1.3], [0.1, 1.1], [0.24, 0]]);
  voice(ctx, out, t + 0.12, 0.4, [[0, 520], [0.1, 430], [0.4, 190]], [[0, 0], [0.04, 0.75], [0.2, 0.5], [0.4, 0]], I); breath(ctx, out, t + 0.2, 0.4, 'bandpass', [[0, 2400], [0.4, 900]], 0.8, [[0, 0.3], [0.4, 0]]);
}
// Pups: ein tiefer, flatternder Ton, der am Ende noch einmal hochgeht
export function toot(ctx, out, at) {
  const o = ctx.createOscillator(), flap = ctx.createOscillator(), depth = ctx.createGain(), am = ctx.createGain(), low = ctx.createBiquadFilter(), g = ctx.createGain(), pts = [[0, 95], [0.15, 120], [0.4, 82], [0.6, 100], [0.75, 70], [0.95, 150]];
  o.type = 'sawtooth'; curve(o.frequency, at, pts); flap.type = 'square'; curve(flap.frequency, at, [[0, 31], [0.4, 22], [0.95, 40]]); depth.gain.value = 0.45; am.gain.value = 0.55; flap.connect(depth).connect(am.gain);
  low.type = 'lowpass'; low.frequency.value = 900; low.Q.value = 4; curve(g.gain, at, [[0, 0], [0.03, 0.7], [0.6, 0.55], [0.74, 0.12], [0.8, 0.5], [0.95, 0]]); o.connect(am).connect(low).connect(g).connect(out); for (const n of [o, flap]) { n.start(at); n.stop(at + 0.97); }
}
