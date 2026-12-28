// Zwanzig eigene Minispiele. Jedes läuft in einer Arena: allein auf dem ganzen Bildschirm
// oder als Duell auf zwei Hälften, die obere gedreht. Jede Arena hat ihre eigene Stufe,
// damit ein vierjähriges Kind fair gegen einen Erwachsenen spielen kann.
import { COLORS } from './bank.js';
const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, floor, random } = Math;
const circle = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), rot, 0, TAU); c.fill(); };
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const line = (c, x1, y1, x2, y2, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const rnd = (a, b) => a + random() * (b - a), int = (a, b) => floor(rnd(a, b + 1));
const pick = (l) => l[floor(random() * l.length)];
const mix = (l) => { const a = [...l]; for (let i = a.length; i-- > 1;) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const LEVELS = ['sehr leicht', 'leicht', 'mittel', 'knifflig'];
export const levelOf = (age) => (age <= 5 ? 0 : age <= 8 ? 1 : age <= 13 ? 2 : 3);

// Emil, der Dachs. x, y ist der Boden unter seinen Füßen, k die Größe.
export function drawEmil(c, x, y, k, step = 0, scared = false) {
  c.save(); c.translate(x, y); c.scale(k, k);
  const leg = Math.sin(step) * 7;
  c.strokeStyle = '#2b2630'; c.lineWidth = 9; c.lineCap = 'round';
  for (const [lx, d] of [[-14, leg], [12, -leg]]) { c.beginPath(); c.moveTo(lx, -16); c.lineTo(lx + d, -4); c.stroke(); }
  oval(c, -30, -34, 12, 6, '#8c8794', -0.5); // Schwanz
  oval(c, -2, -36, 28, 24, '#77717f');
  oval(c, 6, -30, 16, 16, '#d9d3c7');
  c.fillStyle = '#e0533d'; c.beginPath(); c.roundRect(6, -58, 28, 9, 4); c.fill(); // Schal
  c.beginPath(); c.moveTo(8, -52); c.lineTo(-10, -44 + Math.sin(step) * 3); c.lineTo(-6, -54); c.fill();
  oval(c, 24, -72, 25, 19, '#f6f1e6');
  c.fillStyle = '#2b2630'; // zwei dunkle Streifen durchs Gesicht
  c.beginPath(); c.ellipse(27, -78, 23, 6, 0.12, 0, TAU); c.fill();
  circle(c, 8, -89, 7, '#2b2630'); circle(c, 8, -89, 3.5, '#e8b5a6');
  oval(c, 49, -68, 5, 4, '#2b2630');
  circle(c, 31, -78, scared ? 5.5 : 4, '#fff'); circle(c, 32, -78, 2, '#111');
  c.strokeStyle = '#2b2630'; c.lineWidth = 2; c.beginPath();
  if (scared) c.arc(38, -58, 3, 0, TAU); else c.arc(37, -64, 6, 0.3, 2.2);
  c.stroke();
  c.restore();
}

function drawOwl(c, x, y, k, open, t) {
  c.save(); c.translate(x, y); c.scale(k, k);
  oval(c, 0, 0, 34, 44, '#7a4b2a'); oval(c, 0, 12, 22, 28, '#d9a066');
  c.fillStyle = '#7a4b2a';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 10, -36); c.lineTo(s * 32, -56); c.lineTo(s * 32, -24); c.fill(); }
  for (const s of [-1, 1]) {
    circle(c, s * 14, -18, 14, '#f3dcb4');
    const o = Math.max(0.08, open);
    oval(c, s * 14, -18, 10, 10 * o, '#ffd23e');
    if (open > 0.3) oval(c, s * 14, -18, 4.5, 6 * o, '#1b1420');
  }
  c.fillStyle = '#e8791a'; c.beginPath(); c.moveTo(-6, -10); c.lineTo(6, -10); c.lineTo(0, 2); c.fill();
  c.fillStyle = '#2f5d8a'; c.beginPath(); c.roundRect(-24, -52, 48, 12, 4); c.fill(); // Wärtermütze
  c.fillRect(-18, -64, 36, 14); circle(c, 0, -57, 4, '#ffd23e');
  if (open <= 0) { c.fillStyle = '#fff'; c.font = '800 18px Rubik, sans-serif'; const f = (t / 900) % 1; c.globalAlpha = 1 - f; c.fillText('z', 34 + f * 14, -50 - f * 26); }
  c.restore();
}


// ---- Kleine Bilder, auch als Schatten nutzbar ----
const PICS = {
  Stern: (c, f) => poly(c, [...Array(10)].map((_, i) => { const r = i % 2 ? 19 : 44, a = (i * TAU) / 10 - TAU / 4; return [cos(a) * r, sin(a) * r]; }), f('#ffd23e')),
  Fisch: (c, f) => { poly(c, [[18, 0], [44, -24], [44, 24]], f('#e0662f')); oval(c, -8, 0, 34, 22, f('#ff8b4a')); circle(c, -24, -5, 4, f('#1b1420')); },
  Haus: (c, f) => { box(c, -28, -8, 56, 46, 3, f('#f3dcb4')); poly(c, [[-40, -6], [0, -42], [40, -6]], f('#c8452f')); box(c, -8, 12, 16, 26, 2, f('#6b4327')); },
  Pilz: (c, f) => { box(c, -11, -4, 22, 42, 9, f('#f3e6cf')); c.fillStyle = f('#d8322f'); c.beginPath(); c.arc(0, 0, 38, Math.PI, 0); c.fill(); for (const [x, y] of [[-20, -12], [2, -24], [20, -9]]) circle(c, x, y, 5, f('#fff')); },
  Boot: (c, f) => { poly(c, [[-40, 12], [40, 12], [24, 36], [-26, 36]], f('#8a5a3c')); box(c, -3, -42, 5, 54, 2, f('#5b3b22')); poly(c, [[6, -40], [6, 6], [36, 6]], f('#ffffff')); poly(c, [[-7, -28], [-7, 6], [-28, 6]], f('#8fd0ee')); },
  Baum: (c, f) => { box(c, -7, 10, 14, 32, 3, f('#6b4327')); circle(c, 0, -20, 23, f('#2f9a4c')); circle(c, -19, 0, 18, f('#2f9a4c')); circle(c, 19, 0, 18, f('#2f9a4c')); },
  Tasse: (c, f) => { c.strokeStyle = f('#2b8c9e'); c.lineWidth = 8; c.beginPath(); c.arc(24, 2, 14, -1.4, 1.4); c.stroke(); box(c, -30, -22, 54, 50, 10, f('#36a9be')); box(c, -36, 32, 66, 7, 3, f('#e9e2ee')); },
  Socke: (c, f) => { c.fillStyle = f('#8e2c86'); c.beginPath(); c.roundRect(-18, -42, 30, 58, 6); c.fill(); c.beginPath(); c.roundRect(-18, 2, 56, 30, 15); c.fill(); box(c, -20, -42, 34, 12, 4, f('#ffd23e')); },
  Schirm: (c, f) => { c.fillStyle = f('#d8322f'); c.beginPath(); c.arc(0, -4, 40, Math.PI, 0); c.fill(); c.strokeStyle = f('#5b3b22'); c.lineWidth = 6; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 30); c.arc(8, 30, 8, Math.PI, 0, true); c.stroke(); },
};
function pic(c, name, x, y, size, shadow) { c.save(); c.translate(x, y); c.scale(size / 100, size / 100); PICS[name](c, (f) => shadow || f); c.restore(); }

function hill(a, sky, ground, y = 0.78) {
  const { c, w, h } = a, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  oval(c, w * 0.2, h * (y + 0.12), w * 0.5, h * 0.16, ground[0]); oval(c, w * 0.85, h * (y + 0.14), w * 0.55, h * 0.18, ground[0]); c.fillStyle = ground[1]; c.fillRect(0, h * (y + 0.08), w, h);
}
// Felder für n Dinge in einem Raster, passend zum Seitenverhältnis
function grid(a, n, top = 0.16, bottom = 0.96) {
  const H = a.h * (bottom - top); let best = null;
  for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), s = min(a.w / cols, H / rows); if (!best || s > best.s) best = { cols, rows, s }; }
  const { cols, rows } = best, s = min(best.s, a.u * 46);
  return [...Array(n)].map((_, i) => { const r = floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols; return { x: a.w / 2 + ((i % cols) - (inRow - 1) / 2) * s, y: a.h * top + H / 2 + (r - (rows - 1) / 2) * s, s }; });
}
const near = (p, q, r) => hypot(p.x - q.x, p.y - q.y) < r;
// Kurze Pause zwischen zwei Runden
function rounds(a, fresh) { let wait = 0; const o = { next(ms = 500) { wait = a.t + ms; }, get busy() { return wait > 0; }, step() { if (wait && a.t > wait) { wait = 0; fresh(); } } }; fresh(); return o; }

// a: { c, w, h, u (1 % der kurzen Seite), lv (0..3), t (ms), score, ok(), bad(), say(), win(), lose() }
export const GAMES = [
  { id: 'nacht', name: 'Nachtwache', solo: true, how: 'Halte gedrückt, dann schleicht Emil. Lass los, bevor die Eule die Augen öffnet!', secs: [45, 34, 26, 21], goal: [1, 1, 1, 1],
    make(a) {
      const L = a.lv, warn = [1400, 950, 650, 430][L], speed = [7500, 8000, 8500, 8800][L]; let lives = [3, 1, 0, 0][L];
      let x = 0, holds = 0, phase = 'sleep', until = 1800, step = 0, moving = false, shock = 0;
      return {
        down() { holds++; }, up() { holds = max(0, holds - 1); },
        step(dt) {
          if (a.t > until) {
            if (phase === 'sleep') { phase = 'twitch'; until = a.t + warn; } else if (phase === 'twitch') { phase = 'watch'; until = a.t + rnd(800, 1700); } else { phase = 'sleep'; until = a.t + rnd(1100, 2700) + (L ? 0 : 900); }
          }
          moving = holds > 0 && a.t > shock;
          if (moving) { x += dt / speed; step += dt / 70; }
          if (moving && phase === 'watch') { if (lives-- > 0) { x = max(0, x - 0.15); shock = a.t + 1200; a.say('Ups! Noch mal'); } else a.lose('Erwischt!'); }
          if (x >= 1) { a.score = 1; a.win('Emil ist frei!'); }
        },
        draw() {
          const { c, w, h, t } = a, g = h * 0.78, k = min(w / 620, h / 520), x0 = w * 0.1, x1 = w * 0.86;
          const sky = c.createLinearGradient(0, 0, 0, g); sky.addColorStop(0, '#2a1b4a'); sky.addColorStop(1, '#8a4a6f'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 40; i++) circle(c, (i * 97.3) % w, (i * 53.7) % (h * 0.45), 1 + (i % 3) * 0.5, '#ffe9c9');
          circle(c, w * 0.16, h * 0.2, 30 * k, '#ffe2a8'); circle(c, w * 0.16 + 12 * k, h * 0.2 - 6 * k, 25 * k, '#3a2555');
          for (let i = 0; i < 7; i++) oval(c, (w / 6) * i, g, w / 8, h * (0.12 + (i % 3) * 0.04), '#4a2f63');
          c.save(); c.beginPath(); c.rect(0, g - 70 * k, x1 - 20 * k, 70 * k); c.clip(); c.fillStyle = '#5a3a3f'; c.fillRect(0, g - 70 * k, w, 70 * k);
          for (let r = 0; r < 3; r++) for (let i = -1; i * 44 * k < x1; i++) box(c, i * 44 * k + (r % 2) * 20 * k, g - 68 * k + r * 23 * k, 40 * k, 19 * k, 2, '#6d484c'); c.restore();
          c.fillStyle = '#2f5a3c'; c.fillRect(0, g, w, h - g); c.fillStyle = '#d8b98a'; c.fillRect(0, g + 8 * k, w, 26 * k);
          c.fillStyle = '#ffd98a'; c.fillRect(x1 - 14 * k, g - 104 * k, 70 * k, 112 * k); c.strokeStyle = '#3b2a30'; c.lineWidth = 9 * k; c.strokeRect(x1 - 14 * k, g - 104 * k, 70 * k, 114 * k);
          c.fillStyle = '#5b3b22'; c.fillRect(w / 2 - 9 * k, g - 230 * k, 18 * k, 230 * k); c.fillRect(w / 2 - 60 * k, g - 196 * k, 120 * k, 12 * k);
          const watch = phase === 'watch' && x < 1;
          if (watch) { const b = c.createLinearGradient(0, g - 250 * k, 0, g + 30 * k); b.addColorStop(0, 'rgba(255,226,110,.75)'); b.addColorStop(1, 'rgba(255,226,110,.12)'); poly(c, [[w / 2 - 20 * k, g - 256 * k], [w / 2 + 20 * k, g - 256 * k], [w, g + 34 * k], [0, g + 34 * k]], b); }
          drawOwl(c, w / 2, g - 240 * k, k, watch ? 1 : phase === 'twitch' ? 0.35 : 0, t);
          drawEmil(c, x0 + (x1 - x0) * min(1, x), g + 26 * k, 0.95 * k, step, watch || t < shock);
        },
      };
    } },

  { id: 'gluehwurm', name: 'Glühwürmchen', how: 'Tippe die leuchtenden Glühwürmchen an. Lass die Wespen in Ruhe!', secs: [30, 25, 20, 20], goal: [8, 12, 15, 20],
    make(a) {
      const L = a.lv, bugs = [], size = [1.7, 1.35, 1, 0.8][L], wasps = [0, 0.15, 0.25, 0.35][L]; let next = 0;
      return {
        down(p) { let hit = null, d0 = a.u * [17, 13, 10, 8][L]; for (const b of bugs) { const d = hypot(b.x * a.w - p.x, b.y * a.h - p.y); if (d < d0) { d0 = d; hit = b; } } if (!hit) return; bugs.splice(bugs.indexOf(hit), 1); if (hit.wasp) a.bad(p.x, p.y); else a.ok(p.x, p.y); },
        step(dt) {
          if (a.t > next) { bugs.push({ x: rnd(0.1, 0.9), y: rnd(0.22, 0.78), a: rnd(0, TAU), end: a.t + [3600, 2500, 1800, 1300][L] * rnd(0.8, 1.2), wasp: random() < wasps }); next = a.t + [900, 700, 560, 420][L] * rnd(0.7, 1.3); }
          for (const b of bugs) { b.a += rnd(-0.2, 0.2); const v = dt * [0.00004, 0.00008, 0.00012, 0.0002][L]; b.x = min(0.94, max(0.06, b.x + cos(b.a) * v)); b.y = min(0.85, max(0.18, b.y + sin(b.a) * v)); }
          for (let i = bugs.length; i--;) if (a.t > bugs[i].end) bugs.splice(i, 1);
        },
        draw() {
          const { c, w, h, t, u } = a; hill(a, ['#1a1440', '#4b2c5e'], ['#24502f', '#1f4229']);
          for (let i = 0; i < 24; i++) { const gx = ((i + 0.5) * w) / 24; c.strokeStyle = i % 2 ? '#3f7d4a' : '#2c5c3b'; c.lineWidth = u * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx, h); c.quadraticCurveTo(gx + sin(t / 700 + i) * 8, h - u * 8, gx + sin(t / 700 + i) * 16, h - (10 + (i % 4) * 4) * u); c.stroke(); }
          for (const b of bugs) {
            c.save(); c.translate(b.x * w, b.y * h); const k = (u / 3.4) * size, f = sin(t / 40) * 0.5; c.scale(k, k);
            if (b.wasp) { oval(c, -4, -13, 7, 13, 'rgba(255,255,255,.75)', -0.5 + f); oval(c, 6, -13, 7, 13, 'rgba(255,255,255,.75)', 0.5 - f); oval(c, 0, 0, 20, 11, '#f2b233'); for (const o of [-8, 0, 8]) box(c, o - 2, -10, 4, 20, 1, '#1b1420'); circle(c, 19, -1, 7, '#1b1420'); poly(c, [[-19, -4], [-30, 0], [-19, 4]], '#1b1420'); } else {
              const gl = c.createRadialGradient(0, 0, 2, 0, 0, 44); gl.addColorStop(0, 'rgba(240,255,130,.95)'); gl.addColorStop(1, 'rgba(240,255,130,0)'); c.fillStyle = gl; c.fillRect(-44, -44, 88, 88);
              oval(c, -6, -11, 6, 12, 'rgba(255,255,255,.8)', -0.6 + f); oval(c, 6, -11, 6, 12, 'rgba(255,255,255,.8)', 0.6 - f); oval(c, 0, 6, 8, 12, '#f4ff7a'); circle(c, 0, -8, 7, '#4b2f27'); }
            c.restore();
          }
        },
      };
    } },

  { id: 'pilzkorb', name: 'Pilzkorb', how: 'Schiebe den Korb und fang die roten Pilze. Die grünen sind faul!', secs: [30, 26, 24, 22], goal: [8, 11, 14, 15],
    make(a) {
      const L = a.lv, half = [17, 13, 10, 8][L]; let x = 0.5, next = 0; const items = [];
      return {
        down(p) { x = p.x / a.w; }, move(p) { x = p.x / a.w; },
        step(dt) {
          if (a.t > next) { items.push({ x: rnd(0.1, 0.9), y: 0.05, bad: random() < [0, 0.2, 0.3, 0.4][L], s: rnd(-1, 1) }); next = a.t + [1300, 950, 700, 520][L]; }
          for (let i = items.length; i--;) { const m = items[i]; m.y += (dt / 1000) * [0.26, 0.36, 0.48, 0.65][L]; if (m.y > 0.8 && m.y < 0.9 && abs(m.x - x) * a.w < (half + 3) * a.u) { items.splice(i, 1); m.bad ? a.bad(m.x * a.w, a.h * 0.75) : a.ok(m.x * a.w, a.h * 0.75); } else if (m.y > 1.05) items.splice(i, 1); }
        },
        draw() {
          const { c, w, h, u } = a; hill(a, ['#bfe3d0', '#f7e7b8'], ['#7fae62', '#5d8f4a']);
          for (const tx of [0.08, 0.92]) pic(c, 'Baum', w * tx, h * 0.68, u * 42);
          for (const m of items) { c.save(); c.translate(m.x * w, m.y * h); c.rotate(m.s * m.y * 2); if (m.bad) { c.scale(u / 7, u / 7); PICS.Pilz(c, (f) => ({ '#d8322f': '#6f8f2f', '#fff': '#3c5216', '#f3e6cf': '#c9c7a0' }[f] || f)); } else { c.scale(u / 7, u / 7); PICS.Pilz(c, (f) => f); } c.restore(); }
          const bx = x * w, by = h * 0.86; c.strokeStyle = '#7a4b2a'; c.lineWidth = u * 1.6; c.beginPath(); c.ellipse(bx, by, half * u * 0.8, u * 13, 0, Math.PI, 0); c.stroke();
          poly(c, [[bx - half * u, by], [bx + half * u, by], [bx + half * u * 0.75, by + u * 11], [bx - half * u * 0.75, by + u * 11]], '#b77a3d'); for (let i = -2; i <= 2; i++) line(c, bx + (i * half * u) / 2.8, by + u * 2, bx + (i * half * u) / 3.4, by + u * 9, u, '#8a5a2c'); box(c, bx - half * u - u, by - u * 1.5, half * u * 2 + u * 2, u * 3.5, u, '#d0954f');
        },
      };
    } },

  { id: 'frost', name: 'Frostfenster', how: 'Wische das Eis vom Fenster, bis du siehst, was dahinter ist.', secs: [32, 28, 24, 22], goal: [16, 20, 24, 24],
    make(a) {
      const L = a.lv, N = 16; let ice, left, count, scene;
      const r = rounds(a, () => { ice = new Float32Array(N * N).fill(1); left = N * N; count = 0; scene = pick(Object.keys(PICS)); });
      const area = () => { const s = min(a.w * 0.86, a.h * 0.72); return { x: (a.w - s) / 2, y: a.h * 0.17, s }; };
      const wipe = (p) => {
        if (r.busy) return; const q = area(), cell = q.s / N, rad = [15, 12, 9, 7][L] * a.u;
        for (let i = 0; i < N * N; i++) { const x = q.x + ((i % N) + 0.5) * cell, y = q.y + (floor(i / N) + 0.5) * cell; if (ice[i] > 0 && hypot(x - p.x, y - p.y) < rad) { ice[i] = 0; left--; } }
        const done = floor((1 - left / (N * N)) * 8.9); while (count < min(8, done)) { count++; a.ok(p.x, p.y); if (count === 8) r.next(700); }
      };
      return {
        down: wipe, move: wipe,
        step(dt) { r.step(); if (L > 1 && !r.busy && random() < dt * [0, 0, 0.004, 0.009][L]) { const i = int(0, N * N - 1); if (!ice[i]) { ice[i] = 1; left++; } } },
        draw() {
          const { c, w, h, u } = a, q = area(), cell = q.s / N; c.fillStyle = '#7b4a35'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(0, (i * h) / 12, w, 3); }
          box(c, q.x - u * 4, q.y - u * 4, q.s + u * 8, q.s + u * 8, u * 2, '#f3e6cf'); c.fillStyle = '#ffd98a'; c.fillRect(q.x, q.y, q.s, q.s); c.fillStyle = '#e8b45a'; c.fillRect(q.x, q.y + q.s * 0.75, q.s, q.s * 0.25);
          pic(c, scene, w / 2, q.y + q.s / 2, q.s * 0.8);
          for (let i = 0; i < N * N; i++) if (ice[i]) { c.fillStyle = (i + floor(i / N)) % 2 ? '#d9f0fb' : '#c9e6f6'; c.fillRect(q.x + (i % N) * cell, q.y + floor(i / N) * cell, cell + 1, cell + 1); }
          c.fillStyle = '#f3e6cf'; c.fillRect(w / 2 - u, q.y, u * 2, q.s); c.fillRect(q.x, q.y + q.s / 2 - u, q.s, u * 2);
        },
      };
    } },

  { id: 'schafe', name: 'Schafe zählen', how: 'Zähle die Schafe, die über den Zaun springen. Tippe dann die richtige Zahl.', secs: [55, 50, 45, 45], goal: [3, 3, 4, 4],
    make(a) {
      const L = a.lv, gap = [1300, 850, 560, 400][L]; let n, from, opts, done;
      const r = rounds(a, () => { n = int(...[[1, 4], [3, 7], [5, 9], [6, 12]][L]); from = a.t + 300; done = false; const s = new Set([n]); while (s.size < (L ? 4 : 3)) s.add(max(1, n + int(-3, 3))); opts = [...s].sort((x, y) => x - y); });
      const ask = () => a.t > from + (n - 1) * gap + 1500, spots = () => grid(a, opts.length, 0.52, 0.95);
      return {
        down(p) { if (!ask() || done) return; spots().forEach((q, i) => { if (!done && near(p, q, q.s * 0.45)) { done = true; opts[i] === n ? a.ok(q.x, q.y) : a.bad(q.x, q.y, `Es waren ${n}`); r.next(900); } }); },
        step() { r.step(); },
        draw() {
          const { c, w, h, u, t } = a; hill(a, ['#16264f', '#41588f'], ['#2f6a4a', '#27583d'], 0.42); circle(c, w * 0.84, h * 0.2, u * 8, '#ffe9b0');
          const gy = h * 0.46; for (let i = -2; i <= 2; i++) box(c, w / 2 + i * u * 6 - u, gy - u * 13, u * 2, u * 15, u, '#d9b98a'); box(c, w / 2 - u * 15, gy - u * 9, u * 30, u * 2, u, '#e8cda4');
          for (let i = 0; i < n; i++) { const f = (t - from - i * gap) / 1500; if (f < 0 || f > 1) continue; const x = w * (f * 1.2 - 0.1), y = gy - u * 4 - sin(max(0, min(1, (f - 0.25) * 2)) * Math.PI) * u * 20; for (const s of [-4, 4]) line(c, x + s * u, y + u * 2, x + s * u, y + u * 6, u * 1.4, '#3b3340'); for (const [dx, dy] of [[-5, 0], [0, -3], [5, 0], [0, 2]]) circle(c, x + dx * u, y + dy * u, u * 5, '#fbf7ef'); oval(c, x + u * 10, y - u * 2, u * 4, u * 3, '#3b3340'); circle(c, x + u * 11, y - u * 3, u * 0.8, '#fff'); }
          if (ask()) spots().forEach((q, i) => { box(c, q.x - q.s * 0.4, q.y - q.s * 0.36, q.s * 0.8, q.s * 0.72, u * 4, done && opts[i] === n ? '#9be28a' : '#fff'); a.text(String(opts[i]), q.x, q.y, q.s * 0.45, '#1b1420'); });
        },
      };
    } },

  { id: 'laternen', name: 'Laternenfest', how: 'Tippe die Laterne, die dieselbe Farbe hat wie die Fahne. Steht ein Farbwort darauf, gilt das Wort.', secs: [28, 25, 22, 22], goal: [7, 11, 14, 15],
    make(a) {
      const L = a.lv, ALL = { Rot: '#e23b36', Blau: '#2f7be0', Gelb: '#f6d02c', Grün: '#35a552', Lila: '#a045b5', Orange: '#f58a26' }, n = [3, 4, 5, 6][L]; let set, want, ink;
      const r = rounds(a, () => { set = mix(Object.keys(ALL)).slice(0, n); want = pick(set); ink = L === 3 ? pick(set.filter((x) => x !== want)) : want; });
      const spots = () => grid(a, n, 0.36, 0.95);
      return {
        down(p) { if (r.busy) return; spots().some((q, i) => near(p, q, q.s * 0.46) && (set[i] === want ? a.ok(q.x, q.y) : a.bad(q.x, q.y), r.next(180), true)); },
        step() { r.step(); },
        draw() {
          const { c, w, h, u, t } = a; hill(a, ['#25153f', '#7a3b63'], ['#3a2350', '#2c1a3e'], 0.8);
          line(c, w / 2 - u * 22, h * 0.14, w / 2 - u * 22, h * 0.34, u, '#e8cda4'); c.fillStyle = L === 3 ? '#fff' : ALL[want]; c.beginPath(); c.moveTo(w / 2 - u * 22, h * 0.15); c.quadraticCurveTo(w / 2, h * 0.15 - u * 4 + sin(t / 300) * u, w / 2 + u * 24, h * 0.15); c.lineTo(w / 2 + u * 24, h * 0.3); c.quadraticCurveTo(w / 2, h * 0.3 - u * 4 + sin(t / 300) * u, w / 2 - u * 22, h * 0.3); c.fill();
          if (L === 3) a.text(want, w / 2, h * 0.215, u * 12, ALL[ink]);
          spots().forEach((q, i) => { const s = q.s * 0.4, y = q.y + sin(t / 500 + i) * u; const gl = c.createRadialGradient(q.x, y, s * 0.3, q.x, y, s * 1.25); gl.addColorStop(0, ALL[set[i]]); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.5; circle(c, q.x, y, s * 1.25, gl); c.globalAlpha = 1; oval(c, q.x, y, s * 0.82, s * 0.92, ALL[set[i]]); for (const o of [0.25, 0.55]) { c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = u * 0.7; c.beginPath(); c.ellipse(q.x, y, s * 0.82 * o, s * 0.92, 0, 0, TAU); c.stroke(); } box(c, q.x - s * 0.35, y - s, s * 0.7, s * 0.16, 3, '#3b2a30'); box(c, q.x - s * 0.35, y + s * 0.84, s * 0.7, s * 0.16, 3, '#3b2a30'); });
        },
      };
    } },

  { id: 'frosch', name: 'Froschkonzert', how: 'Erst zuhören: Welche Frösche quaken? Wenn alle auftauchen und es hell wird, bist du dran. Tippe sie in derselben Reihenfolge an.', secs: [70, 60, 52, 50], goal: [3, 3, 3, 3],
    make(a) {
      const L = a.lv, n = [3, 4, 4, 5][L], pace = [1200, 900, 650, 480][L], SKIN = ['#8ccf3f', '#f5c12e', '#ef7d9d', '#8fb8f0', '#f0924a'], DIM = ['#4f7d3c', '#8f7a37', '#8a5668', '#587599', '#8d6142'];
      let len = [1, 2, 3, 4][L], seq = null, again = false, at, from, sung, lit = -1, off = 0, open = 0, hush = 0; // open: ab wann der Spieler dran ist
      const r = rounds(a, () => { if (!again) seq = [...Array(len)].map(() => int(0, n - 1)); again = false; at = 0; from = a.t + [1300, 1000, 700, 500][L]; sung = -1; open = 0; lit = -1; if (L < 2) a.tone('Hör zu!', 'say'); });
      const spots = () => grid(a, n, 0.32, 0.94), sing = (i, ms) => { lit = i; off = a.t + ms; a.tone([150, 190, 235, 290, 350][i], 'quak'); };
      return {
        down(p) {
          if (r.busy) return; if (!open) { hush = a.t + 700; return; } // zu früh kostet nichts
          spots().some((q, i) => { if (!near(p, q, q.s * 0.48)) return false; sing(i, 350); if (i === seq[at]) { if (++at === seq.length) { a.ok(q.x, q.y, true); len++; r.next(1100); } } else { a.bad(q.x, q.y); again = L < 2; r.next(1100); } return true; });
        },
        step() {
          r.step(); if (r.busy || open) return; const k = floor((a.t - from) / pace);
          if (k >= 0 && k < seq.length && k !== sung) { sung = k; sing(seq[k], pace * 0.65); }
          if (k >= seq.length) { open = a.t; a.tone(784); if (L < 2) a.tone('Jetzt du!', 'say'); }
        },
        draw() {
          const { c, w, h, u, t } = a, up = open ? min(1, (t - open) / 250) : 0; c.fillStyle = up ? '#36b0b8' : '#123f52'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) oval(c, (i * 173) % w, (i * 97) % h, u * 14, u * 2, 'rgba(255,255,255,.12)');
          spots().forEach((q, i) => {
            const s = q.s / 100, on = lit === i && t < off, awake = on || up > 0, rise = on ? 1 : up, hop = up && !r.busy ? abs(sin(t / 260 + i)) * 5 : 0; c.save(); c.translate(q.x, q.y); c.scale(s, s);
            oval(c, 0, 28, 46, 16, '#2f9a4c'); poly(c, [[0, 28], [50, 18], [50, 36]], up ? '#36b0b8' : '#123f52'); if (on) circle(c, 0, -2, 48, 'rgba(255,243,170,.35)');
            c.save(); c.beginPath(); c.rect(-60, -90, 120, 122); c.clip(); c.translate(0, (1 - rise) * 26 - hop);
            const skin = (awake ? SKIN : DIM)[i]; oval(c, 0, 4, 32, 26, skin); if (on) { circle(c, 0, 20, 19 + sin(t / 25) * 3, '#fff3c4'); }
            for (const x of [-16, 16]) { circle(c, x, -20, 12, skin); if (awake) { circle(c, x, -21, 8, '#fff'); circle(c, x, -20, 4, '#1b1420'); } else { c.strokeStyle = '#1b1420'; c.lineWidth = 3; c.beginPath(); c.arc(x, -22, 6, 0.3, 2.8); c.stroke(); } }
            c.strokeStyle = '#1b1420'; c.lineWidth = 3; if (on) oval(c, 0, 0, 14, 9, '#7a1f2e'); else if (awake) { c.beginPath(); c.arc(0, -4, 16, 0.4, 2.7); c.stroke(); } c.restore();
            if (on) { box(c, -30, -66, 60, 24, 12, '#fff'); poly(c, [[-6, -44], [8, -44], [0, -34]], '#fff'); c.font = '800 17px Rubik, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b1420'; c.fillText('Quak!', 0, -53); }
            c.restore();
          });
          if (r.busy) return;
          const y = a.h * 0.21, k = up ? 1 + sin(t / 160) * 0.04 : t < hush ? 1.15 : 1, bw = min(w * 0.9, u * 74) * k, bh = u * 17 * k; box(c, w / 2 - bw / 2, y - bh / 2, bw, bh, bh / 2, up ? '#ffd23e' : '#0b2a38'); a.text(up ? 'Jetzt du!' : t < hush ? 'Psst, erst hören!' : 'Zuhören …', w / 2, y, u * (up ? 11 : 8) * k, up ? '#1b1420' : '#cfe6ee');
          if (up) { c.strokeStyle = '#ffd23e'; c.lineWidth = u * 4; c.strokeRect(0, 0, w, h); }
        },
      };
    } },

  { id: 'socken', name: 'Sockenpaare', how: 'Dreh zwei Kärtchen um und finde gleiche Socken.', secs: [60, 55, 50, 45], goal: [3, 4, 6, 8],
    make(a) {
      const L = a.lv, n = [3, 4, 6, 8][L], K = ['#d8322f', '#2f7be0', '#f6d02c', '#35a552', '#a045b5', '#f58a26', '#36a9be', '#e0559b']; let cards, open, peek, back = 0;
      const r = rounds(a, () => { cards = mix([...Array(n * 2)].map((_, i) => ({ k: i % n, up: false, gone: false }))); open = []; peek = a.t + [2600, 1500, 800, 0][L]; back = 0; });
      const spots = () => grid(a, n * 2);
      return {
        down(p) { if (r.busy || back || a.t < peek) return; spots().some((q, i) => { const k = cards[i]; if (k.up || k.gone || !near(p, q, q.s * 0.5)) return false; k.up = true; open.push(k); if (open.length === 2) { if (open[0].k === open[1].k) { open.forEach((x) => { x.gone = true; }); open = []; a.ok(q.x, q.y); if (cards.every((x) => x.gone)) r.next(700); } else back = a.t + [1300, 1000, 750, 550][L]; } return true; }); },
        step() { r.step(); if (back && a.t > back) { open.forEach((x) => { x.up = false; }); open = []; back = 0; } },
        draw() {
          const { c, w, h, u, t } = a; c.fillStyle = '#d7b98d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(120,75,35,.12)'; c.fillRect(0, (i * h) / 8, w, h / 16); }
          spots().forEach((q, i) => { const k = cards[i], s = q.s * 0.88; if (k.gone && !r.busy) c.globalAlpha = 0.3; const show = k.up || k.gone || t < peek; box(c, q.x - s / 2, q.y - s / 2, s, s, s * 0.14, show ? '#fff' : '#5a3a6e'); if (show) { c.save(); c.translate(q.x, q.y + s * 0.04); c.scale(s / 115, s / 115); PICS.Socke(c, (f) => (f === '#8e2c86' ? K[k.k] : k.k % 2 ? '#1b1420' : '#e9e2ee')); if (k.k > 3) for (const y of [-20, -6]) box(c, -18, y, 30, 6, 0, '#1b1420'); c.restore(); } else { circle(c, q.x, q.y, s * 0.2, '#7b558f'); } c.globalAlpha = 1; });
        },
      };
    } },

  { id: 'blase', name: 'Seifenblase', how: 'Halte gedrückt, bis die Blase in den Ring passt. Dann loslassen!', secs: [34, 30, 26, 24], goal: [4, 6, 7, 9],
    make(a) {
      const L = a.lv, tol = [9, 6.5, 4.5, 3][L], speed = [16, 22, 30, 40][L]; let ring, size, hold = null, pop = 0;
      const r = rounds(a, () => { ring = rnd(18, 34); size = 5; hold = null; pop = 0; });
      return {
        down(p) { if (!r.busy && hold === null) hold = p.id; },
        up(p) { if (hold !== p.id || r.busy) return; hold = null; if (size < 8) return; const y = a.h * 0.55 - ring * a.u; abs(size - ring) < tol ? a.ok(a.w / 2, y) : a.bad(a.w / 2, y, size < ring ? 'Zu klein' : 'Zu groß'); r.next(700); },
        step(dt) { r.step(); if (hold !== null && !r.busy) { size += (dt / 1000) * speed; if (size > ring + tol + 3) { pop = a.t; hold = null; a.bad(a.w / 2, a.h * 0.3, 'Geplatzt!'); r.next(800); } } },
        draw() {
          const { c, w, h, u, t } = a; hill(a, ['#ffd9c2', '#ffeec9'], ['#e58aa0', '#c9627e'], 0.82); const x = w / 2, y = h * 0.55;
          c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = tol * 2 * u; c.beginPath(); c.arc(x, y, ring * u, 0, TAU); c.stroke(); c.strokeStyle = '#8e2c86'; c.lineWidth = u * 0.8; c.setLineDash([u * 3, u * 3]); c.beginPath(); c.arc(x, y, ring * u, 0, TAU); c.stroke(); c.setLineDash([]);
          if (pop) { for (let i = 0; i < 12; i++) { const f = min(1, (t - pop) / 400), g = (i * TAU) / 12; circle(c, x + cos(g) * (size + f * 14) * u, y + sin(g) * (size + f * 14) * u, u * 1.6 * (1 - f), '#36a9be'); } } else { const g = c.createRadialGradient(x - size * u * 0.3, y - size * u * 0.3, u, x, y, size * u); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.6, 'rgba(80,190,215,.45)'); g.addColorStop(1, 'rgba(160,69,181,.7)'); circle(c, x, y, size * u, g); oval(c, x - size * u * 0.4, y - size * u * 0.45, size * u * 0.2, size * u * 0.1, '#fff', -0.7); }
        },
      };
    } },

  { id: 'steine', name: 'Trittsteine', how: 'Tippe die Steine der Reihe nach an: 1, 2, 3 …', secs: [35, 30, 26, 24], goal: [8, 14, 18, 24],
    make(a) {
      const L = a.lv, n = [4, 7, 9, 12][L]; let at, order;
      const r = rounds(a, () => { at = 0; order = mix([...Array(n).keys()]); });
      const spots = () => grid(a, n, 0.17, 0.97);
      return {
        down(p) { if (r.busy) return; spots().some((q, i) => { if (!near(p, q, q.s * 0.46) || order[i] < at) return false; if (order[i] === at) { at++; a.ok(q.x, q.y); if (at === n) r.next(400); } else a.bad(q.x, q.y); return true; }); },
        step() { r.step(); },
        draw() {
          const { c, w, h, u, t } = a; c.fillStyle = '#2b7fa8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = u * 0.8; c.beginPath(); const x = ((i * 211) % w) + sin(t / 600 + i) * u * 2, y = (i * 131) % h; c.arc(x, y, u * 6, 0.3, 1.4); c.stroke(); }
          spots().forEach((q, i) => { const d = order[i] < at; oval(c, q.x, q.y + u * 1.5, q.s * 0.42, q.s * 0.36, 'rgba(0,0,0,.25)'); oval(c, q.x, q.y, q.s * 0.42, q.s * 0.36, d ? '#7fbf6a' : '#c9c2b4'); oval(c, q.x - q.s * 0.12, q.y - q.s * 0.14, q.s * 0.14, q.s * 0.05, 'rgba(255,255,255,.4)', -0.3); if (L === 0 && order[i] === at) { c.strokeStyle = '#ffd23e'; c.lineWidth = u * 1.5; c.beginPath(); c.ellipse(q.x, q.y, q.s * 0.45, q.s * 0.39, 0, 0, TAU); c.stroke(); } a.text(String(order[i] + 1), q.x, q.y, q.s * 0.36, d ? '#fff' : '#1b1420'); });
        },
      };
    } },

  { id: 'maulwurf', name: 'Maulwurfpost', how: 'Tippe die Maulwürfe mit Brief an. Wer schläft, will nicht geweckt werden!', secs: [30, 26, 22, 20], goal: [8, 12, 15, 19],
    make(a) {
      const L = a.lv, n = [4, 6, 6, 9][L], holes = [...Array(n)].map(() => ({ end: 0 })); let next = 300;
      const spots = () => grid(a, n, 0.2, 0.96);
      return {
        down(p) { spots().some((q, i) => { const m = holes[i]; if (m.end < a.t || m.hit || !near(p, q, q.s * 0.48)) return false; m.hit = true; m.end = a.t + 180; m.sleep ? a.bad(q.x, q.y) : a.ok(q.x, q.y); return true; }); },
        step() { if (a.t < next) return; const free = holes.filter((m) => m.end < a.t - 250); if (free.length) { const m = pick(free), d = [2400, 1600, 1150, 850][L]; Object.assign(m, { from: a.t, end: a.t + d, hit: false, sleep: random() < [0, 0.2, 0.3, 0.38][L] }); } next = a.t + [950, 700, 540, 400][L]; },
        draw() {
          const { c, w, h, u, t } = a; c.fillStyle = '#6fae52'; c.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) line(c, (i * 137) % w, (i * 89) % h, ((i * 137) % w) + u, ((i * 89) % h) - u * 3, u * 0.7, '#5b9642');
          spots().forEach((q, i) => { const m = holes[i], s = q.s / 100, f = m.end > t ? min(1, (t - m.from) / 130, (m.end - t) / 130) : 0; c.save(); c.translate(q.x, q.y); c.scale(s, s); oval(c, 0, 26, 44, 17, '#6b4327'); oval(c, 0, 26, 34, 11, '#2d1b10'); if (f > 0) { c.save(); c.beginPath(); c.rect(-50, -70, 100, 97); c.clip(); c.translate(0, (1 - f) * 70); oval(c, 0, 4, 27, 34, '#4b3b4f'); oval(c, 0, -2, 11, 8, '#f0a3a8'); if (m.sleep) { c.strokeStyle = '#fff'; c.lineWidth = 3; for (const x of [-11, 11]) { c.beginPath(); c.arc(x, -15, 5, 0.2, 2.9); c.stroke(); } poly(c, [[-24, -20], [20, -26], [34, -52]], '#2f7be0'); circle(c, 34, -52, 5, '#fff'); } else { for (const x of [-10, 10]) { circle(c, x, -14, 5, '#fff'); circle(c, x, -14, 2.5, '#1b1420'); } box(c, -19, 6, 38, 24, 2, '#fff'); c.strokeStyle = '#d8322f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, 7); c.lineTo(0, 20); c.lineTo(18, 7); c.stroke(); } c.restore(); } c.restore(); });
        },
      };
    } },

  { id: 'drachen', name: 'Drachenwind', how: 'Halte gedrückt zum Steigen, lass los zum Sinken. Flieg zwischen den Wolken durch!', secs: [32, 28, 26, 24], goal: [6, 8, 10, 13],
    make(a) {
      const L = a.lv, gap = [0.52, 0.42, 0.34, 0.27][L], v = [0.00022, 0.00028, 0.00036, 0.00046][L]; let y = 0.5, vy = 0, holds = 0, safe = 0, dist = 0; const gates = [];
      return {
        down() { holds++; }, up() { holds = max(0, holds - 1); },
        step(dt) {
          vy += (holds ? -1 : 1) * dt * 0.0000016 * [0.7, 0.9, 1.1, 1.3][L]; vy *= 0.985; y += vy * dt; if (y < 0.16) { y = 0.16; vy = 0; } if (y > 0.92) { y = 0.92; vy = 0; }
          dist -= dt * v; if (dist <= 0) { gates.push({ x: 1.1, m: rnd(0.2 + gap / 2, 0.92 - gap / 2) }); dist = 0.55; }
          for (let i = gates.length; i--;) { const g = gates[i], o = g.x; g.x -= dt * v; if (o >= 0.25 && g.x < 0.25) { if (abs(y - g.m) < gap / 2) a.ok(a.w * 0.25, y * a.h); else a.bad(a.w * 0.25, y * a.h); } if (g.x < -0.2) gates.splice(i, 1); }
        },
        draw() {
          const { c, w, h, u, t } = a; hill(a, ['#59b7e8', '#d3f0fb'], ['#8cc46a', '#6bab4f'], 0.88);
          const puff = (x, y0) => { for (const [dx, dy, r] of [[-7, 2, 7], [0, -2, 9], [8, 2, 7]]) circle(c, x + dx * u, y0 + dy * u, r * u, '#5e6c86'); };
          for (const g of gates) { const top = (g.m - gap / 2) * h - u * 8, bot = (g.m + gap / 2) * h + u * 8; for (let q = top; q > -u * 10; q -= u * 13) puff(g.x * w, q); for (let q = bot; q < h + u * 10; q += u * 13) puff(g.x * w, q); }
          const x = w * 0.25, yy = y * h; c.strokeStyle = '#fff'; c.lineWidth = u * 0.7; c.beginPath(); c.moveTo(x, yy + u * 8); for (let i = 1; i < 6; i++) c.lineTo(x - i * u * 4, yy + u * 8 + i * u * 3 + sin(t / 150 + i) * u * 2); c.stroke();
          c.save(); c.translate(x, yy); c.rotate(max(-0.5, min(0.5, vy * 900))); poly(c, [[0, -u * 10], [u * 8, 0], [0, u * 10], [-u * 8, 0]], '#d8322f'); poly(c, [[0, -u * 10], [u * 8, 0], [0, 0]], '#ffd23e'); poly(c, [[0, u * 10], [-u * 8, 0], [0, 0]], '#8e2c86'); c.restore();
        },
      };
    } },

  { id: 'kisten', name: 'Kistenstapel', how: 'Tippe, wenn die Kiste genau über dem Stapel schwebt.', secs: [36, 32, 28, 26], goal: [5, 7, 9, 11],
    make(a) {
      const L = a.lv, W0 = [44, 36, 30, 24][L]; let tower, box0, dir = 1, cam = 0; const H = 8;
      const reset = () => { tower = [{ x: 0, w: W0 + 6 }]; box0 = { x: -30, w: W0 }; };
      const r = rounds(a, reset), reach = () => min(48, (a.w / a.u) * 0.42);
      return {
        down() {
          if (r.busy) return; const top = tower[tower.length - 1], lo = max(box0.x - box0.w / 2, top.x - top.w / 2), hi = min(box0.x + box0.w / 2, top.x + top.w / 2), y = a.h * 0.42;
          if (hi - lo < 3) { a.bad(a.w / 2, y, 'Daneben!'); r.next(700); return; }
          const good = hi - lo > box0.w * 0.88, w = L === 0 || good ? box0.w : hi - lo; tower.push({ x: L === 0 || good ? top.x : (lo + hi) / 2, w }); a.ok(a.w / 2 + top.x * a.u, y); dir = -dir; box0 = { x: dir > 0 ? -reach() : reach(), w };
        },
        step(dt) { r.step(); if (r.busy) return; box0.x += dir * (dt / 1000) * ([26, 38, 52, 70][L] + tower.length * 1.5); if (abs(box0.x) > reach()) { box0.x = Math.sign(box0.x) * reach(); dir = -Math.sign(box0.x); } cam += (max(0, tower.length - 4) * H - cam) * min(1, dt / 150); },
        draw() {
          const { c, w, h, u } = a; hill(a, ['#f7c98b', '#fbe9c4'], ['#b98a5a', '#8f6740'], 0.84); const base = h * 0.93;
          const crate = (x, y, bw, i) => { const X = w / 2 + (x - bw / 2) * u, Y = y; box(c, X, Y, bw * u, H * u, u, ['#c98a45', '#b8743a', '#d69a55'][i % 3]); c.strokeStyle = '#7a4a22'; c.lineWidth = u * 0.8; c.strokeRect(X + u * 0.6, Y + u * 0.6, bw * u - u * 1.2, H * u - u * 1.2); line(c, X + u * 2, Y + H * u - u * 2, X + bw * u - u * 2, Y + u * 2, u * 0.8, '#7a4a22'); };
          tower.forEach((b, i) => crate(b.x, base - (i + 1) * H * u + cam * u, b.w, i));
          if (!r.busy) { const y = base - (tower.length + 2) * H * u + cam * u; line(c, w / 2 + box0.x * u, 0, w / 2 + box0.x * u, y, u * 0.7, '#5a4a40'); crate(box0.x, y, box0.w, tower.length); }
        },
      };
    } },

  { id: 'angeln', name: 'Angelteich', how: 'Warte, bis der Schwimmer ganz abtaucht. Dann schnell tippen!', secs: [40, 36, 32, 30], goal: [4, 5, 6, 6],
    make(a) {
      const L = a.lv, win = [1700, 1050, 700, 480][L]; let bite, fake, got = null;
      const r = rounds(a, () => { bite = a.t + rnd(1200, 3200); fake = L > 1 && random() < 0.6 ? a.t + rnd(400, 900) : 0; got = null; });
      const deep = () => a.t > bite && a.t < bite + win;
      return {
        down() { if (r.busy) return; const x = a.w / 2, y = a.h * 0.45; if (deep()) { got = pick(['#ff8b4a', '#ffd23e', '#e0559b', '#8fd0ee']); a.ok(x, y); } else a.bad(x, y, 'Zu früh!'); r.next(800); },
        step() { r.step(); if (!r.busy && a.t > bite + win) { a.say('Weg ist er!'); r.next(500); } },
        draw() {
          const { c, w, h, u, t } = a; c.fillStyle = '#f9d9a0'; c.fillRect(0, 0, w, h * 0.42); circle(c, w * 0.75, h * 0.3, u * 9, '#fff1c2'); for (let i = 0; i < 6; i++) oval(c, (i * w) / 5, h * 0.42, w * 0.16, h * 0.07, '#5d8f6a'); c.fillStyle = '#2d7d92'; c.fillRect(0, h * 0.42, w, h); for (let i = 0; i < 10; i++) oval(c, ((i * 179) % w) + sin(t / 900 + i) * u * 3, h * 0.5 + ((i * 61) % (h * 0.45)), u * 12, u, 'rgba(255,255,255,.18)');
          const x = w / 2, y0 = h * 0.62, d = r.busy ? 0 : deep() ? 1 : fake && t > fake && t < fake + 260 ? 0.35 : 0, y = y0 + d * u * 13 + sin(t / 260) * u;
          c.strokeStyle = '#3b2a30'; c.lineWidth = u * 0.5; c.beginPath(); c.moveTo(w * 0.95, h * 0.12); c.quadraticCurveTo(w * 0.7, h * 0.4, x, y - u * 9); c.stroke();
          for (const s of [1, 1.6]) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = u * 0.7; c.beginPath(); c.ellipse(x, y0 + u * 2, u * (9 + d * 9) * s, u * (3 + d * 3) * s, 0, 0, TAU); c.stroke(); }
          c.save(); c.beginPath(); c.rect(0, 0, w, y0 + u * 2); c.clip(); box(c, x - u * 0.7, y - u * 12, u * 1.4, u * 8, u, '#3b2a30'); circle(c, x, y, u * 6, '#fff'); c.fillStyle = '#d8322f'; c.beginPath(); c.arc(x, y, u * 6, Math.PI, 0); c.fill(); c.restore();
          if (got) { c.save(); c.translate(x, h * 0.36); c.rotate(-0.8 + sin(t / 80) * 0.2); c.scale(u / 3, u / 3); PICS.Fisch(c, (f) => (f === '#ff8b4a' ? got : f)); c.restore(); }
        },
      };
    } },

  { id: 'schatten', name: 'Schattentheater', how: 'Welches Ding macht diesen Schatten? Tippe es an.', secs: [30, 26, 22, 20], goal: [6, 9, 11, 12],
    make(a) {
      const L = a.lv, n = [2, 3, 4, 6][L]; let set, want, rot;
      const r = rounds(a, () => { set = mix(Object.keys(PICS)).slice(0, n); want = pick(set); rot = L > 1 ? rnd(-1, 1) * (L === 3 ? 3 : 0.8) : 0; });
      const spots = () => grid(a, n, 0.58, 0.97);
      return {
        down(p) { if (r.busy) return; spots().some((q, i) => near(p, q, q.s * 0.48) && (set[i] === want ? a.ok(q.x, q.y) : a.bad(q.x, q.y), r.next(250), true)); },
        step() { r.step(); },
        draw() {
          const { c, w, h, u } = a; c.fillStyle = '#6e1f33'; c.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#7f2840' : '#5c1829'; c.fillRect((i * w) / 14, 0, w / 28, h); }
          oval(c, w / 2, h * 0.35, min(w * 0.42, u * 50), h * 0.2, '#ffe9b0'); const s = min(h * 0.32, w * 0.6); c.save(); c.translate(w / 2, h * 0.35); c.rotate(rot); pic(c, want, 0, 0, s, '#2b1a2e'); c.restore();
          spots().forEach((q, i) => { box(c, q.x - q.s * 0.46, q.y - q.s * 0.46, q.s * 0.92, q.s * 0.92, u * 3, '#fff7e6'); pic(c, set[i], q.x, q.y, q.s * 0.78); });
        },
      };
    } },

  { id: 'ei', name: 'Kuckucksei', how: 'Ein Ei sieht anders aus als die anderen. Finde es!', secs: [30, 26, 24, 22], goal: [6, 9, 10, 10],
    make(a) {
      const L = a.lv, n = [4, 9, 12, 20][L]; let odd, hue, diff;
      const r = rounds(a, () => { odd = int(0, n - 1); hue = int(0, 359); diff = [150, 70, 34, 20][L] * pick([-1, 1]); });
      const spots = () => grid(a, n, 0.17, 0.96);
      return {
        down(p) { if (r.busy) return; spots().some((q, i) => near(p, q, q.s * 0.48) && (i === odd ? (a.ok(q.x, q.y), r.next(250)) : a.bad(q.x, q.y), true)); },
        step() { r.step(); },
        draw() {
          const { c, w, h, u } = a; c.fillStyle = '#8a6a3f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = (i * 97) % w, y = (i * 61) % h; line(c, x, y, x + u * 9 * cos(i), y + u * 9 * sin(i), u * 0.9, i % 2 ? '#a9854f' : '#735630'); }
          spots().forEach((q, i) => { const H = hue + (i === odd ? diff : 0), s = q.s; oval(c, q.x + s * 0.03, q.y + s * 0.06, s * 0.33, s * 0.42, 'rgba(0,0,0,.25)'); oval(c, q.x, q.y, s * 0.32, s * 0.41, `hsl(${H} 62% 72%)`); for (const [dx, dy, z] of [[-0.12, -0.14, 0.045], [0.1, -0.05, 0.06], [-0.05, 0.12, 0.05], [0.13, 0.17, 0.035]]) circle(c, q.x + dx * s, q.y + dy * s, z * s, `hsl(${H} 45% 42%)`); });
        },
      };
    } },

  { id: 'uhrwerk', name: 'Uhrwerk', how: 'Tippe, wenn der Zeiger im goldenen Feld steht.', secs: [30, 26, 24, 22], goal: [6, 8, 10, 13],
    make(a) {
      const L = a.lv, wide = [1.5, 1, 0.68, 0.46][L]; let ang = 0, dir = 1, mid = 2, cool = 0;
      const off = () => abs(((ang - mid + Math.PI * 5) % TAU) - Math.PI);
      return {
        down() { if (a.t < cool) return; cool = a.t + 250; const y = a.h * 0.3; if (off() < wide / 2 + 0.05) { a.ok(a.w / 2, y); mid = (mid + rnd(1.6, 4.6)) % TAU; if (L > 1) dir = -dir; } else a.bad(a.w / 2, y); },
        step(dt) { ang = (ang + dir * (dt / 1000) * ([1.5, 2.1, 2.8, 3.6][L] + a.score * 0.06) + TAU) % TAU; },
        draw() {
          const { c, w, h, u } = a; c.fillStyle = '#2d3b36'; c.fillRect(0, 0, w, h);
          const gear = (x, y, R, n, f, turn) => { for (let i = 0; i < n; i++) { c.save(); c.translate(x, y); c.rotate((i * TAU) / n + turn); c.fillStyle = f; c.fillRect(-R * 0.12, -R * 1.14, R * 0.24, R * 0.3); c.restore(); } circle(c, x, y, R, f); };
          gear(w * 0.1, h * 0.25, u * 16, 10, '#6e5530', ang); gear(w * 0.92, h * 0.85, u * 20, 12, '#5c4727', -ang);
          const x = w / 2, y = h * 0.56, R = min(w, h * 0.8) * 0.44; gear(x, y, R * 0.98, 24, '#b08a45', 0); circle(c, x, y, R * 0.92, '#f7efd9'); c.strokeStyle = '#ffc21f'; c.lineWidth = R * 0.26; c.beginPath(); c.arc(x, y, R * 0.76, mid - wide / 2, mid + wide / 2); c.stroke();
          for (let i = 0; i < 12; i++) { const g = (i * TAU) / 12; line(c, x + cos(g) * R * 0.78, y + sin(g) * R * 0.78, x + cos(g) * R * 0.86, y + sin(g) * R * 0.86, u, '#4a3b22'); } line(c, x, y, x + cos(ang) * R * 0.8, y + sin(ang) * R * 0.8, u * 2.2, '#c8322f'); circle(c, x, y, u * 4, '#4a3b22');
        },
      };
    } },

  { id: 'igel', name: 'Igel im Herbst', how: 'Zieh den Igel hin und her, damit ihn keine Kastanie trifft. Jede, die daneben fällt, zählt.', secs: [30, 27, 25, 24], goal: [10, 16, 22, 32],
    make(a) {
      const L = a.lv; let x = 0.5, tx = 0.5, next = 600, hurt = 0; const nuts = [];
      return {
        down(p) { tx = p.x / a.w; }, move(p) { tx = p.x / a.w; },
        step(dt) {
          x += max(-1, min(1, (tx - x) * 12)) * (dt / 1000) * 1.3; x = min(0.93, max(0.07, x));
          if (a.t > next) { nuts.push({ x: random() < 0.45 ? min(0.95, max(0.05, x + rnd(-0.08, 0.08))) : rnd(0.05, 0.95), y: 0.02, s: rnd(0, 6) }); next = a.t + [1300, 850, 560, 380][L]; }
          for (let i = nuts.length; i--;) { const n = nuts[i]; n.y += (dt / 1000) * [0.3, 0.42, 0.56, 0.74][L]; if (n.y > 0.78 && n.y < 0.88 && abs(n.x - x) * a.w < a.u * 10) { nuts.splice(i, 1); hurt = a.t + 500; a.bad(x * a.w, a.h * 0.7, 'Aua!'); } else if (n.y > 0.9) { nuts.splice(i, 1); a.ok(n.x * a.w, a.h * 0.88, true); } }
        },
        draw() {
          const { c, w, h, u, t } = a; hill(a, ['#f3b562', '#f9dfae'], ['#c8743a', '#9c5a2d'], 0.82); for (const q of [0.12, 0.88]) { box(c, w * q - u * 3, h * 0.3, u * 6, h * 0.62, u, '#6b4327'); for (const [dx, dy] of [[-10, 0], [10, 2], [0, -9]]) circle(c, w * q + dx * u, h * 0.28 + dy * u, u * 13, ['#d8622f', '#e58b2a', '#c9492a'][(dx + 10) / 10]); }
          for (const n of nuts) { c.save(); c.translate(n.x * w, n.y * h); c.rotate(n.s + n.y * 6); oval(c, 0, 0, u * 4.6, u * 4.2, '#7a3b1c'); oval(c, 0, u * 2, u * 2.8, u * 1.6, '#d9b98a'); oval(c, -u * 1.5, -u * 1.8, u * 1.2, u * 0.7, '#c98a62', -0.5); c.restore(); }
          c.save(); c.translate(x * w, h * 0.87); c.scale((tx < x ? -1 : 1) * (u / 6), u / 6); if (t < hurt) c.rotate(sin(t / 30) * 0.12); for (let i = 0; i < 11; i++) { const g = Math.PI + (i * Math.PI) / 10; poly(c, [[cos(g) * 30 - 6, sin(g) * 28], [cos(g) * 56, sin(g) * 50], [cos(g) * 30 + 6, sin(g) * 28]], '#5a4030'); } oval(c, 0, 0, 40, 34, '#7a5a42'); oval(c, 34, 8, 22, 15, '#e8c9a0'); circle(c, 55, 5, 5, '#1b1420'); circle(c, 38, 0, 4, '#1b1420'); for (const f of [-18, 18]) oval(c, f + sin(x * 90) * 4, 33, 10, 6, '#e8c9a0'); c.restore();
        },
      };
    } },

  { id: 'sternbild', name: 'Sternbild', how: 'Zieh mit dem Finger von Stern zu Stern. Der nächste Stern blinkt.', secs: [35, 30, 26, 24], goal: [9, 15, 20, 26],
    make(a) {
      const L = a.lv, n = [4, 5, 7, 9][L]; let st, at, finger = null;
      const r = rounds(a, () => { st = mix(grid(a, 12, 0.18, 0.95)).slice(0, n).map((q) => ({ x: (q.x + rnd(-0.12, 0.12) * q.s) / a.w, y: (q.y + rnd(-0.12, 0.12) * q.s) / a.h })); at = 0; });
      const go = (p) => { finger = p; if (r.busy) return; const s = st[at]; if (hypot(s.x * a.w - p.x, s.y * a.h - p.y) < a.u * [12, 9, 7, 6][L]) { a.ok(p.x, p.y); if (++at === n) r.next(900); } };
      return {
        down: go, move: go, up() { finger = null; if (L > 1 && at > 0 && at < n) { at = 0; a.say('Nicht absetzen!'); } }, step() { r.step(); },
        draw() {
          const { c, w, h, u, t } = a; const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#12205a'); g.addColorStop(1, '#5a2a78'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) circle(c, (i * 131) % w, (i * 71) % h, 1 + (i % 3) * 0.6, 'rgba(255,255,255,.5)');
          const P = (s) => [s.x * w, s.y * h]; for (let i = 1; i < n; i++) { if (i < at) line(c, ...P(st[i - 1]), ...P(st[i]), u * 1.6, '#ffe38a'); else if (L < 2) { c.setLineDash([u, u * 3]); line(c, ...P(st[i - 1]), ...P(st[i]), u * 0.6, 'rgba(255,255,255,.4)'); c.setLineDash([]); } }
          if (finger && at > 0 && at < n) line(c, ...P(st[at - 1]), finger.x, finger.y, u, 'rgba(255,227,138,.6)');
          st.forEach((s, i) => { const [x, y] = P(s), next = i === at, z = u * [16, 13, 11, 10][L] * (next ? 1.15 + sin(t / 130) * 0.25 : 1); if (next) circle(c, x, y, z * 0.75, 'rgba(255,227,138,.3)'); pic(c, 'Stern', x, y, z, i < at || next ? null : '#aab4e8'); });
        },
      };
    } },

  { id: 'murmeln', name: 'Murmelgläser', how: 'In welchem Glas sind mehr Murmeln? Tippe es an, bevor es verdeckt wird.', secs: [30, 26, 22, 20], goal: [6, 9, 11, 11],
    make(a) {
      const L = a.lv; let n, dots, until;
      const r = rounds(a, () => { const b = int(...[[1, 3], [4, 8], [8, 14], [12, 20]][L]), d = int(...[[3, 5], [3, 4], [2, 4], [2, 3]][L]); n = mix([b, b + d]); until = a.t + [9999, 4000, 1800, 1100][L]; dots = n.map((k) => mix([...Array(min(30, k + int(0, 4))).keys()]).slice(0, k).sort((x, y) => x - y).map((i) => ({ x: (i % 5) - 2 + rnd(-0.16, 0.16), y: floor(i / 5) + rnd(-0.16, 0.16), f: pick(['#d8322f', '#2f7be0', '#35a552', '#a045b5', '#f58a26']) }))); });
      const spots = () => { const s = min(a.w * 0.46, a.h * 0.72); return [-1, 1].map((d) => ({ x: a.w / 2 + d * min(a.w * 0.25, s * 0.56), y: a.h * 0.57, s })); };
      return {
        down(p) { if (r.busy) return; spots().some((q, i) => abs(p.x - q.x) < q.s * 0.5 && abs(p.y - q.y) < q.s * 0.6 && (n[i] > n[1 - i] ? a.ok(q.x, q.y) : a.bad(q.x, q.y), r.next(450), true)); },
        step() { r.step(); },
        draw() {
          const { c, w, h, u, t } = a; c.fillStyle = '#f0d9b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#a9744a'; c.fillRect(0, h * 0.85, w, h); c.fillStyle = '#8f5f3a'; c.fillRect(0, h * 0.85, w, u * 2);
          spots().forEach((q, i) => { const s = q.s; box(c, q.x - s * 0.4, q.y - s * 0.44, s * 0.8, s * 0.86, s * 0.12, 'rgba(255,255,255,.75)'); for (const m of dots[i]) { const mx = q.x + m.x * s * 0.145, my = q.y + s * 0.33 - m.y * s * 0.135; circle(c, mx, my, s * 0.06, m.f); circle(c, mx - s * 0.02, my - s * 0.02, s * 0.015, '#fff'); } c.strokeStyle = '#7fa6b8'; c.lineWidth = u; c.beginPath(); c.roundRect(q.x - s * 0.4, q.y - s * 0.44, s * 0.8, s * 0.86, s * 0.12); c.stroke(); box(c, q.x - s * 0.34, q.y - s * 0.54, s * 0.68, s * 0.12, u, '#c8452f'); if (t > until && !r.busy) { box(c, q.x - s * 0.43, q.y - s * 0.47, s * 0.86, s * 0.92, s * 0.08, '#5a3a6e'); a.text('?', q.x, q.y, s * 0.4); } });
        },
      };
    } },
];

// ---- Ablauf ----
// players: ein Spieler (allein) oder zwei (Duell, der erste sitzt oben). turned dreht ein Einzelspiel.
// Im Duell läuft die Zeit nach dem jüngeren Spieler. Jeder hat sein eigenes Ziel, passend zum Alter.
// Wer es zuerst erreicht, gewinnt. Läuft die Zeit ab, zählt, wer näher an seinem Ziel ist.
// Ergebnis: allein { win, score }, im Duell { winner: 0, 1 oder -1 }
export function play(root, game, players, { turned = false, tone = () => {} } = {}) {
  return new Promise((resolve) => {
    const cv = document.createElement('canvas'); cv.className = 'stage'; root.append(cv);
    const c = cv.getContext('2d'), duel = players.length === 2, lvs = players.map((p) => levelOf(p.age)), TIME = max(...lvs.map((l) => game.secs[l])) * 1000;
    let W, H, t = -3000, last = 0, raf, end = null, beat = 4;
    const arenas = players.map((p, i) => {
      const a = { c, lv: lvs[i], p, t: 0, score: 0, fx: [], tone, goal: Math.ceil((game.goal[lvs[i]] * TIME) / (game.secs[lvs[i]] * 1000)), flip: duel ? i === 0 : turned };
      const pop = (x, y, s, f) => { a.fx.push({ x, y, s, f, at: t }); };
      a.text = (s, x, y, size, f = '#fff', weight = 800) => { c.font = `${weight} ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y, a.w * 0.94); };
      a.ok = (x, y, quiet) => { a.score++; pop(x, y, '+1', '#fff'); if (!quiet) tone(660 + min(a.score, 12) * 30); if (a.score >= a.goal) { if (!duel) a.win(); else if (!end) { end = { at: t, winner: i }; tone(880); } } };
      a.bad = (x, y, s) => { if (a.lv > 0 && a.score > 0) { a.score--; pop(x, y, s || '−1', '#ffd23e'); } else pop(x, y, s || 'Hoppla', '#ffd23e'); tone(180); };
      a.say = (s) => pop(a.w / 2, a.h * 0.3, s, '#fff');
      const stop = (win, s) => { if (!end) { end = { at: t, win, s }; tone(win ? 880 : 150); } };
      a.win = (s = 'Geschafft!') => stop(true, s); a.lose = (s = 'Schade!') => stop(false, s);
      return a;
    });
    const share = (i) => arenas[i].score / arenas[i].goal;
    const fit = () => { const q = min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * q; cv.height = H * q; c.setTransform(q, 0, 0, q, 0, 0); for (const a of arenas) { a.w = W; a.h = duel ? H / 2 : H; a.u = min(a.w, a.h) / 100; } };
    fit(); for (const a of arenas) a.g = game.make(a);
    const held = new Map();
    const local = (e, a) => { const r = cv.getBoundingClientRect(); let x = e.clientX - r.left, y = e.clientY - r.top; if (a.flip) { x = W - x; y = H - y; } return { x, y: duel ? y - H / 2 : y, id: e.pointerId }; };
    const down = (e) => { e.preventDefault(); const y = e.clientY - cv.getBoundingClientRect().top, a = duel ? arenas[y < H / 2 ? 0 : 1] : arenas[0]; held.set(e.pointerId, a); if (t >= 0 && !end) a.g.down?.(local(e, a)); };
    const move = (e) => { const a = held.get(e.pointerId); if (a && t >= 0 && !end) a.g.move?.(local(e, a)); };
    const up = (e) => { const a = held.get(e.pointerId); held.delete(e.pointerId); if (a && t >= 0 && !end) a.g.up?.(local(e, a)); };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
    addEventListener('resize', fit);
    const paint = (a) => {
      c.save(); if (a.flip) { c.translate(W, H); c.rotate(Math.PI); } if (duel) c.translate(0, H / 2);
      c.beginPath(); c.rect(0, 0, a.w, a.h); c.clip(); a.g.draw();
      for (const f of a.fx) { const q = (t - f.at) / 800; c.globalAlpha = max(0, 1 - q); c.lineJoin = 'round'; c.font = `800 ${a.u * 8}px Rubik, sans-serif`; c.textAlign = 'center'; c.strokeStyle = '#1b1420'; c.lineWidth = a.u * 2; const x = min(a.w * 0.85, max(a.w * 0.15, f.x)), y = max(a.h * 0.16, f.y - q * a.u * 14); c.strokeText(f.s, x, y); a.text(f.s, x, y, a.u * 8, f.f); c.globalAlpha = 1; }
      const size = max(18, a.u * 5.5), col = COLORS[a.p.color]; box(c, 0, 0, a.w, size * 1.9, 0, col.bg);
      a.text(`${a.p.name}: ${a.score} von ${a.goal}`, a.w / 2, size, size, col.ink);
      if (t < 0 || end) { c.fillStyle = 'rgba(27,20,32,.6)'; c.fillRect(0, size * 1.9, a.w, a.h); const s = end ? (duel ? (end.winner < 0 ? 'Gleichstand!' : arenas[end.winner] === a ? 'Gewonnen!' : 'Knapp daneben') : end.s) : String(Math.ceil(-t / 1000)); a.text(s, a.w / 2, a.h * 0.55, a.u * (end ? 13 : 28)); }
      c.restore();
    };
    const frame = (now) => {
      const dt = min(50, last ? now - last : 16); last = now; t += dt;
      if (t < 0) { const n = Math.ceil(-t / 1000); if (n < beat) { beat = n; tone(440); } }
      if (t >= 0 && !end) {
        for (const a of arenas) { a.t = t; a.g.step?.(dt); }
        if (t >= TIME && !end) end = duel ? { at: t, winner: abs(share(0) - share(1)) < 0.02 ? -1 : share(0) > share(1) ? 0 : 1 } : { at: t, win: false, s: 'Zeit ist um!' };
      }
      for (const a of arenas) a.fx = a.fx.filter((f) => t - f.at < 800);
      arenas.forEach(paint);
      const f = max(0, 1 - max(0, t) / TIME), y = duel ? H / 2 - 4 : turned ? 0 : H - 10; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, y, W, duel ? 8 : 10); c.fillStyle = '#ffd23e'; c.fillRect((W * (1 - f)) / 2, y, W * f, duel ? 8 : 10);
      if (end && t - end.at > 1900) {
        cancelAnimationFrame(raf); for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, up); removeEventListener('resize', fit); cv.remove();
        return resolve(duel ? { winner: end.winner } : { win: end.win, score: arenas[0].score });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}
