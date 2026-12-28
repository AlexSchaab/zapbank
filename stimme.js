// Hört über das Mikrofon zu, nur auf dem Gerät: misst die Lautstärke und unterscheidet zwei kurze Wörter.
// Die Wörter lernt die App vom Spieler selbst (Vorlagen). Es wird nichts aufgenommen und nichts verschickt.
const BANDS = 22, COEF = 12, FFT = 1024, WORD = 340; // ms, die für den Vergleich zählen

// Klangfarbe eines Augenblicks: Lautstärken in Hörbändern, zu wenigen Zahlen verdichtet
function maker(rate) {
  const mel = (f) => 2595 * Math.log10(1 + f / 700), hz = (m) => 700 * (10 ** (m / 2595) - 1), lo = mel(150), hi = mel(Math.min(7500, rate / 2 - 200));
  const edge = Array.from({ length: BANDS + 2 }, (_, i) => (hz(lo + ((hi - lo) * i) / (BANDS + 1)) * FFT) / rate);
  return (bins) => {
    const e = Array.from({ length: BANDS }, (_, b) => {
      let s = 1e-10; const [l, m, r] = [edge[b], edge[b + 1], edge[b + 2]];
      for (let k = Math.max(1, Math.floor(l)); k <= Math.ceil(r); k++) { const w = k < m ? (k - l) / (m - l) : (r - k) / (r - m); if (w > 0) s += w * 10 ** (Math.max(-110, bins[k]) / 10); }
      return Math.max(-100, 10 * Math.log10(s));
    });
    return Array.from({ length: COEF }, (_, c) => e.reduce((s, v, b) => s + v * Math.cos((Math.PI * (c + 1) * (b + 0.5)) / BANDS), 0) / BANDS);
  };
}
// Abstand zweier Wörter, auch wenn eines langsamer gesprochen ist
export function distance(a, b) {
  const n = a.length, m = b.length, INF = 1e9; let prev = Array(m + 1).fill(INF); prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    const row = Array(m + 1).fill(INF);
    for (let j = 1; j <= m; j++) { if (Math.abs(i / n - j / m) > 0.35) continue; let d = 0; for (let k = 0; k < COEF; k++) d += (a[i - 1][k] - b[j - 1][k]) ** 2; row[j] = Math.sqrt(d) + Math.min(prev[j], row[j - 1], prev[j - 1]); }
    prev = row;
  }
  return prev[m] / (n + m);
}
// models: { links: [Vorlagen], rechts: [Vorlagen] }. Ergebnis: das ähnlichere Wort
export function guess(frames, models) {
  const near = (list) => { const d = list.map((t) => distance(frames, t)).sort((a, b) => a - b); return (d[0] + (d[1] ?? d[0])) / 2; };
  return near(models.links) <= near(models.rechts) ? 'links' : 'rechts';
}

// Tonhöhe in Hertz oder 0, wenn kein klarer Ton da ist (Rauschen, Pusten). wave: 3072 Werte, genug für eine tiefe Männerstimme bis 62 Hertz
export function pitchOf(wave, rate) {
  const n = wave.length >> 2, x = new Float32Array(n), hz = rate / 4; for (let i = 0; i < n; i++) x[i] = (wave[i * 4] + wave[i * 4 + 1] + wave[i * 4 + 2] + wave[i * 4 + 3]) / 4;
  const lo = Math.floor(hz / 900), hi = Math.min(n >> 1, Math.ceil(hz / 62)), v = new Float32Array(hi + 2); let top = 0;
  for (let k = lo - 1; k <= hi + 1; k++) { let r = 0, m = 1e-9; for (let i = 0; i < n - k; i++) { r += x[i] * x[i + k]; m += x[i] * x[i] + x[i + k] * x[i + k]; } v[k] = (2 * r) / m; }
  for (let k = lo; k <= hi; k++) if (v[k] > v[k - 1] && v[k] >= v[k + 1]) top = Math.max(top, v[k]);
  if (top < 0.8) return 0;
  for (let k = lo; k <= hi; k++) if (v[k] > v[k - 1] && v[k] >= v[k + 1] && v[k] > top * 0.92) { const d = v[k - 1] - 2 * v[k] + v[k + 1]; return hz / (k + (d ? (0.5 * (v[k - 1] - v[k + 1])) / d : 0)); } // erste hohe Spitze, sonst landet man eine Oktave zu tief
  return 0;
}

export async function openMic() {
  const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx(); ctx.resume(); // noch im Fingertipp, sonst bleibt es auf dem iPad stumm
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { ctx.close(); throw e; }
  await ctx.resume();
  const node = ctx.createAnalyser(); node.fftSize = FFT; node.smoothingTimeConstant = 0; node.minDecibels = -110; node.maxDecibels = -10; const src = ctx.createMediaStreamSource(stream); src.connect(node);
  const deep = ctx.createAnalyser(), long = new Float32Array(4096); deep.fftSize = 4096; src.connect(deep);
  const wave = new Float32Array(FFT), bins = new Float32Array(FFT / 2), shape = maker(ctx.sampleRate);
  const mic = { level: 0, floor: -55, top: 26, onWord: null, talking: false, pitch() { if (smooth < mic.floor + 3) return 0; deep.getFloatTimeDomainData(long); const f = pitchOf(long.subarray(1024), ctx.sampleRate); if (f) sang = performance.now(); return f; }, // Tiefe Töne sind leise, darum zählt schon wenig über dem Grundrauschen
    // Tonhöhe in Halbtönen über 110 Hertz oder null. Einzelne Ausreißer fallen weg, weil der mittlere der letzten drei Töne gilt
    tone() { const f = mic.pitch(); if (!f) { if (performance.now() - sang > 250) tones = []; return null; } tones = [...tones, 12 * Math.log2(f / 110)].slice(-3); return [...tones].sort((a, b) => a - b)[tones.length >> 1]; }, stop() { cancelAnimationFrame(raf); src.disconnect(); for (const t of stream.getTracks()) t.stop(); ctx.close(); } };
  let raf, sang = -1e9, tones = [], before = [], word = null, quiet = 0, began = 0, smooth = -80, begun = performance.now();
  const listen = (now) => {
    raf = requestAnimationFrame(listen);
    node.getFloatTimeDomainData(wave); let s = 0; for (const v of wave) s += v * v; const db = 10 * Math.log10(s / FFT + 1e-9);
    // Grundrauschen: sinkt schnell mit, steigt nur langsam. In den ersten Augenblicken stellt es sich ein.
    if (now - begun < 500) mic.floor = now - begun < 60 ? db : Math.min(-28, Math.max(mic.floor * 0.8 + db * 0.2, -85)); else mic.floor += db < mic.floor ? (db - mic.floor) * 0.1 : now - sang < 200 ? 0 : mic.talking ? 0.002 : 0.02;
    smooth += (db - smooth) * (db > smooth ? 0.45 : 0.16); const over = smooth - mic.floor - 7;
    mic.top = Math.max(18, over > mic.top ? mic.top + (over - mic.top) * 0.05 : mic.top - 0.004); mic.level = Math.min(1, Math.max(0, over / mic.top)); // 0 still, 1 sehr laut
    const loud = db > mic.floor + (mic.talking ? 7 : 11);
    node.getFloatFrequencyData(bins); const f = { t: now, v: shape(bins) };
    if (!mic.talking) { before.push(f); if (before.length > 4) before.shift(); if (loud) { mic.talking = true; began = now; word = [...before]; quiet = 0; } return; }
    quiet = loud ? 0 : quiet || now;
    if (word) { word.push(f); if (now - began >= WORD || (quiet && now - quiet > 90)) { const w = word.map((k) => k.v); word = null; if (now - began > 110) mic.onWord?.(w); } }
    if (quiet && now - quiet > 110) { mic.talking = false; before = []; word = null; }
  };
  raf = requestAnimationFrame(listen);
  return mic;
}
