// Auftakt beim Öffnen: Emil trommelt, die vier Karten fliegen herein, dann Fanfare und Name. Rund vier Sekunden, Tippen überspringt.
// Bild und Musik laufen nach derselben Uhr. Solange der Browser noch keinen Ton erlaubt, wartet Emil auf den ersten Tipp.
import { COLORS } from './bank.js';
import { drawEmil } from './games.js';
import { TAU, sin, cos, min, max, random, circle, oval, box, poly, line } from './draw.js';

const TAM = [0.1, 0.32, 0.72, 0.94], TAMBA = [1.34, 1.49, 1.64, 1.86, 2.01, 2.16], ROLL = Array.from({ length: 7 }, (_, i) => 2.34 + i * 0.055), BANG = 2.78, END = 4.4;
const HITS = [...TAM.map((t, i) => [t, i % 2 ? 128 : 92, 0.9]), ...TAMBA.map((t, i) => [t, [150, 150, 105][i % 3], i % 3 === 2 ? 0.85 : 0.6]), ...ROLL.map((t, i) => [t, 165, 0.25 + i * 0.07]), [BANG, 62, 1]];
const back = (k) => { k = min(1, max(0, k)); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; }; // schießt kurz übers Ziel hinaus

function music(ctx) {
  const out = ctx.createGain(), t0 = ctx.currentTime + 0.03; out.gain.value = 0.8; const squeeze = ctx.createDynamicsCompressor(); out.connect(squeeze).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  const hush = (at, len, vol, type, freq) => { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t0 + at); g.gain.exponentialRampToValueAtTime(0.001, t0 + at + len); n.connect(f).connect(g).connect(out); n.start(t0 + at); n.stop(t0 + at + len); };
  const note = (f, at, len, vol, type = 'sawtooth') => { const o = ctx.createOscillator(), g = ctx.createGain(), low = ctx.createBiquadFilter(), t = t0 + at; o.type = type; o.frequency.value = f; low.type = 'lowpass'; low.frequency.setValueAtTime(700, t); low.frequency.linearRampToValueAtTime(2600, t + 0.06); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(low).connect(g).connect(out); o.start(t); o.stop(t + len); };
  for (const [at, f, v] of HITS) { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + at, len = f < 70 ? 0.9 : 0.28; o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); hush(at, 0.05, v * 0.35, 'bandpass', 1500); }
  hush(BANG, 1.3, 0.35, 'highpass', 5000); // Becken
  for (const [f, at, len] of [[392, BANG, 0.14], [392, BANG + 0.16, 0.14], [523.3, BANG + 0.32, 0.3], [659.3, BANG + 0.62, 0.16], [784, BANG + 0.78, 0.85]]) { note(f, at, len, 0.13); note(f * 1.006, at, len, 0.09); note(f / 2, at, len, 0.08, 'square'); }
  for (const f of [130.8, 261.6, 329.6, 523.3]) note(f, BANG + 0.78, 0.85, 0.07); for (const f of [2093, 2637, 3136]) note(f, BANG + 0.8, 0.6, 0.03, 'sine');
  return { t0, stop() { out.gain.setTargetAtTime(0, ctx.currentTime, 0.04); setTimeout(() => out.disconnect(), 400); } };
}

// sound: liefert den AudioContext der App
export function opening(root, sound) {
  return new Promise((done) => {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; cv.className = 'stage'; cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', 'ZapBank, tippen zum Starten'); cv.tabIndex = 0; root.replaceChildren(cv);
    let ctx = null, song = null, from = 0, state = 'wartet', raf = 0, W, H, u, over = false; const coins = Array.from({ length: 34 }, () => ({ a: random() * TAU, v: 40 + random() * 60, s: random() * 6, r: 1.6 + random() * 1.8 }));
    try { ctx = sound(); } catch { /* ohne Ton */ }
    const fit = () => { const q = min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; u = min(W, H) / 100; cv.width = W * q; cv.height = H * q; c.setTransform(q * u, 0, 0, q * u, (W * q) / 2, (H * q) / 2); };
    const finish = () => { if (over) return; over = true; cancelAnimationFrame(raf); removeEventListener('resize', fit); song?.stop(); done(); };
    const go = () => { if (state === 'läuft' || over) return; state = 'läuft'; from = performance.now(); if (ctx?.state === 'running') song = music(ctx); };
    const tap = () => { if (state === 'läuft') return finish(); if (ctx && ctx.state !== 'running') { const late = setTimeout(go, 400); ctx.resume().then(() => { clearTimeout(late); go(); }, () => {}); } else go(); };
    cv.addEventListener('click', tap); cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') tap(); }); addEventListener('resize', fit); fit();
    const text = (s, x, y, size, f, edge) => { c.font = `800 ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (edge) { c.strokeStyle = '#1b1420'; c.lineWidth = edge; c.strokeText(s, x, y); } c.fillStyle = f; c.fillText(s, x, y); };
    const drum = (x, y, k, f) => { c.save(); c.translate(x, y); box(c, -11, 0, 22, 17, 3, f); for (let i = -2; i < 3; i++) { line(c, i * 4.4 - 2.2, 2, i * 4.4, 15, 0.6, '#ffd23e'); line(c, i * 4.4 + 2.2, 2, i * 4.4, 15, 0.6, '#ffd23e'); } oval(c, 0, 17, 11, 3, '#5a3414'); oval(c, 0, 0, 12, 3.8, '#ffd23e'); oval(c, 0, k * 0.9, 10.6, 3 - k * 0.5, '#fff6e0'); if (k > 0.05) { c.globalAlpha = k; c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, 0, 12 + (1 - k) * 9, 3.8 + (1 - k) * 3.5, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } c.restore(); };
    const draw = (now) => {
      const t = state === 'läuft' ? (song ? ctx.currentTime - song.t0 : (now - from) / 1000) : -1, w = W / u / 2, h = H / u / 2; if (t > END) return finish();
      const last = HITS.reduce((v, x) => (x[0] <= t && x[0] > v[0] ? x : v), [-9, 0, 0]), pulse = max(0, 1 - (t - last[0]) / 0.2), n = HITS.findIndex((x) => x === last), big = t - BANG, idle = t < 0 ? (1 + sin(now / 260)) / 2 : 0;
      c.save(); if (!still && pulse) c.translate(sin(now) * pulse * last[2] * 0.7, cos(now * 1.3) * pulse * last[2] * 0.7);
      c.fillStyle = '#1b1420'; c.fillRect(-w - 3, -h - 3, 2 * w + 6, 2 * h + 6);
      const rays = big > 0 ? 1 : 0.35 + pulse * 0.25, F = ['#8e2c86', '#d9761a', '#1f7a3a', '#1d5fbf']; c.globalAlpha = rays; for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + (still ? 0 : now / 4500), R = w + h; poly(c, [[0, 4], [cos(a) * R, sin(a) * R], [cos(a + TAU / 32) * R, sin(a + TAU / 32) * R]], F[i % 4]); } c.globalAlpha = 1;
      // vier Karten, mit jedem „Tam“ eine, am Ende als Fächer
      Object.values(COLORS).forEach((p, i) => { const k = t < TAM[i] ? 0 : back((t - TAM[i]) / 0.24), z = big > 0 ? back(big / 0.35) : 0; if (!k) return; const side = i % 2 ? 1 : -1, row = i < 2 ? -1 : 1, x0 = side * min(w - 12, 46), y0 = row * 22 - 8, x = (side * (w + 20) * (1 - k) + x0 * k) * (1 - z) + (i - 1.5) * 13 * z, y = y0 * (1 - z) + (-31 + (i - 1.5) ** 2 * 1.6) * z; c.save(); c.translate(x, y); c.rotate(side * 0.2 * (1 - z) + (i - 1.5) * 0.2 * z); const s = 1 + (still ? 0 : pulse * 0.05); c.scale(s, s); box(c, -8.4, -13, 18, 27, 2.6, 'rgba(0,0,0,.35)'); box(c, -9, -14, 18, 28, 2.6, '#fff'); box(c, -8, -13, 16, 26, 2, p.bg); box(c, -5.6, -9.6, 5, 4, 0.8, '#ffe9a8'); for (let j = 0; j < 3; j++) box(c, -5.6, 3 + j * 2.4, 11 - j * 3, 1.1, 0.5, 'rgba(255,255,255,.6)'); c.restore(); });
      // Emil und seine Trommeln
      const hop = still ? 0 : pulse * 3 + idle * 1.2, down = big > 0 ? back(big / 0.35) * -4 : 0, left = pulse && n % 2 === 0 ? pulse : 0, right = pulse && n % 2 ? pulse : 0; c.save(); c.translate(0, down); drawEmil(c, -2.5, 21 - hop, 0.42, still ? 0 : now / 90); drum(-13, 15, max(left, idle * 0.3), '#d8322f'); drum(13, 15, max(right, idle * 0.3), '#1d5fbf');
      for (const [side, hit] of [[-1, left], [1, right]]) { const lift = 9 * (1 - hit) - 1, x = side * 13, y = 12 - lift; line(c, side * 5, -1 - hop, x, y, 1.6, '#e5bd7d'); circle(c, x, y, 1.9, '#fff'); circle(c, side * 5, -1 - hop, 2, '#77717f'); } c.restore();
      if (t < 0) { text('ZapBank', 0, -28, 17, '#ffd23e', 3); const s = 1 + idle * 0.05; c.save(); c.translate(0, 42); c.scale(s, s); box(c, -26, -4.6, 52, 9.2, 4.6, '#fff'); text('Tippen und los!', 0, 0.3, 5, '#1b1420'); c.restore(); }
      if (big > 0) {
        for (const o of coins) { const x = cos(o.a) * o.v * big, y = sin(o.a) * o.v * big - 12 + 34 * big * big; oval(c, x, y, o.r * Math.abs(cos(o.s + big * 7)) + 0.2, o.r, '#c98a10'); oval(c, x, y, o.r * 0.75 * Math.abs(cos(o.s + big * 7)) + 0.1, o.r * 0.75, '#ffd23e'); }
        const s = back(big / 0.3) * min(1, (w * 1.84) / 112), z = 1 + (still ? 0 : max(0, 1 - big / 0.3) * 1.4); c.save(); c.translate(0, 31); c.scale(s * z, s * z); c.rotate(-0.04); poly(c, [[52, -30], [40, -12], [47.5, -12], [44, 2], [58, -17], [50.5, -17]], '#fff'); text('ZapBank', 0, 0, 25, '#ffd23e', 4.4); c.restore();;
        const glow = max(0, 1 - big / 0.35) * (still ? 0.2 : 0.4); if (glow) { c.fillStyle = `rgba(255,255,255,${glow})`; c.fillRect(-w - 3, -h - 3, 2 * w + 6, 2 * h + 6); }
      }
      c.restore(); const fade = max(0, (t - END + 0.3) / 0.3); if (fade) { c.fillStyle = `rgba(27,20,32,${min(1, fade)})`; c.fillRect(-w - 3, -h - 3, 2 * w + 6, 2 * h + 6); } raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    if (!ctx) go(); else if (ctx.state === 'running') go(); else { ctx.onstatechange = () => { if (ctx.state === 'running' && state === 'wartet') go(); }; ctx.resume().catch(() => {}); }
  });
}
