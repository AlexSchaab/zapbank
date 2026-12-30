// Zeichenspiele mit Physik: malen, loslassen, zuschauen. Feld: 100 breit, H hoch (je nach Gerät). Den Ablauf macht physik.js.
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, int, pick, mix } from './draw.js';
import { drawEmil } from './games.js';
import { clamp, shade, sky, glow, ball } from './modern.js';
import { STEP, world, wall, solid, slim, pen, length, sketch } from './physik.js';

const { PI, sign, atan2 } = Math, INK = '#fff';
const inside = (b, H) => b.x > -6 && b.x < 106 && b.y < H + 8;
const slow = (w, b) => { w.rest = hypot(b.vx, b.vy) < 1.6 && abs(b.w) < 0.3 ? (w.rest || 0) + STEP : 0; return w.rest > 1.1; };
const block = (x, y, bw, bh, a = 0) => ({ x, y, a, p: [[-bw, -bh], [bw, -bh], [bw, bh], [-bw, bh]], closed: true, r: 0.6 });
const shape = (c, b, f, edge = '') => { c.beginPath(); b.q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (b.closed) c.closePath(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = b.r * 2; c.strokeStyle = edge || f; c.stroke(); if (b.closed) { c.fillStyle = f; c.fill(); } };
// Farbstift mit Schatten und Glanz
const crayon = (c, s, f = '#ffd23e', w = 1.8) => { c.save(); c.translate(0.5, 0.8); pen(c, s, w, 'rgba(0,0,0,.28)'); c.restore(); pen(c, s, w, f); c.save(); c.translate(-0.15, -0.3); pen(c, s, w * 0.28, 'rgba(255,255,255,.6)'); c.restore(); };
const face = (c, x, y, r, a = 0, joy = false) => { c.save(); c.translate(x, y); c.rotate(a); for (const k of [-1, 1]) { circle(c, k * r * 0.36, -r * 0.12, r * 0.22, '#fff'); circle(c, k * r * 0.36 + r * 0.05, -r * 0.1, r * 0.11, '#1b1420'); } c.strokeStyle = '#1b1420'; c.lineWidth = r * 0.12; c.lineCap = 'round'; c.beginPath(); c.arc(0, r * 0.18, r * (joy ? 0.42 : 0.28), 0.25, PI - 0.25); c.stroke(); c.restore(); };
const bucketBack = (c, x, y, hw, h, f) => { oval(c, x, y, hw + 1, 1.7, shade(f, 0.45)); };
const bucketFront = (c, x, y, hw, h, f, t = 0) => { poly(c, [[x - hw - 1, y], [x + hw + 1, y], [x + hw - 1, y + h], [x - hw + 1, y + h]], f); poly(c, [[x - hw - 1, y], [x - hw + 2, y], [x - hw + 3, y + h], [x - hw + 1, y + h]], shade(f, 1.35)); poly(c, [[x + hw - 2, y], [x + hw + 1, y], [x + hw - 1, y + h], [x + hw - 3, y + h]], shade(f, 0.7)); box(c, x - hw - 2, y - 1, 2 * hw + 4, 2.4, 1.2, shade(f, 1.2)); const s = y - 7 - 1.4 * abs(sin(t * 3)); poly(c, [[x - 3, s - 3], [x + 3, s - 3], [x, s]], '#ffd23e'); };
const bucket = (w, x, y, hw, h) => { wall(w, [[x - hw - 0.6, y], [x - hw + 0.8, y + h]], { r: 0.8, mu: 0.2 }); wall(w, [[x + hw + 0.6, y], [x + hw - 0.8, y + h]], { r: 0.8, mu: 0.2 }); wall(w, [[x - hw, y + h], [x + hw, y + h]], { r: 0.8 }); };
const clouds = (c, a, t, f, n = 5) => { c.fillStyle = f; for (let i = 0; i < n; i++) { const x = ((i * 47 + t * (1 + (i % 3))) % (a.w + 50)) - 25, y = a.top + 6 + ((i * 29) % 40), s = 4 + (i % 3) * 2; c.beginPath(); c.ellipse(x, y, s * 2, s * 0.7, 0, 0, TAU); c.ellipse(x - s * 0.5, y - s * 0.5, s, s * 0.7, 0, 0, TAU); c.ellipse(x + s * 0.6, y - s * 0.35, s * 0.8, s * 0.55, 0, 0, TAU); c.fill(); } };
const paths = (w, b, T) => { const l = []; for (let t = 0; t < T; t += STEP) { w.step(); l.push([b.x, b.y, b.vx, b.vy, t]); if (b.x < -4 || b.x > 104 || b.y > 130) break; } return l; };

// Was höhere Stufen wirklich schwerer macht: Sterne, die unterwegs alle eingesammelt werden müssen, und Stacheln dicht neben der Bahn.
// Beides wird an eine Bahn gelegt, die mit der Lösung des Programms sicher funktioniert.
const spice = (lv, L, H, path, { stars = [0, 0, 0, 0, 0], spikes = [0, 0, 0, 0, 0], end = path.at(-1) }) => {
  const far = (x, y, l, d) => l.every((q) => hypot(q[0] - x, q[1] - y) > d), near = [12, 11, 9.5, 8, 7][L]; lv.stars = []; lv.spikes = []; lv.sr = [7, 7, 6.5, 6, 5.2][L]; if (path.length < 8) return;
  for (let i = 0; i < 40 && lv.stars.length < stars[L]; i++) { const [x, y] = path[int(floor(path.length * 0.15), floor(path.length * 0.88))]; if (y > 6 && y < H - 6 && x > 6 && x < 94 && hypot(x - path[0][0], y - path[0][1]) > 14 && hypot(x - end[0], y - end[1]) > 13 && lv.stars.every((s) => hypot(s.x - x, s.y - y) > 14)) lv.stars.push({ x, y }); }
  for (let i = 0; i < 90 && lv.spikes.length < spikes[L]; i++) { const r = rnd(1.8, 2.8), w = rnd(0, TAU), q = pick(path), d = r + near + rnd(0, 3), x = q[0] + d * cos(w), y = q[1] + d * sin(w); if (x < 5 || x > 95 || y < 12 || y > H - 16 || !far(x, y, path, r + near) || lv.sol.some((s) => !far(x, y, s, r + 5)) || lv.stars.some((s) => hypot(s.x - x, s.y - y) < r + 6) || lv.spikes.some((s) => hypot(s.x - x, s.y - y) < 9) || hypot(x - end[0], y - end[1]) < 12) continue; lv.spikes.push({ x, y, r }); }
};
const extras = (o, lv, R = 3) => { const go = o.step; o.got = new Set(); o.step = function () { const r = go.call(o), b = o.b; lv.stars?.forEach((s, i) => { if (hypot(b.x - s.x, b.y - s.y) < lv.sr) o.got.add(i); }); if (lv.spikes?.some((k) => hypot(b.x - k.x, b.y - k.y) < k.r + R)) { o.why = 'Autsch, Stacheln!'; return 'fail'; } if (r === 'win' && lv.stars?.length > o.got.size) { o.why = 'Da fehlt noch ein Stern!'; return 'fail'; } return r; }; return o; };
const drawExtras = (c, lv, w, t) => {
  for (const k of lv.spikes || []) { c.save(); c.translate(k.x, k.y); c.rotate(t * 0.8 + k.x); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; poly(c, [[cos(a - 0.3) * k.r * 0.8, sin(a - 0.3) * k.r * 0.8], [cos(a) * k.r * 1.45, sin(a) * k.r * 1.45], [cos(a + 0.3) * k.r * 0.8, sin(a + 0.3) * k.r * 0.8]], '#f0687c'); } ball(c, 0, 0, k.r, '#c22f45'); c.restore(); }
  (lv.stars || []).forEach((s, i) => { const on = w.got?.has(i), r = on ? 1.4 : 3.1 + 0.25 * sin(t * 4 + i); c.globalAlpha = on ? 0.35 : 0.22; circle(c, s.x, s.y, on ? 2.6 : min(4.6, lv.sr || 9), '#ffd23e'); c.globalAlpha = on ? 0.5 : 1; for (const [k, f] of [[1.25, '#7a4b00'], [1, '#ffd23e']]) poly(c, Array.from({ length: 10 }, (_, n) => { const a = -PI / 2 + (n * PI) / 5 + 0.15 * sin(t * 2 + i), q = r * k * (n % 2 ? 0.48 : 1); return [s.x + q * cos(a), s.y + q * sin(a)]; }), f); c.globalAlpha = 1; });
};

// ---- 1. Linien malen, damit die Figur in den Eimer rollt ----
const FIGS = { kugel: { r: 3.4, f: '#ff5f6d' }, kiste: { p: [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]], closed: true, r: 0.8, f: '#ff9f43' }, sechseck: { p: [0, 1, 2, 3, 4, 5].map((i) => [2.9 * cos((i * TAU) / 6), 2.9 * sin((i * TAU) / 6)]), closed: true, r: 0.7, f: '#28c7fa' }, stern: { p: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const r = i % 2 ? 1.9 : 3.6; return [r * sin((i * TAU) / 10), -r * cos((i * TAU) / 10)]; }), closed: true, r: 0.5, f: '#ffd23e' }, dreieck: { p: [[0, -3.2], [3, 2], [-3, 2]], closed: true, r: 0.7, f: '#39d98a' } };
const LINIEN = {
  level(L, n, H) {
    const fig = pick(n < 1 || L === 0 ? ['kugel', 'kugel', 'sechseck'] : Object.keys(FIGS)), x = rnd(16, 84), d = x < 50 ? 1 : -1, y = rnd(0.3, 0.5) * H, sol = [[[x - d * rnd(5, 9), y], [x + d * rnd(16, 34), y + rnd(7, 22)]]];
    const lv = { fig, x, y: 8, sol, blocks: [], gx: -99, hw: [10, 9, 7.6, 6.8, 6.08][L], ink: 62, need: 1, max: 3 }; for (let i = 0, m = max(0, L + min(2, n) - 1 + int(0, 1)); i < m; i++) { const bx = rnd(8, 92), by = rnd(0.32, 0.82) * H; if (hypot(bx - x, by - 8) > 16) lv.blocks.push(random() < 0.5 ? { x: bx, y: by, r: rnd(2.5, 4.5) } : block(bx, by, rnd(3, 8), 0.8, rnd(-0.5, 0.5))); }
    const w = this.world(lv, H); w.ink(sol[0]); const t = paths(w, w.b, 7).find((q) => q[1] > H - 12); if (!t || t[0] < 13 || t[0] > 87 || abs(t[0] - x) < 18) return null; lv.gx = t[0]; const w2 = this.world(lv, H); w2.ink(sol[0]); spice(lv, L, H, paths(w2, w2.b, 7).filter((q) => q[1] < H - 12), { stars: [0, 0, 1, 2, 3], spikes: [0, 1, 2, 3, 4] }); return lv;
  },
  world(lv, H = lv.H) {
    const w = world(); for (const b of lv.blocks) w.add({ ...b, mu: 0.3, e: b.p ? 0 : 0.35 }); if (lv.gx > 0) bucket(w, lv.gx, H - 11, lv.hw, 9); const b = w.add({ x: lv.x, y: lv.y, m: 1, mu: 0.35, e: 0.12, ...FIGS[lv.fig] });
    return extras({ w, b, ink: (s) => wall(w, slim(s), { mu: 0.3 }), end: () => [b.x, b.y], step() { w.step(); if (b.y > H - 8.5 && abs(b.x - lv.gx) < lv.hw) return 'win'; if (!inside(b, H) || slow(this, b)) return 'fail'; }, party() { w.step(); } }, lv);
  },
  back(a, lv, t) { sky(a, '#5b3df0', '#8f5bff', '#ff8fb8'); const { c } = a; for (let i = 0; i < 7; i++) { c.globalAlpha = 0.1; circle(c, ((i * 37) % 100) * a.w / 100, a.top + ((i * 53) % 90) * (a.h - a.top) / 90 + 3 * sin(t * 0.6 + i), 7 + (i % 3) * 5, '#fff'); } c.globalAlpha = 1; },
  draw(c, lv, w, t, { strokes, cur, mode }) {
    const H = lv.H, { b } = w; bucketBack(c, lv.gx, H - 11, lv.hw, 9, '#ff5f8f'); for (const k of w.w.all) if (!k.m && lv.blocks.some((o) => o.x === k.x && o.y === k.y)) { c.save(); c.translate(0.6, 1.1); k.p.length > 1 ? shape(c, k, 'rgba(20,10,50,.3)') : circle(c, k.x, k.y, k.r, 'rgba(20,10,50,.3)'); c.restore(); k.p.length > 1 ? shape(c, k, '#2de2c5') : ball(c, k.x, k.y, k.r, '#2de2c5'); }
    drawExtras(c, lv, w, t); strokes.forEach((s) => crayon(c, s)); if (cur) crayon(c, cur); if (mode === 'plan') { const y = lv.y + 6 + sin(t * 5); poly(c, [[lv.x - 1.8, y], [lv.x + 1.8, y], [lv.x, y + 2.4]], 'rgba(255,255,255,.75)'); }
    const f = FIGS[lv.fig].f; if (lv.fig === 'kugel') { ball(c, b.x, b.y, 3.4, f); } else { shape(c, b, f, shade(f, 0.8)); } face(c, b.x, b.y, 2.9, b.a, mode === 'won'); bucketFront(c, lv.gx, H - 11, lv.hw, 9, '#ff5f8f', t);
  },
};

// ---- 2. Straße malen, damit das Auto über die Lücken kommt ----
// Schwerer wird die Strecke, nicht das Auto: mehr Lücken und Stufen, Sterne über Hügeln und Senken, hängende Stacheln, weniger Farbe
// Stampfer fahren auf und ab: Wer den Finger im falschen Moment hebt, fährt hinein. Das Ei auf dem Dach rollt bei steilen und holprigen Straßen herunter.
const ram = (k, t) => (k.per ? k.y + (k.drop * (1 - cos((t / k.per) * TAU + k.ph))) / 2 : k.y);
const EGG = 4;
const BRUECKE = {
  tries: [0, 0, 0, 3, 2],
  level(L, n, H) {
    const gaps = [1, 1, 1 + (n > 0), 2 + (n % 2), 3][L], h = [], sol = [], stars = [], spikes = [], y0 = rnd(0.48, 0.64) * H; let x = gaps > 2 ? rnd(19.5, 20.5) : rnd(19, 23), y = y0; h.push([-8, x, y]);
    for (let i = 0; i < gaps; i++) {
      const g = gaps > 2 ? rnd(12, 14.5) : gaps > 1 ? rnd(17, 22) : rnd(18, [28, 34, 40, 44, 44][L]), up = rnd(-1, 1) * [5, 9, 13, 14, 15][L] * [0, 1, 0.65, 0.4][gaps], y2 = clamp(y + up, 0.36 * H, 0.8 * H), x2 = x + g, e = i === gaps - 1 ? 108 : x2 + (gaps > 2 ? rnd(8.5, 9.5) : rnd(12, 16)), bend = L > 1 ? pick([-1, 1]) * g * (gaps > 2 ? rnd(0.12, 0.22) : rnd(0.16, 0.34)) : rnd(0, 3), road = (q) => y + (y2 - y) * clamp((q * (g + 10) - 5) / g, 0, 1) - 1.2 - bend * sin(clamp((q * (g + 10) - 5) / g, 0, 1) * PI);
      sol.push([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((q) => [x - 5 + (g + 10) * q, road(q)])); if (road(0.5) > H - 8) return null;
      if (L > 1) { stars.push({ x: x + g / 2, y: road(0.5) - 6.2 }); if (L > 2 || i === gaps - 1) spikes.push({ x: x + g / 2 + rnd(-2, 2), y: road(0.5) - 19, r: 2.4, rope: true, drop: 13, per: [0, 0, 4, 3.2, 2.6][L], ph: 0 }); }
      h.push([x2, e, y2]); x = e; y = y2;
    }
    const total = sol.reduce((v, s) => v + length(s), 0), last = h.at(-1), lv = { H, h, sol, y0, stars, spikes, sr: [7, 7, 5.4, 4.8, 4.2][L], ink: total * [2, 1.6, 1.3, 1.16, 1.07][L] + 5, need: gaps, max: gaps + 1, T: 13, rocks: L > 0 && gaps < 3 && 100 - last[0] > 26 && random() < 0.6 ? [[last[0] + rnd(10, 14), last[2]]] : [], look: int(0, 3), egg: L > 2 };
    if (spikes.length) { const free = this.world({ ...lv, spikes: [] }), at = spikes.map(() => 0); sol.forEach((s) => free.ink(s)); let t = 0, e; while (!(e = free.step()) && t < 13) { t += STEP; spikes.forEach((k, i) => { if (!at[i] && free.b.x > k.x) at[i] = t; }); } if (e !== 'win') return null; spikes.forEach((k, i) => { k.ph = -(at[i] / k.per) * TAU; }); }
    return lv;
  },
  world(lv, H = lv.H) {
    const w = world(); for (const [x1, x2, y] of lv.h) w.add({ x: (x1 + x2) / 2, y: y + 30, p: [[-(x2 - x1) / 2, -30], [(x2 - x1) / 2, -30], [(x2 - x1) / 2, 30], [-(x2 - x1) / 2, 30]], closed: true, r: 0, mu: 0.9 }); for (const [x, y] of lv.rocks) w.add({ x, y: y + 1.4, r: 2.4, mu: 0.9 });
    const b = w.add({ x: 9, y: lv.y0 - 2.5, p: [[-3.6, 0], [3.6, 0]], r: 2.4, m: 2, mu: 0.9, drive: 0 }), end = lv.h.at(-1)[2];
    const got = new Set(); return { w, b, got, t: 0, egg: 0, roll: 0, idle(q) { this.t += q; }, ink: (s) => wall(w, slim(s), { mu: 0.9 }), end: () => [b.x, b.y - 4], step() { b.drive = 30; w.step(); this.t += STEP; b.w = clamp(b.w, -5, 5);
      if (lv.egg) { this.roll += (36 * sin(b.a) - 9 * this.egg - 3.4 * this.roll) * STEP; this.egg += this.roll * STEP; if (abs(this.egg) > EGG) { this.why = 'Das Ei ist runtergerollt!'; return 'fail'; } }
       const cx = b.x + 4 * sin(b.a), cy = b.y - 4 * cos(b.a); lv.stars.forEach((s, i) => { if (hypot(cx - s.x, cy - s.y) < lv.sr) got.add(i); }); for (const k of lv.spikes) { const dx = k.x - b.x, dy = ram(k, this.t) - b.y, u = dx * cos(b.a) + dy * sin(b.a), v = dy * cos(b.a) - dx * sin(b.a); if (abs(u) < 4.4 + k.r && v > -8.4 - k.r && v < 1) { this.why = 'Autsch, Stacheln!'; return 'fail'; } } if (b.x > 90 && b.y < end + 1) { if (got.size === lv.stars.length) return 'win'; this.why = 'Da fehlt noch ein Stern!'; return 'fail'; } if (!inside(b, H) || b.y > max(...lv.h.map((k) => k[2])) + 14 || abs(b.a) > 2.2 || slow(this, b)) return 'fail'; }, party() { if (b.x < 120) w.step(); } };
  },
  back(a, lv, t) { const l = lv?.look || 0, F = [['#ff7b54', '#ffb26b', '#ffd56b'], ['#1f2a6b', '#5b3a9e', '#ff7eb6'], ['#4aa8ff', '#9adcff', '#e8fbff'], ['#0b5c6b', '#26a69a', '#d4f1c5']][l]; sky(a, ...F); const { c } = a; circle(c, a.w * 0.72, a.top + 22, 10, 'rgba(255,255,255,.55)'); for (const [k, d] of [[0.5, 0.75], [0.62, 0.55]]) { c.fillStyle = shade(F[0], d); c.beginPath(); c.moveTo(0, a.h); for (let x = 0; x <= a.w + 6; x += 6) c.lineTo(x, a.top + (a.h - a.top) * (k + 0.09 * sin(x * 0.06 + d * 30) + 0.04 * sin(x * 0.13 + d * 9))); c.lineTo(a.w, a.h); c.fill(); } },
  draw(c, lv, w, t, { strokes, cur, mode }) {
    const { b } = w, H = lv.H; for (const [x1, x2, y] of lv.h) { c.fillStyle = '#4a2f3d'; c.fillRect(x1, y, x2 - x1, H - y + 90); c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 9; i++) c.fillRect(x1 + ((i * 17) % max(1, x2 - x1 - 4)), y + 6 + i * 5, 4, 2); c.fillStyle = '#2b2630'; c.fillRect(x1, y, x2 - x1, 2.6); c.fillStyle = '#ffd23e'; for (let x = x1 + 2; x < x2 - 2; x += 7) c.fillRect(x, y + 1, 3.4, 0.6); }
    for (const [x, y] of lv.rocks) ball(c, x, y + 1.4, 2.4, '#8c8794'); const y = lv.h.at(-1)[2]; line(c, 93, y, 93, y - 13, 0.9, '#fff'); const f = sin(t * 5); poly(c, [[93, y - 13], [84, y - 11 + f], [93, y - 8]], '#39d98a');
    for (const s of [...strokes, cur || []]) if (s.length) { pen(c, s, 2.6, '#1b1420'); pen(c, s, 1.9, '#3b3547'); c.setLineDash([2.6, 2.6]); pen(c, s, 0.45, '#ffd23e'); c.setLineDash([]); }
    const rams = lv.spikes.map((k) => ({ ...k, y: ram(k, w.t) })); for (const k of rams) { line(c, k.x, -80, k.x, k.y, 1.8, '#5b5468'); line(c, k.x, -80, k.x, k.y, 0.7, '#8f889c'); } drawExtras(c, { ...lv, spikes: rams }, w, t); c.save(); c.translate(b.x, b.y); c.rotate(b.a); if (mode === 'plan') c.translate(0, 0.15 * sin(t * 30)); box(c, -6, -5.2, 12, 4.6, 1.6, '#e2473a'); box(c, -3.6, -8.4, 7.4, 4.2, 1.6, '#e2473a'); box(c, -2.9, -7.8, 2.9, 2.8, 0.7, '#bfe9ff'); box(c, 0.5, -7.8, 2.7, 2.8, 0.7, '#bfe9ff'); box(c, -6, -4.9, 12, 1, 0.5, '#ff8a75'); circle(c, 5.6, -3, 0.8, '#fff6c2'); if (lv.egg) { line(c, -3.4, -8.7, 3.4, -8.7, 0.7, '#7a4b00'); c.save(); c.translate(w.egg, -10.5 + max(0, abs(w.egg) - 3)); c.rotate(w.egg * 0.5); c.scale(1, 1.25); circle(c, 0, 0, 1.75, '#7a5a3a'); circle(c, 0, 0, 1.45, '#fff4dc'); circle(c, -0.45, -0.45, 0.4, '#fff'); c.restore(); } for (const x of [-3.6, 3.6]) { circle(c, x, 0, 2.4, '#1b1420'); circle(c, x, 0, 1.1, '#cfd3dc'); line(c, x - cos(b.x / 2.4), -sin(b.x / 2.4), x + cos(b.x / 2.4), sin(b.x / 2.4), 0.4, '#5d5668'); } c.restore();
  },
};

// ---- 3. Klötze malen, die wirklich fallen und die Kugel anstoßen ----
const KLOTZ = {
  level(L, n, H) {
    const pw = rnd(7, 11), x = rnd(30, 70), y = rnd(0.5, 0.62) * H, d = pick([-1, 1]), bx = x + rnd(-0.4, 0.4) * pw, lean = rnd(3, 9), top = y - rnd(18, 26), sol = [[[bx - d * rnd(2, 5), top + rnd(7, 12)], [bx - d * lean - d * rnd(1, 5), top]]];
    if (random() < 0.5) sol[0].push([bx - d * (lean + 6), top + rnd(6, 11)]);
    const lv = { x, y, pw, bx, sol, gx: -99, hw: [10, 9, 7.6, 6.6, 5.73][L], ink: [60, 52, 44, 36, 30][L], max: 3, blocks: [] }; if (L + n > 2) lv.blocks.push(block(x + d * rnd(20, 34), y + rnd(4, 14), rnd(3, 7), 0.8, d * rnd(0, 0.5)));
    const w = this.world(lv, H); w.ink(sol[0]); const t = paths(w, w.b, 6).find((q) => q[1] > H - 12); if (!t || t[0] < 12 || t[0] > 88 || abs(t[0] - x) < pw + 5) return null; lv.gx = t[0]; const w2 = this.world(lv, H); w2.ink(sol[0]); spice(lv, L, H, paths(w2, w2.b, 6).filter((q) => q[1] < H - 12), { stars: [0, 0, 0, 1, 1], spikes: [0, 0, 1, 2, 4] }); return lv;
  },
  where(lv, q) { return hypot(q[0] - lv.bx, q[1] - lv.y + 4) > 5.6 && !(abs(q[0] - lv.x) < lv.pw + 2 && q[1] > lv.y - 2.5 && q[1] < lv.y + 5); },
  world(lv, H = lv.H) {
    const w = world(), drawn = []; w.add({ ...block(lv.x, lv.y + 1, lv.pw, 0.9), mu: 0.4 }); for (const b of lv.blocks) w.add({ ...b, mu: 0.3 }); if (lv.gx > 0) bucket(w, lv.gx, H - 11, lv.hw, 9);
    const b = w.add({ x: lv.bx, y: lv.y - 3.9, r: 3.3, m: 1.4, mu: 0.4, e: 0.1, sleep: true });
    return extras({ w, b, drawn, ink: (s) => drawn.push(solid(w, s)), end: () => [b.x, b.y], step() { w.step(); if (b.y > H - 8.5 && abs(b.x - lv.gx) < lv.hw) return 'win'; if (!inside(b, H) || (drawn.length && slow(this, b))) return 'fail'; if (drawn.length < 3 && b.sleep) this.rest = min(this.rest || 0, 0.9); }, party() { w.step(); } }, lv, 3.2);
  },
  back(a) { sky(a, '#14323f', '#1d4d57'); const { c } = a; c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 0.3; c.beginPath(); for (let x = 0; x < a.w; x += 6) { c.moveTo(x, a.top); c.lineTo(x, a.h); } for (let y = a.top; y < a.h; y += 6) { c.moveTo(0, y); c.lineTo(a.w, y); } c.stroke(); },
  draw(c, lv, w, t, { strokes, cur, mode }) {
    const H = lv.H, { b } = w; bucketBack(c, lv.gx, H - 11, lv.hw, 9, '#ff9f43'); w.w.all.slice(0, 1 + lv.blocks.length).forEach((k) => { c.save(); c.translate(0, 1.2); shape(c, k, '#0c2028'); c.restore(); shape(c, k, '#e9e2d0'); });
    drawExtras(c, lv, w, t); const F = ['#ff5f8f', '#ffd23e', '#39d98a']; w.drawn.forEach((k, i) => { shape(c, k, k.closed ? shade(F[i % 3], 0.8) : F[i % 3], F[i % 3]); if (k.closed) face(c, k.x, k.y, 2.6, k.a); }); if (cur) pen(c, cur, 2.2, F[strokes.length % 3]); ball(c, b.x, b.y, 3.3, '#28c7fa'); face(c, b.x, b.y, 3, b.a, mode === 'won'); bucketFront(c, lv.gx, H - 11, lv.hw, 9, '#ff9f43', t);
  },
};

// ---- 4. Trampoline malen, damit der Ball in den Korb springt ----
const KORB = {
  tries: [0, 0, 0, 3, 2],
  level(L, n, H) {
    const x = rnd(14, 86), y = rnd(0.62, 0.86) * H, w2 = rnd(0.08, 0.5) * (x < 50 ? 1 : -1), l = 8, sol = [[[x - l * cos(w2), y - l * sin(w2)], [x + l * cos(w2), y + l * sin(w2)]]], lv = { x, y0: 9, sol, gx: 0, hw: [7.6, 6.8, 6, 5.4, 4.86][L], ink: 44, max: 3, blocks: [] }; let from = 0, w = this.world(lv, H); w.ink(sol[0]);
    if (L > 2 || (L > 1 && n % 2)) { // zweimal springen: Das zweite Trampolin steht dort, wo der Ball nach dem ersten wieder herunterkommt
      const mid = paths(w, w.b, 5).filter((q) => q[4] > 0.6 && q[3] > 12 && q[1] > 0.45 * H && q[1] < 0.84 * H && abs(q[0] - x) > 20 && q[0] > 12 && q[0] < 88); if (!mid.length) return null;
      const q = pick(mid), w3 = rnd(-0.45, 0.45), cx = q[0] - 4.2 * sin(w3), cy = q[1] + 4.2 * cos(w3), m = 7; sol.push([[cx - m * cos(w3), cy - m * sin(w3)], [cx + m * cos(w3), cy + m * sin(w3)]]); from = q[4] + 0.3; lv.need = 2; lv.ink = [0, 0, 42, 40, 36][L]; w = this.world(lv, H); sol.forEach(w.ink);
    }
    const l2 = paths(w, w.b, 6), ok = l2.filter((q) => q[4] > max(0.4, from) && q[3] > 6 && q[1] > 0.24 * H && q[1] < 0.72 * H && sol.every((s) => abs(q[0] - (s[0][0] + s[1][0]) / 2) > 15) && abs(q[0] - x) > (from ? 14 : 19) && q[0] > 13 && q[0] < 87); if (!ok.length) return null; const t = pick(ok); lv.gx = t[0]; lv.gy = t[1]; spice(lv, L, H, l2.slice(0, l2.indexOf(t) + 1), { stars: [0, 0, 1, 1, 2], spikes: [0, 0, 1, 3, 5] });
    if (L + n > 2) for (let i = 0; i < 40 && lv.blocks.length < min(2, L); i++) { const b = [rnd(10, 90), rnd(0.25, 0.8) * H]; if (l2.every((q) => hypot(q[0] - b[0], q[1] - b[1]) > 10) && hypot(b[0] - lv.gx, b[1] - lv.gy) > 14 && [...lv.stars, ...lv.spikes].every((s) => hypot(s.x - b[0], s.y - b[1]) > 10)) lv.blocks.push({ x: b[0], y: b[1], r: rnd(2.6, 4.4) }); } return lv;
  },
  world(lv, H = lv.H) {
    const w = world(), pads = []; for (const b of lv.blocks) w.add({ ...b, e: 0.6 }); if (lv.gx) { const o = lv.gx > lv.x ? 1 : -1; for (const k of [-1, 1]) w.add({ x: lv.gx + k * (lv.hw + 0.6), y: lv.gy, r: 0.7, e: 0.4 }); wall(w, [[lv.gx + o * (lv.hw + 3), lv.gy - 13], [lv.gx + o * (lv.hw + 3), lv.gy + 2]], { r: 0.8, e: 0.4 }); }
    const b = w.add({ x: lv.x, y: lv.y0, r: 3.1, m: 1, e: 0.3, mu: 0.3 }); let py = 0;
    return extras({ w, b, pads, ink: (s) => { const p = wall(w, slim(s, 0.8), { e: 0.93, jump: 66, r: 1.1 }); p.hot = 0; p.touch = () => { p.hot = 1; }; p.s = s; pads.push(p); }, end: () => [b.x, b.y], step() { py = b.y; w.step(); const v = hypot(b.vx, b.vy); if (v > 105) { b.vx *= 105 / v; b.vy *= 105 / v; } for (const p of pads) p.hot *= 0.97; if (lv.gx && py <= lv.gy && b.y > lv.gy && abs(b.x - lv.gx) < lv.hw) return 'win'; if (!inside(b, H) || slow(this, b)) return 'fail'; }, party() { b.vx *= 0.9; w.step(); } }, lv, 2.9);
  },
  back(a, lv, t) { sky(a, '#0d1b3e', '#27306f', '#7c3f8f'); const { c } = a; for (let i = 0; i < 14; i++) { const x = (i / 14) * a.w, h = 14 + ((i * 37) % 26); c.fillStyle = i % 2 ? '#121a3c' : '#0f1531'; c.fillRect(x, a.h - h, a.w / 14 + 0.5, h); c.fillStyle = 'rgba(255,214,110,.6)'; for (let k = 0; k < 4; k++) if ((i * 7 + k * 5) % 3) c.fillRect(x + 1.5, a.h - h + 3 + k * 5, 1.4, 1.8); } },
  draw(c, lv, w, t, { cur, mode }) {
    const { b } = w, o = lv.gx > lv.x ? 1 : -1, { gx, gy, hw } = lv; box(c, gx + o * (hw + 3) - 0.9, gy - 14, 1.8, 17, 0.9, '#f4f6ff'); line(c, gx + o * (hw + 2.4), gy, gx + o * hw, gy, 1, '#ff7a2f'); c.strokeStyle = '#ff7a2f'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(gx, gy, hw + 0.6, 1.8, 0, PI, TAU); c.stroke();
    for (const k of w.w.all) if (!k.m && lv.blocks.some((q) => q.x === k.x)) { glow(c, k.x, k.y, k.r, '#e05cff', 0.2); circle(c, k.x - 0.6, k.y - 0.8, k.r * 0.6, '#f1b0ff'); }
    drawExtras(c, lv, w, t); for (const p of w.pads) { const h = p.hot * 1.6 * sin(t * 60); c.save(); c.translate(0, h); pen(c, p.s, 3.4, 'rgba(45,226,197,.3)'); pen(c, p.s, 2.1, '#2de2c5'); pen(c, p.s, 0.6, '#eafffb'); c.restore(); } if (cur) { pen(c, cur, 3.4, 'rgba(45,226,197,.3)'); pen(c, cur, 2.1, '#2de2c5'); }
    ball(c, b.x, b.y, 3.1, '#ff8a3c'); c.save(); c.translate(b.x, b.y); c.rotate(b.a + b.x * 0.1); c.strokeStyle = 'rgba(60,20,10,.7)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.moveTo(0, -3); c.lineTo(0, 3); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.4; c.beginPath(); for (let i = 0; i <= 5; i++) { const q = -1 + (i * 2) / 5; c.moveTo(gx + q * hw, gy + 1); c.lineTo(gx + q * hw * 0.6 + 1.2, gy + 7); c.moveTo(gx + q * hw, gy + 1); c.lineTo(gx + q * hw * 0.6 - 1.2, gy + 7); } c.stroke(); c.strokeStyle = '#ff9a55'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(gx, gy, hw + 0.6, 1.8, 0, 0, PI); c.stroke();
  },
};

// ---- 5. Wind malen, der den Ballon durch die Dornen trägt ----
const WIND = {
  wob: [2.4, 1.9, 1.5, 1.2, 0.96],
  level(L, n, H) {
    const m = min(3, [1, 1, 2, 2, 3][L] + (n > 1)), stars = [], turns = [0, 0, 1, 2, 3][L], d = pick([-1, 1]), X = (x) => (d > 0 ? x : 100 - x), gap = [13, 11.5, 10, 9, 8.1][L], walls = [], pts = [[8, rnd(0.25, 0.75) * H]]; for (let i = 0; i < m; i++) { const x = 28 + ((i + 0.5) * 48) / m + rnd(-3, 3), y = rnd(0.24, 0.76) * H; if (stars.length < turns && x - 6 - pts.at(-1)[0] > 7) { const s = [(x - 6 + pts.at(-1)[0]) / 2, clamp(y + pick([-1, 1]) * rnd(12, 22), 9, H - 9)]; pts.push(s); stars.push({ x: X(s[0]), y: s[1] }); } walls.push({ x: X(x), y, g: gap }); pts.push([x - 6, y], [x + 6, y]); } if (stars.length < turns) { const l = pts.at(-1), s = [(l[0] + 91) / 2, clamp(l[1] + pick([-1, 1]) * rnd(12, 20), 9, H - 9)]; pts.push(s); stars.push({ x: X(s[0]), y: s[1] }); } pts.push([91, rnd(0.2, 0.8) * H]);
    const s = []; for (let i = 1; i < pts.length; i++) for (let q = i > 1 ? 0.25 : 0; q <= 1; q += 0.25) { const e = q * q * (3 - 2 * q); s.push([X(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q), pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * e]); }
    return { stars, spikes: [], sr: [7, 7, 6.8, 6.2, 5.6][L], sol: [s], walls, x: X(8), y: pts[0][1], gx: X(91), gy: pts.at(-1)[1], d, ink: length(s) * [1.6, 1.4, 1.25, 1.18, 1.12][L] + 8, max: 3, T: 14 };
  },
  world(lv, H = lv.H) {
    const b = { x: lv.x, y: lv.y, vx: 0, vy: 0, a: 0, w: 0 }, wind = []; let t = 0, clear = 0;
    return extras({ b, wind, ink: (s) => { const l = []; for (let i = 1; i < s.length; i++) { const dx = s[i][0] - s[i - 1][0], dy = s[i][1] - s[i - 1][1], d = hypot(dx, dy) || 1; for (let q = 0; q < d; q += 1.5) l.push([s[i - 1][0] + (dx * q) / d, s[i - 1][1] + (dy * q) / d, dx / d, dy / d]); } wind.push(l); }, end: () => [b.x, b.y],
      step() {
        t += STEP; let best = 13 * 13, f = null; for (const l of wind) for (const p of l) { const d = (p[0] - b.x) ** 2 + (p[1] - b.y) ** 2; if (d <= best) { best = d; f = p; } } let wx = 0, wy = 2.5; if (f) { const k = 1 - best / 260; wx = f[2] * 50 * k + (f[0] - b.x) * 3.2; wy = f[3] * 50 * k + (f[1] - b.y) * 3.2; }
        b.vx += (wx - b.vx) * 4 * STEP; b.vy += (wy - b.vy) * 4 * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.a = clamp(b.vx * 0.012, -0.4, 0.4);
        for (const k of lv.walls) if (abs(b.x - k.x) < 5.6 && abs(b.y - k.y) > k.g - (abs(b.x - k.x) < 3.4 ? 3.6 : 1.6)) { this.pop = true; return 'fail'; } if (hypot(b.x - lv.gx, b.y - lv.gy) < 6.5) return 'win'; if (b.y > H - 2 || b.y < 2 || b.x < 1 || b.x > 99) return 'fail'; clear = hypot(b.vx, b.vy) < 4 ? clear + STEP : 0; if (clear > 2) return 'fail';
      } }, lv);
  },
  back(a, lv, t) { sky(a, '#2f8cf0', '#7cc7ff', '#fff1d6'); clouds(a.c, a, t, 'rgba(255,255,255,.55)', 6); },
  draw(c, lv, w, t, { cur, mode }) {
    const H = lv.H, { b } = w; for (const k of lv.walls) for (const [y1, y2] of [[-70, k.y - k.g], [k.y + k.g, H + 70]]) { line(c, k.x, y1, k.x, y2, 3.6, '#1f6b3a'); line(c, k.x - 0.7, y1, k.x - 0.7, y2, 0.9, '#3fae62'); for (let y = y2 < H ? y2 : y1; y2 < H ? y > -4 : y < H + 4; y += y2 < H ? -5 : 5) for (const s of [-1, 1]) poly(c, [[k.x + s * 1.4, y - 1.2], [k.x + s * 1.4, y + 1.2], [k.x + s * 4.4, y]], '#e2473a'); const y = y2 < H ? y2 : y1; circle(c, k.x, y, 2.6, '#ff5f8f'); circle(c, k.x, y, 1, '#ffd23e'); }
    drawExtras(c, lv, w, t); const q = (t * 0.6) % 1; glow(c, lv.gx, lv.gy, 4.4, '#ffd23e', 0.3); c.strokeStyle = '#fff'; c.lineWidth = 0.7; c.globalAlpha = 1 - q; c.beginPath(); c.arc(lv.gx, lv.gy, 4 + q * 7, 0, TAU); c.stroke(); c.globalAlpha = 1; face(c, lv.gx, lv.gy, 3.6, 0, mode === 'won');
    for (const l of w.wind) for (let i = 0; i < l.length; i += 3) { const p = l[(i + floor(t * 26)) % l.length], o = 2.6 * sin(i * 2.1), x = p[0] - p[3] * o, y = p[1] + p[2] * o; line(c, x, y, x - p[2] * 4.4, y - p[3] * 4.4, 0.75, 'rgba(255,255,255,.85)'); } if (cur) { pen(c, cur, 6, 'rgba(255,255,255,.25)'); pen(c, cur, 1.2, '#fff'); }
    if (mode === 'lost' && w.pop) { for (let i = 0; i < 8; i++) line(c, b.x + 3 * cos(i * 0.8), b.y + 3 * sin(i * 0.8), b.x + 6 * cos(i * 0.8), b.y + 6 * sin(i * 0.8), 1, '#ff5f6d'); return; } c.save(); c.translate(b.x, b.y + (mode === 'plan' ? sin(t * 2) * 0.6 : 0)); c.rotate(b.a); line(c, 0, 4, 1.2 * sin(t * 4), 9, 0.4, '#5d5668'); poly(c, [[-1, 5], [1, 5], [0, 3.6]], '#c22f45'); oval(c, 0, 0, 3.7, 4.3, '#e2473a'); oval(c, -0.4, -0.5, 3, 3.5, '#ff6b6b'); oval(c, -1.4, -1.8, 0.9, 1.3, 'rgba(255,255,255,.8)', 0.4); face(c, 0, 0.4, 3); c.restore();
  },
};

// ---- 6. Planeten wachsen lassen, die den Kometen um die Kurve ziehen ----
const pull = (b, P, h) => { for (const p of P) { const dx = p.x - b.x, dy = p.y - b.y, d = max(p.r, hypot(dx, dy)), k = (p.r * p.r * 62) / (d * d); b.vx += (dx / d) * k * h; b.vy += (dy / d) * k * h; } };
const PLANETEN = {
  dot: 10, wob: [1.7, 1.4, 1.1, 0.9, 0.74], tries: [0, 0, 0, 3, 2],
  level(L, n, H) {
    const m = L > 2 || (L > 1 && n > 0) ? 2 : 1, y = rnd(0.2, 0.8) * H, w0 = rnd(-0.2, 0.2), v = 30, lv = { x: 5, y, vx: v * cos(w0), vy: v * sin(w0), sol: [], rocks: [], gx: -99, gy: 0, gr: [9.5, 8.4, 6.6, 5.2, 4.2][L], need: m, max: m, T: 9, holes: [] };
    for (let i = 0; i < m; i++) { const s = [[rnd(24 + i * 24, 56 + i * 22), clamp(y + pick([-1, 1]) * rnd(12, 26), 8, H - 8)]]; s.size = rnd(5, 9.4); lv.sol.push(s); } if (m > 1 && hypot(lv.sol[0][0][0] - lv.sol[1][0][0], lv.sol[0][0][1] - lv.sol[1][0][1]) < 24) return null;
    for (let i = 0; i < 30 && lv.holes.length < [0, 0, 1, 2, 3][L]; i++) { const h = { x: rnd(26, 88), y: rnd(8, H - 8), r: rnd(3.6, 5.4) }; if (lv.sol.every((s) => hypot(h.x - s[0][0], h.y - s[0][1]) > s.size + h.r + 6) && lv.holes.every((o) => hypot(h.x - o.x, h.y - o.y) > 22)) lv.holes.push(h); }
    const w = this.world(lv, H); lv.sol.forEach(w.ink); const l = []; for (let t = 0; t < 7; t += STEP) { if (w.step()) break; l.push([w.b.x, w.b.y, atan2(w.b.vy, w.b.vx) - w0]); } const ok = l.filter((q) => abs(sin(q[2] / 2)) > [0.24, 0.24, 0.3, 0.35, 0.38][L] && q[0] > 12 && q[0] < 91 && q[1] > 11 && q[1] < H - 11 && lv.sol.every((s) => hypot(q[0] - s[0][0], q[1] - s[0][1]) > s.size + lv.gr + 3) && lv.holes.every((h) => hypot(q[0] - h.x, q[1] - h.y) > h.r + lv.gr + 3) && hypot(q[0] - 5, q[1] - y) > 40); if (!ok.length) return null; const e = pick(ok.slice(-60)); lv.gx = e[0]; lv.gy = e[1]; const cut = l.indexOf(e); // Sterne nur dort, wo der Komet ohne eigene Planeten nie hinkäme
    const u = this.world(lv, H), l0 = []; for (let t = 0; t < 7 && !u.step(); t += STEP) l0.push([u.b.x, u.b.y]); spice(lv, L, H, L < 2 ? l.slice(0, cut + 1) : [l[0], ...l.slice(0, cut + 1).filter((q) => l0.every((o) => hypot(o[0] - q[0], o[1] - q[1]) > [0, 0, 7, 6.4, 5.8][L]))], { stars: [0, 0, 1, 2, 3], end: e }); lv.sr = [7, 7, 5, 4, 3.3][L]; if (lv.stars.length < [0, 0, 1, 2, 2][L] || lv.stars.some((s) => lv.sol.some((p) => hypot(s.x - p[0][0], s.y - p[0][1]) < p.size + 4) || lv.holes.some((h) => hypot(s.x - h.x, s.y - h.y) < h.r + 4))) return null;
    for (let i = 0; i < 60 && lv.rocks.length < [1, 3, 6, 9, 12][L] + min(2, n); i++) { const r = { x: rnd(20, 94), y: rnd(6, H - 6), r: rnd(2, 3.6), s: random() * 6 }; if (l.slice(0, cut + 1).every((q) => hypot(q[0] - r.x, q[1] - r.y) > r.r + [9, 8, 6.5, 5, 4][L]) && lv.sol.every((s) => hypot(r.x - s[0][0], r.y - s[0][1]) > s.size + r.r + 3) && hypot(r.x - lv.gx, r.y - lv.gy) > lv.gr + r.r + 2 && lv.holes.every((h) => hypot(r.x - h.x, r.y - h.y) > h.r + r.r + 2)) lv.rocks.push(r); } return lv;
  },
  where: (lv, q) => q[0] > 14 && hypot(q[0] - lv.gx, q[1] - lv.gy) > 8 && lv.holes.every((h) => hypot(q[0] - h.x, q[1] - h.y) > h.r + 5),
  world(lv, H = lv.H) {
    const b = { x: lv.x, y: lv.y, vx: lv.vx, vy: lv.vy }, P = [], tail = []; let n = 0;
    return extras({ b, P, tail, ink: (s) => P.push({ x: s[0][0], y: s[0][1], r: s.size, i: P.length }), end: () => [lv.gx, lv.gy], step() { pull(b, [...P, ...lv.holes], STEP); b.x += b.vx * STEP; b.y += b.vy * STEP; if (n++ % 4 === 0) { tail.push([b.x, b.y]); if (tail.length > 40) tail.shift(); } if (hypot(b.x - lv.gx, b.y - lv.gy) < lv.gr) return 'win'; for (const p of P) if (hypot(b.x - p.x, b.y - p.y) < p.r + 1.8) return 'fail'; for (const p of lv.holes) if (hypot(b.x - p.x, b.y - p.y) < p.r + 1) { this.why = 'Schwupps, verschluckt!'; return 'fail'; } for (const p of lv.rocks) if (hypot(b.x - p.x, b.y - p.y) < p.r + 1.8) return 'fail'; if (b.x < -12 || b.x > 112 || b.y < -14 || b.y > H + 14) return 'fail'; } }, lv);
  },
  back(a, lv, t) { sky(a, '#070a24', '#1a1146', '#3a1658'); const { c } = a; for (let i = 0; i < 60; i++) { c.globalAlpha = 0.35 + 0.35 * sin(t * 1.5 + i); c.fillStyle = '#fff'; c.fillRect(((i * 61.8) % 100) * a.w / 100, a.top + ((i * 38.2) % 100) * (a.h - a.top) / 100, 0.5, 0.5); } c.globalAlpha = 1; },
  draw(c, lv, w, t, { cur, mode, L }) {
    const F = ['#ff9f43', '#28c7fa', '#39d98a'], planet = (x, y, r, i) => { for (let k = 0; k < 3; k++) { const q = (1 - ((t * 0.5 + k / 3) % 1)); c.globalAlpha = 0.35 * (1 - q); c.strokeStyle = F[i % 3]; c.lineWidth = 0.6; c.beginPath(); c.arc(x, y, r + q * r * 1.6, 0, TAU); c.stroke(); } c.globalAlpha = 1; ball(c, x, y, r, F[i % 3]); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.globalAlpha = 0.25; for (let k = -1; k < 2; k++) oval(c, x, y + k * r * 0.6, r * 1.1, r * 0.13, '#1b1420', 0.2); c.globalAlpha = 1; c.restore(); face(c, x, y, r * 0.75); };
    for (const h of lv.holes) { for (let k = 4; k > 0; k--) { c.globalAlpha = 0.16; circle(c, h.x, h.y, h.r * (1 + k * 0.32), k % 2 ? '#b04dff' : '#ff5fa8'); } c.globalAlpha = 0.8; c.lineWidth = 0.6; for (let k = 0; k < 3; k++) { const q = t * 2.4 + (k * TAU) / 3; c.strokeStyle = '#ffb3ec'; c.beginPath(); c.arc(h.x, h.y, h.r * (1.25 + k * 0.28), q, q + 1.5); c.stroke(); } c.globalAlpha = 1; circle(c, h.x, h.y, h.r, '#05030f'); }
    drawExtras(c, lv, w, t); const q = 1 + 0.06 * sin(t * 4); c.save(); c.translate(lv.gx, lv.gy); c.rotate(t * 0.6); c.setLineDash([3, 2]); c.strokeStyle = '#ffd23e'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, lv.gr * q, 0, TAU); c.stroke(); c.setLineDash([]); box(c, -4, -0.7, 8, 1.4, 0.4, '#8fb8ff'); box(c, -1.8, -1.8, 3.6, 3.6, 1.2, '#fff'); c.restore();
    for (const r of lv.rocks) { c.save(); c.translate(r.x, r.y); c.rotate(r.s + t * 0.3); poly(c, [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = r.r * (0.85 + 0.25 * sin(i * 2.7 + r.s)); return [k * cos((i * TAU) / 7), k * sin((i * TAU) / 7)]; }), '#8c8794'); circle(c, r.r * 0.2, -r.r * 0.2, r.r * 0.3, '#5d5668'); c.restore(); } w.P.forEach((p, i) => planet(p.x, p.y, p.r, i)); if (cur) planet(cur[0][0], cur[0][1], cur.size, w.P.length);
    if (mode === 'plan') { const b = { x: lv.x, y: lv.y, vx: lv.vx, vy: lv.vy }, P = [...w.P, ...lv.holes, ...(cur ? [{ x: cur[0][0], y: cur[0][1], r: cur.size }] : [])], far = [2.6, 1.7, 1.1, 0.8, 0.58][L]; for (let i = 0; i < far * 60; i++) { pull(b, P, 1 / 60); b.x += b.vx / 60; b.y += b.vy / 60; if (i % 6 === 5) circle(c, b.x, b.y, 0.45, `rgba(255,255,255,${0.8 * (1 - i / (far * 60))})`); } }
    w.tail.forEach(([x, y], i) => { c.globalAlpha = (i / w.tail.length) * 0.5; circle(c, x, y, 0.4 + (i / w.tail.length) * 1.4, '#ffb347'); }); c.globalAlpha = 1; if (mode !== 'won') { glow(c, w.b.x, w.b.y, 2, '#fff2b0', 0.35); }
  },
};

// ---- 7. Zwei Portale malen: Was in das eine fällt, schießt aus dem anderen ----
const gate = (s, lv) => { const [a, b] = [s[0], s.at(-1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], h = clamp(l, 9, 16) / 2; let n = [u[1], -u[0]]; if (lv && n[0] * (lv.gx - m[0]) + n[1] * (lv.gy - m[1]) < 0) n = [-n[0], -n[1]]; return { m, u, n, h, a: [m[0] - u[0] * h, m[1] - u[1] * h], b: [m[0] + u[0] * h, m[1] + u[1] * h] }; };
// Bewegtes Ziel: pendelt um (gx, gy). Bei t = 0 losgelassen, trifft die Lösung genau die Mitte.
const aim = (lv, t = 0) => { const m = lv.move; if (!m) return [lv.gx, lv.gy]; const q = sin((t / m.per) * TAU + m.ph); return [lv.gx + m.dx * q, lv.gy + m.dy * q]; };
const PORTAL = {
  tries: [0, 0, 0, 3, 2],
  straight: 16, wob: [1.7, 1.4, 1.1, 0.9, 0.74],
  level(L, n, H) {
    const d = pick([-1, 1]), X = (x) => (d > 0 ? x : 100 - x), x = rnd(12, 34), wx = rnd(46, 54), y1 = rnd(0.5, 0.88) * H, w1 = rnd(-0.3, 0.3), m2 = [rnd(wx + 10, 90), rnd(0.2, 0.85) * H], w2 = rnd(0, PI), S = (p, w, h) => [[X(p[0] - h * cos(w)), p[1] - h * sin(w)], [X(p[0] + h * cos(w)), p[1] + h * sin(w)]], sol = [S([x + rnd(-2, 2), y1], w1, 7), S(m2, w2, 7)];
    const lv = { x: X(x), y: 8, wx: X(wx), sol, gr: [8, 7.2, 6.2, 5, 4.2][L], gx: 0, gy: 0, need: 2, max: 2, d, T: 8 }, g = gate(sol[1]), k = pick([-1, 1]), l = []; lv.gx = g.m[0] + g.n[0] * k * 30; lv.gy = g.m[1] + g.n[1] * k * 30; const w = this.world(lv, H, true); sol.forEach(w.ink); for (let t = 0; t < 4; t += STEP) { if (w.step()) break; l.push([w.b.x, w.b.y, w.count]); }
    const ok = l.filter((q) => q[2] === 1 && hypot(q[0] - g.m[0], q[1] - g.m[1]) > 24 && (q[0] - lv.wx) * d > 11 && q[0] > 9 && q[0] < 91 && q[1] > 9 && q[1] < H - 9); if (!ok.length) return null; const e = pick(ok); lv.gx = e[0]; lv.gy = e[1]; spice(lv, L, H, l.slice(0, l.indexOf(e) + 1), { stars: [0, 0, 1, 1, 2], spikes: [0, 0, 1, 3, 4] }); lv.sr = [7, 7, 5.6, 4.6, 3.8][L]; if (lv.stars.length < [0, 0, 1, 1, 2][L] || [...lv.stars, ...lv.spikes].some((s) => abs(s.x - lv.wx) < 6)) return null;
    if (L > 2 || (L > 1 && n % 2)) { const A = [0, 0, 8, 11, 14][L], up = random() < 0.6, per = [0, 0, 4.4, 3.6, 3][L], D = up ? [0, A] : [A, 0]; for (const k of [-1, 1]) { const px = lv.gx + D[0] * k, py = lv.gy + D[1] * k; if (px < 6 || px > 94 || py < 6 || py > H - 6 || abs(px - lv.wx) < 9) return null; } lv.move = { dx: D[0], dy: D[1], per, ph: -((l.indexOf(e) * STEP) / per) * TAU }; } return lv;
  },
  world(lv, H = lv.H, free) {
    const w = world(), G = []; w.add(block(lv.wx, H / 2, 1.6, H)); const b = w.add({ x: lv.x, y: lv.y, r: 2.8, m: 1, e: 0.5 }); let cool = 0; const o = { w, b, G, t: 0, idle(q) { o.t += q; }, count: 0, ink: (s) => G.push(gate(s, lv)), end: () => [b.x, b.y] };
    o.step = () => {
      const ox = b.x, oy = b.y; w.step(); o.t += STEP; cool -= STEP; if (G.length > 1 && cool <= 0) for (const i of [0, 1]) { const g = G[i], z = G[1 - i], s0 = (ox - g.m[0]) * g.n[0] + (oy - g.m[1]) * g.n[1], s1 = (b.x - g.m[0]) * g.n[0] + (b.y - g.m[1]) * g.n[1], q = (b.x - g.m[0]) * g.u[0] + (b.y - g.m[1]) * g.u[1]; if (s0 * s1 > 0 && abs(s1) > 1.2) continue; if (abs(q) > g.h + 1.2) continue;
        const v = max(38, hypot(b.vx, b.vy)); b.x = z.m[0] + z.n[0] * 2 + z.u[0] * q * 0.6; b.y = z.m[1] + z.n[1] * 2 + z.u[1] * q * 0.6; b.vx = z.n[0] * v; b.vy = z.n[1] * v; w.place(b); cool = 0.25; o.count++; o.flash = i; break; }
      if (!free) { const [gx, gy] = aim(lv, o.t); if (hypot(b.x - gx, b.y - gy) < lv.gr) return 'win'; } if (!inside(b, H) || b.y < -40 || slow(o, b)) return 'fail';
    }; return free ? o : extras(o, lv, 2.8);
  },
  back(a, lv, t) { sky(a, '#e9edf7', '#c5cde4'); const { c } = a; c.strokeStyle = 'rgba(60,70,110,.12)'; c.lineWidth = 0.4; c.beginPath(); for (let x = 0; x < a.w; x += 14) { c.moveTo(x, a.top); c.lineTo(x, a.h); } for (let y = a.top; y < a.h; y += 14) { c.moveTo(0, y); c.lineTo(a.w, y); } c.stroke(); },
  trace: (c, s, i) => pen(c, [s[0], s.at(-1)], 1.6, i ? '#ff8a3c' : '#2f7bff'),
  draw(c, lv, w, t, { cur, mode }) {
    const H = lv.H; box(c, lv.wx - 2.2, -70, 4.4, H + 140, 0.5, '#3b4468'); for (let y = -4; y < H; y += 8) poly(c, [[lv.wx - 2.2, y], [lv.wx + 2.2, y - 4], [lv.wx + 2.2, y], [lv.wx - 2.2, y + 4]], '#ffd23e');
    const [gx, gy] = aim(lv, w.t); if (lv.move) { const m = lv.move; line(c, lv.gx - m.dx, lv.gy - m.dy, lv.gx + m.dx, lv.gy + m.dy, 1.4, 'rgba(40,120,90,.35)'); for (const k of [-1, 1]) circle(c, lv.gx + k * m.dx, lv.gy + k * m.dy, 1.3, 'rgba(40,120,90,.6)'); } glow(c, gx, gy, lv.gr * (0.92 + 0.05 * sin(t * 4)), '#39d98a', 0.25); circle(c, gx, gy, lv.gr * 0.7, '#eafff3'); circle(c, gx, gy, lv.gr * 0.4, '#39d98a');
    drawExtras(c, lv, w, t); const door = (g, f, on) => { c.save(); c.translate(...g.m); c.rotate(atan2(g.u[1], g.u[0])); const o = g.n[0] * -g.u[1] + g.n[1] * g.u[0] > 0 ? 1 : -1; c.globalAlpha = 0.25; oval(c, 0, o * 1.4, g.h + 1, 3.4, f); c.globalAlpha = 1; oval(c, 0, 0, g.h, 1.7, f); oval(c, 0, 0, g.h * 0.82, 0.9, '#111733'); for (let i = 0; i < 4; i++) { const q = (t * 1.4 + i / 4) % 1; c.globalAlpha = 1 - q; circle(c, (i - 1.5) * g.h * 0.42, o * (1 + q * 8), 0.7, f); } c.globalAlpha = 1; poly(c, [[-1.8, o * 4], [1.8, o * 4], [0, o * 6.6]], f); c.restore(); };
    w.G.forEach((g, i) => door(g, i ? '#ff8a3c' : '#2f7bff')); if (cur && cur[1]) door(gate(cur, lv), w.G.length ? '#ff8a3c' : '#2f7bff'); const { b } = w; ball(c, b.x, b.y, 2.8, '#7a5cff'); face(c, b.x, b.y, 2.6, 0, mode === 'won');
  },
};

// ---- 8. Gewicht malen, das auf die Wippe kracht ----
const WIPPE = {
  strict: true,
  level(L, n, H) {
    const d = pick([-1, 1]), px = 50 + rnd(-18, 18), arm = 19, tilt = 0.33, bx = px + d * (arm - 1.5) * cos(tilt), wx = px - d * rnd(12, 17), s = rnd(3, 8), y = rnd(0.16, 0.5) * H, round = [0, 1, 2, 3, 4, 5, 6].map((i) => [wx + s * cos((i * TAU) / 6), y + s * sin((i * TAU) / 6)]), lv = { px, d, arm, tilt, bx, sol: [round], gx: 0, hw: [9, 8, 7, 6, 5][L], ink: [58, 54, 48, 42, 38][L], max: 2, T: 8 };
    const w = this.world(lv, H); w.ink(round); const run = paths(w, w.b, 5), ok = run.filter((q) => q[3] > 8 && q[1] > 0.2 * H && q[1] < H - 22 && q[0] > 11 && q[0] < 89 && abs(q[0] - bx) > 7); if (!ok.length) return null; const e = pick(ok); lv.gx = e[0]; lv.gy = e[1]; spice(lv, L, H, run.slice(0, run.indexOf(e) + 1), { stars: [0, 0, 0, 1, 2], spikes: [0, 0, 1, 2, 4] }); return lv;
  },
  where: (lv, q) => q[1] < lv.H - 24 && hypot(q[0] - lv.gx, q[1] - lv.gy) > lv.hw,
  world(lv, H = lv.H) {
    const w = world(), fl = H - 5, { px, arm, tilt, d } = lv, drawn = []; w.add({ ...block(50, fl + 20, 80, 20), r: 0, mu: 0.8 }); const pl = w.add({ x: px, y: fl - 7, a: d * tilt, p: [[-arm - 1, -2.4], [-arm, 0], [arm, 0], [arm + 1, -2.4]], r: 0.9, m: 0.9, pin: true, mu: 0.7, stop: [-tilt, tilt], sleep: true }), b = w.add({ x: px + d * (arm - 3.2) * cos(tilt), y: fl - 7 + (arm - 3.2) * sin(tilt) - 4.1, r: 3, m: 0.7, mu: 0.6, e: 0.2, sleep: true }); pl.mates = [b]; let py = b.y;
    if (lv.gx) for (const k of [-1, 1]) wall(w, [[lv.gx + k * (lv.hw + 0.6), lv.gy], [lv.gx + k * (lv.hw - 1), lv.gy + 7]], { r: 0.7 });
    return extras({ w, b, pl, drawn, fl, ink: (s) => drawn.push(solid(w, s, { dense: 0.16 })), end: () => [b.x, b.y], step() { py = b.y; w.step(); if (lv.gx && py <= lv.gy && b.y > lv.gy && abs(b.x - lv.gx) < lv.hw) return 'win'; if (b.x < -8 || b.x > 108 || slow(this, b)) return 'fail'; }, party() { b.vx *= 0.8; b.vy = min(b.vy, 20); } }, lv);
  },
  back(a, lv, t) { sky(a, '#ff9a3c', '#ffc46b', '#fff0c9'); const { c } = a; for (let i = 0; i < 12; i++) { const w1 = (i / 12) * TAU + t * 0.03; c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(a.w / 2, a.h * 0.55); c.lineTo(a.w / 2 + 200 * cos(w1), a.h * 0.55 + 200 * sin(w1)); c.lineTo(a.w / 2 + 200 * cos(w1 + 0.26), a.h * 0.55 + 200 * sin(w1 + 0.26)); c.fill(); } },
  draw(c, lv, w, t, { cur, strokes, mode }) {
    const { b, pl, fl } = w, { gx, gy, hw } = lv; c.fillStyle = '#7a3b2e'; c.fillRect(-90, fl, 280, 80); c.fillStyle = '#e2473a'; for (let i = -9; i < 20; i++) if (i % 2) c.fillRect(i * 10, fl, 10, 2);
    oval(c, gx, gy, hw + 1, 1.5, '#5a2d82'); poly(c, [[lv.px, fl - 7.4], [lv.px + 5, fl], [lv.px - 5, fl]], '#2f7bff'); circle(c, lv.px, fl - 7, 1.6, '#ffd23e'); shape(c, pl, '#1d5fbf'); if (mode === 'plan') { const x = lv.px - lv.d * 14, y = fl - 26 + 1.6 * sin(t * 5); poly(c, [[x - 2.4, y], [x + 2.4, y], [x, y + 3.4]], 'rgba(27,20,32,.55)'); }
    drawExtras(c, lv, w, t); w.drawn.forEach((k) => { shape(c, k, '#4a4458', '#2b2630'); if (k.closed) face(c, k.x, k.y, min(3, k.R * 0.6), k.a); }); if (cur) pen(c, cur, 2.2, '#2b2630'); ball(c, b.x, b.y, 3, '#ff5f8f'); face(c, b.x, b.y, 2.8, b.a, mode === 'won'); poly(c, [[gx - hw - 1, gy], [gx + hw + 1, gy], [gx + hw - 1, gy + 8], [gx - hw + 1, gy + 8]], '#8e4fd0'); box(c, gx - hw - 2, gy - 0.8, 2 * hw + 4, 2, 1, '#b983f0'); line(c, gx, gy + 8, gx, fl, 1, '#8e4fd0'); const s = gy - 6 - abs(sin(t * 3)); poly(c, [[gx - 2.6, s - 3], [gx + 2.6, s - 3], [gx, s]], '#e2473a');
  },
};

// ---- 9. Spiegel malen, die den Lichtstrahl zu den Kristallen lenken ----
const hitSeg = (x, y, dx, dy, [ax, ay], [bx, by]) => { const ex = bx - ax, ey = by - ay, k = dx * ey - dy * ex; if (abs(k) < 1e-9) return 1e9; const t = ((ax - x) * ey - (ay - y) * ex) / k, s = ((ax - x) * dy - (ay - y) * dx) / k; return t > 0.01 && s >= 0 && s <= 1 ? t : 1e9; };
const beam = (lv, mirrors, H) => { let [x, y, dx, dy] = [lv.x, lv.y, lv.dx, lv.dy]; const pts = [[x, y]]; for (let i = 0; i < 14; i++) { let t = min(dx > 0 ? (100 - x) / dx : dx < 0 ? -x / dx : 1e9, dy > 0 ? (H - y) / dy : dy < 0 ? -y / dy : 1e9), m = null, stop = true; for (const b of lv.rocks) { const p = (b.x - x) * dx + (b.y - y) * dy, q = b.r * b.r - ((b.x - x) ** 2 + (b.y - y) ** 2 - p * p); if (q > 0 && p > 0) { const u = p - Math.sqrt(q); if (u < t && u > 0.01) { t = u; m = null; } } } for (const s of mirrors) { const u = hitSeg(x, y, dx, dy, s[0], s.at(-1)); if (u < t) { t = u; m = s; stop = false; } } x += dx * t; y += dy * t; pts.push([x, y]); if (!m) break; const e = m.at(-1), l = hypot(e[0] - m[0][0], e[1] - m[0][1]) || 1, ux = (e[0] - m[0][0]) / l, uy = (e[1] - m[0][1]) / l, k = 2 * (dx * ux + dy * uy); dx = k * ux - dx; dy = k * uy - dy; } return pts; };
const toSeg = (x, y, [a, b], [u, v]) => { const dx = u - a, dy = v - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hypot(x - a - dx * t, y - b - dy * t); };
const LICHT = {
  live: true, straight: 24, wob: [0.35, 0.3, 0.25, 0.2, 0.16],
  level(L, n, H) {
    const m = [1, 1, 2, 3, 3][L] + (n > 1 && L > 0 && L < 3 ? 1 : 0), x = rnd(0.15, 0.85), side = int(0, 2), w0 = [0, PI, PI / 2][side] + rnd(-0.25, 0.25), lv = { x: [0, 100, x * 100][side], y: side < 2 ? x * H : 0, dx: cos(w0), dy: sin(w0), rocks: [], sol: [], stars: [], need: m, max: m, T: 1.5, rad: [4.2, 3.8, 3.4, 3, 2.65][L] };
    let last = beam(lv, [], H); for (let i = 0; i < m; i++) { const [p, q] = last.slice(-2), l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 34) return null; const t = rnd(0.35, 0.75), x2 = p[0] + (q[0] - p[0]) * t, y2 = p[1] + (q[1] - p[1]) * t; if (x2 < 8 || x2 > 92 || y2 < 8 || y2 > H - 8) return null; const w1 = atan2(q[1] - p[1], q[0] - p[0]) + pick([-1, 1]) * rnd(0.5, 1.1); lv.sol.push([[x2 - 8 * cos(w1), y2 - 8 * sin(w1)], [x2 + 8 * cos(w1), y2 + 8 * sin(w1)]]); last = beam(lv, lv.sol, H); if (last.length !== i + 3) return null; }
    const k = m > 1 ? int(1, min(3, m)) : 1; for (let i = m + 1 - k; i <= m; i++) { const [p, q] = [last[i], last[i + 1]]; if (i < 1 || hypot(q[0] - p[0], q[1] - p[1]) < 24) return null; const t = rnd(0.45, 0.85), s = { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t }; if (s.x < 6 || s.x > 94 || s.y < 6 || s.y > H - 6) return null; lv.stars.push(s); }
    for (let i = 0; i < 80 && lv.rocks.length < 1 + L * 2; i++) { const r = { x: rnd(8, 92), y: rnd(8, H - 8), r: rnd(3, 6) }; if (last.every((p, j) => !j || toSeg(r.x, r.y, last[j - 1], p) > r.r + [6, 5, 4.4, 3.8, 3.2][L]) && lv.stars.every((s) => hypot(s.x - r.x, s.y - r.y) > r.r + 7)) lv.rocks.push(r); } return lv;
  },
  world(lv, H = lv.H) {
    let m = [], hold = 0; const o = { pts: [], lit: [], ink: (s) => { m = [...m, s]; o.look(); }, redo: (l) => { m = l.filter((s) => s.length > 1); o.look(); }, look() { o.pts = beam(lv, m, H); o.lit = lv.stars.map((s) => o.pts.some((p, i) => i && toSeg(s.x, s.y, o.pts[i - 1], p) < lv.rad)); }, end: () => [lv.stars.at(-1).x, lv.stars.at(-1).y], step() { hold = o.lit.every(Boolean) ? hold + STEP : 0; if (hold > 0.3) return 'win'; } }; o.look(); return o;
  },
  back(a) { sky(a, '#0c0a1f', '#17123a', '#0c0a1f'); const { c } = a; c.fillStyle = 'rgba(140,120,255,.07)'; for (let i = 0; i < 9; i++) poly(c, [[i * 17 - 5, a.h], [i * 17 + 4, a.h - 16 - ((i * 13) % 20)], [i * 17 + 13, a.h]], 'rgba(140,120,255,.09)'); },
  draw(c, lv, w, t, { strokes, cur, mode }) {
    for (const r of lv.rocks) { ball(c, r.x, r.y, r.r, '#4a3f7a'); circle(c, r.x + r.r * 0.3, r.y + r.r * 0.3, r.r * 0.25, '#372e5e'); } const f = mode === 'won' ? '#ffd23e' : '#ff3d7f'; for (const [k, al] of [[4.6, 0.12], [2.4, 0.3], [1, 1]]) { c.globalAlpha = al; pen(c, w.pts, k + 0.3 * sin(t * 20), k < 2 ? '#fff' : f); } c.globalAlpha = 1; w.pts.slice(1).forEach(([x, y]) => glow(c, x, y, 0.9, f, 0.35));
    lv.stars.forEach((s, i) => { const on = w.lit[i], r = lv.rad * (on ? 1.15 + 0.08 * sin(t * 12) : 0.95), g = on ? '#ffd23e' : '#5fd7ff'; c.globalAlpha = on ? 0.35 : 0.14; circle(c, s.x, s.y, r * 1.9, g); c.globalAlpha = 1; poly(c, [[s.x, s.y - r * 1.2], [s.x + r * 0.8, s.y], [s.x, s.y + r * 1.2], [s.x - r * 0.8, s.y]], g); poly(c, [[s.x, s.y - r * 1.2], [s.x + r * 0.25, s.y], [s.x, s.y + r * 1.2], [s.x - r * 0.8, s.y]], shade(g, 1.5)); });
    for (const s of [...strokes, cur?.[1] ? cur : null]) if (s) { pen(c, [s[0], s.at(-1)], 2.6, '#6f7fb8'); pen(c, [s[0], s.at(-1)], 1.5, '#e6f1ff'); } c.save(); c.translate(lv.x, lv.y); c.rotate(atan2(lv.dy, lv.dx)); box(c, -3, -3.4, 7, 6.8, 1.6, '#cfd3dc'); box(c, 2.4, -2, 3, 4, 0.8, '#ff3d7f'); c.restore();
  },
};

// ---- 10. Kanonenkugel selbst malen und alle Dosen vom Tisch räumen ----
const DOSEN = {
  strict: true,
  level(L, n, H) {
    const y = rnd(0.62, 0.78) * H, x = rnd(66, 74), rows = [2, 2, 3, 3, 3][L] + (n > 1 && L === 1 ? 1 : 0), fence = L > 1 ? y - [0, 0, 0, 2, 5][L] - rnd(0, 3) : 0, heavy = [0, 0, 0, 1, 1][L], cans = [], tall = random() < 0.35; if (tall) for (let i = 0; i < rows; i++) for (const k of [-1, 1]) cans.push([x + k * 3.4, y - 4.1 - i * 8.2]); else for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) cans.push([x + (i - (rows - r - 1) / 2) * 6.8, y - 4.1 - r * 8.2]);
    const h = y - rnd(3, 15), s = rnd(4, 9), sx = 20, sol = pick([0, 1]) ? [[[sx, h - s], [sx, h + s]], [[sx, y - 10], [sx, y - 2]], [[sx, y - 10], [sx, y - 2]]] : [[0, 1, 2, 3, 4, 5, 6].map((i) => [sx + s * 0.8 * cos((i * TAU) / 6), h + s * 0.8 * sin((i * TAU) / 6)]), [[sx, y - 10], [sx, y - 2]], [[sx, y - 10], [sx, y - 2]]];
    return { fence, iron: mix([...cans.keys()]).slice(0, heavy), x, y, tw: 5 + rows * 3.4, cans, sol, ink: 74, max: 3, need: 1, T: 11, f: mix(['#ff5f6d', '#28c7fa', '#ffd23e', '#39d98a']) };
  },
  wob: [1.4, 1.2, 1, 0.9, 0.81], calm: true, where: (lv, q) => q[0] < 38,
  world(lv, H = lv.H) {
    const w = world(), drawn = []; w.add({ ...block(lv.x, lv.y + 1.6, lv.tw, 1), mu: 0.6 }); if (lv.fence) w.add({ ...block(48, (lv.fence + H + 20) / 2, 1.6, (H + 20 - lv.fence) / 2), mu: 0.3 }); const cans = lv.cans.map(([x, y], i) => w.add({ x, y, p: [[-2.5, -3.4], [2.5, -3.4], [2.5, 3.4], [-2.5, 3.4]], closed: true, r: 0.65, m: lv.iron.includes(i) ? 0.8 : 0.45, mu: 0.45, e: 0.05, sleep: true, i })); for (const k of cans) k.mates = cans; let since = 0, gap = rnd(1.4, 2.8), queue = [];
    return { w, cans, drawn, get left() { return cans.filter((k) => k.y < lv.y + 3).length; }, end: () => [lv.x, lv.y - 6], ink: (s) => { queue.push(s); }, step() {
      since += STEP; if (queue.length && (!drawn.length || since > gap)) { const k = solid(w, queue.shift(), { dense: 0.09 }); k.vx = 92; k.vy = -17; drawn.push(k); since = 0; } for (const k of [...cans, ...drawn]) if (k.y > H + 20 && !k.gone) { k.gone = true; k.ghost = true; k.sleep = true; } w.step(); const n = this.left; if (!n) return 'win'; if (!queue.length && drawn.length >= lv.max && since > 3) return 'fail';
    }, party() { w.step(); w.step(); } };
  },
  back(a, lv, t) { sky(a, '#7b1fa2', '#d6336c', '#ff9f43'); const { c } = a; for (let i = 0; i <= 12; i++) { const x = (i / 12) * a.w; poly(c, [[x - 4, a.top], [x + 4, a.top], [x, a.top + 7]], ['#ffd23e', '#39d98a', '#28c7fa', '#fff'][i % 4]); } for (let i = 0; i < 10; i++) glow(c, (i / 9) * a.w, a.top + 11 + 2 * sin(i * 1.3), 0.8, '#fff2b0', 0.2 + 0.15 * sin(t * 4 + i)); },
  draw(c, lv, w, t, { cur, strokes, mode }) {
    const H = lv.H; if (mode === 'plan' || strokes.length < 3) { c.setLineDash([2, 2]); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.6; c.beginPath(); c.roundRect(2, 6, 36, H - 14, 4); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { const q = ((t + i * 0.33) % 1) * 9; poly(c, [[40 + q, H * 0.5 - 2], [43 + q, H * 0.5], [40 + q, H * 0.5 + 2]], '#fff'); } c.globalAlpha = 1; }
    if (lv.fence) { box(c, 45.8, lv.fence - 0.6, 4.4, H, 1, '#4a2346'); box(c, 46.4, lv.fence, 1.2, H, 0.6, '#7a4a78'); } box(c, lv.x - lv.tw - 1, lv.y + 0.2, lv.tw * 2 + 2, 3.2, 1.2, '#fff'); for (let i = 0; i < 7; i++) box(c, lv.x - lv.tw + (i * lv.tw * 2) / 7, lv.y + 3, (lv.tw * 2) / 7, 6, 1.4, i % 2 ? '#fff' : '#e2473a'); c.fillStyle = '#5a2346'; c.fillRect(lv.x - 1.6, lv.y + 9, 3.2, H);
    for (const k of w.cans) { if (k.gone) continue; c.save(); c.translate(k.x, k.y); c.rotate(k.a); const f = lv.iron.includes(k.i) ? '#6b7488' : lv.f[k.i % 4]; box(c, -3.1, -4, 6.2, 8, 1, f); c.fillStyle = shade(f, 1.4); c.fillRect(-2.3, -3.2, 1, 6.4); box(c, -3.1, -4, 6.2, 1, 0.5, '#e8ebf2'); box(c, -3.1, 3, 6.2, 1, 0.5, '#e8ebf2'); circle(c, 0.3, 0, 1.6, '#fff'); c.restore(); }
    w.drawn.forEach((k) => { if (k.gone) return; shape(c, k, '#4a4458', '#1b1420'); if (k.closed) face(c, k.x, k.y, min(3, k.R * 0.6), k.a); }); if (cur) pen(c, cur, 2.2, '#1b1420'); for (let i = 0; i < 3 - strokes.length; i++) circle(c, 5 + i * 4, H - 4, 1.4, '#1b1420');
  },
};

const mk = (id, name, G, goal, how, secs = [80, 80, 80, 80, 80]) => ({ id, name, unit: true, most: true, physik: true, secs, goal, how, G, make: (a) => sketch(a, G) });
export const PHYSIK = [
  mk('linien', 'Linienlenker', LINIEN, [4, 4, 5, 6, 7], 'Male eine Linie. Sobald du loslässt, fällt die Figur. Lenk sie in den Eimer! Sterne musst du unterwegs mitnehmen, Stacheln meiden.'),
  mk('bruecke', 'Straßenmaler', BRUECKE, [3, 4, 4, 3, 3], 'Male die Straße über die Lücke. Dann fährt das Auto los und will zur Fahne. Hügel und Senken bringen dich an die Sterne. Heb den Finger erst, wenn der Stampfer oben ist, und lass das Ei nicht vom Dach rollen.'),
  mk('klotz', 'Kritzelklotz', KLOTZ, [2, 3, 3, 3, 5], 'Was du malst, wird echt und fällt herunter. Stoß damit die Kugel in den Eimer! Nimm Sterne mit, meide Stacheln.'),
  mk('korb', 'Trampolinmaler', KORB, [3, 4, 4, 4, 4], 'Male ein Trampolin unter den Ball. Schräg gemalt springt er zur Seite, am besten in den Korb. Nimm Sterne mit, meide Stacheln.'),
  mk('wind', 'Windmaler', WIND, [4, 5, 3, 2, 3], 'Male den Wind! Der Ballon fliegt deinem Strich nach. Bring ihn durch die Dornen zur Sonne. Nimm unterwegs alle Sterne mit.'),
  mk('planeten', 'Planetenkritzler', PLANETEN, [4, 5, 5, 5, 5], 'Halte den Finger ins All, dann wächst ein Planet. Seine Anziehung lenkt den Kometen zur Raumstation. Schwarze Löcher ziehen auch und verschlucken ihn. Nimm unterwegs alle Sterne mit.'),
  mk('portal', 'Portalsprung', PORTAL, [4, 5, 6, 5, 6], 'Male zwei kurze Striche: zwei Portale. Was in das eine fällt, schießt aus dem anderen. Triff das grüne Ziel! Bewegt es sich, heb den Finger im richtigen Moment. Nimm Sterne mit, meide Stacheln.'),
  mk('wippe', 'Wippenwurf', WIPPE, [3, 3, 4, 4, 6], 'Male ein Gewicht über das freie Ende der Wippe. Je größer und höher, desto weiter fliegt der Ball. Er soll in den Korb. Nimm Sterne mit, meide Stacheln.'),
  mk('licht', 'Lichtmaler', LICHT, [6, 5, 4, 3, 4], 'Male Spiegel in den Lichtstrahl. Dreh sie beim Malen, bis alle Kristalle leuchten.'),
  mk('dosen', 'Dosenkanone', DOSEN, [4, 3, 3, 3, 4], 'Male links deine eigene Kanonenkugel. Beim Loslassen fliegt sie los. Räum alle Dosen vom Tisch, du hast drei Schuss. Graue Dosen sind aus Eisen.'),
];
