// Zwanzig Arcade-Spiele. Alle Maße in Hundertsteln der kurzen Seite, dt in Millisekunden.
// Vier Werte in einer Liste stehen für die Stufen sehr leicht, leicht, mittel, knifflig.
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, int, pick, mix } from './draw.js';

const { atan2, sign, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ring = (c, x, y, r, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.stroke(); };
// Leuchten ohne teuren Weichzeichner: erst breit und blass, dann schmal und hell
const glow = (c, x1, y1, x2, y2, w, f) => { c.globalAlpha = 0.28; line(c, x1, y1, x2, y2, w * 2.6, f); c.globalAlpha = 1; line(c, x1, y1, x2, y2, w, f); };
const orb = (c, x, y, r, f) => { c.globalAlpha = 0.25; circle(c, x, y, r * 1.9, f); c.globalAlpha = 1; circle(c, x, y, r, f); circle(c, x - r * 0.3, y - r * 0.3, r * 0.3, 'rgba(255,255,255,.75)'); };
const night = (a, top = '#0b0a24', low = '#2a1350') => { const { c } = a, w = a.w || a.L, h = a.h || a.B, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h); };
const stars = (a, v = 0) => { const w = a.w || a.L, h = a.h || a.B; for (let i = 0; i < 46; i++) circle(a.c, (i * 37.7) % w, (i * 23.9 + (a.t / 1000) * v * (1 + (i % 3))) % h, 0.25 + (i % 3) * 0.15, i % 5 ? 'rgba(255,255,255,.65)' : '#ffd98a'); };
function sparks(c) {
  const l = [];
  return {
    burst(x, y, f, n = 14, v = 45) { for (let i = 0; i < n; i++) { const g = rnd(0, TAU), s = rnd(0.2, 1) * v; l.push({ x, y, vx: cos(g) * s, vy: sin(g) * s, f, q: 1 }); } },
    step(dt) { const s = dt / 1000; for (let i = l.length; i--;) { const p = l[i]; p.x += p.vx * s; p.y += p.vy * s; p.q -= s * 1.7; if (p.q <= 0) l.splice(i, 1); } },
    draw() { for (const p of l) { c.globalAlpha = p.q; circle(c, p.x, p.y, 0.5 + p.q, p.f); } c.globalAlpha = 1; },
  };
}
// Wischrichtung: liefert [1,0], [-1,0], [0,1] oder [0,-1], sobald der Finger weit genug gewandert ist
// Pfeiltasten wie auf dem alten Handy. Jede Taste reicht bis zur Mitte des Felds, damit auch ein ungenauer Daumen trifft.
// Es zählt das Berühren, nicht das Loslassen. hit() liefert die Richtung oder null.
const PAD = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function keypad(c, x, y, r, f) {
  const lit = [-1e9, -1e9, -1e9, -1e9];
  return {
    hit(p, t) { const dx = p.x - x, dy = p.y - y; if (max(abs(dx), abs(dy)) > r * 1.25) return null; const d = abs(dx) > abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; lit[d] = t; return PAD[d]; },
    draw(t) {
      PAD.forEach(([u, v], d) => {
        const on = t - lit[d] < 140, q = r * 0.31, kx = x + u * r * 0.66, ky = y + v * r * 0.66; box(c, kx - q, ky - q + 0.8, q * 2, q * 2, q * 0.4, 'rgba(0,0,0,.45)'); box(c, kx - q, ky - q + (on ? 0.8 : 0), q * 2, q * 2, q * 0.4, on ? '#fff' : f);
        const h = q * 0.5, w = on ? 0.8 : 0; poly(c, [[kx + u * h, ky + v * h + w], [kx - u * h * 0.7 + v * h, ky - v * h * 0.7 + u * h + w], [kx - u * h * 0.7 - v * h, ky - v * h * 0.7 - u * h + w]], on ? '#1b1420' : '#fff');
      });
    },
  };
}

let rally = { at: -1e9 }; // gemeinsame Strecke der Flitzerbahn
export const ARCADE = [
  // ---------- Gemeinsames Feld ----------
  { id: 'pong', name: 'Neon-Pong', shared: true, secs: 90, balls: 3, how: 'Schieb deinen Balken mit dem Finger und lass den Ball nicht vorbei. Nach drei Bällen gewinnt, wer mehr Punkte hat.',
    make(s) {
      const { c } = s, half = s.lv.map((l) => [21, 15, 11, 9, 7][l]), y = [50, 50], goal = [50, 50], fx = sparks(c), slow = min(...s.lv); let b, wait = 700, trail = [], aim = 0;
      const X = (i) => (i ? s.L - 7 : 7), serve = (i) => { b = { x: s.L / 2, y: 50, vx: (i ? 1 : -1) * [42, 58, 74, 88][slow], vy: rnd(-26, 26) }; trail = []; wait = s.t + 800; };
      serve(random() < 0.5 ? 0 : 1);
      const hold = (p, i) => { goal[i] = p.y; };
      return {
        down: hold, move: hold,
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (s.ai) goal[0] = b.vx < 0 ? b.y + aim : 50;
          for (const i of [0, 1]) { const v = s.ai && !i ? [26, 40, 56, 76, 96][s.lv[0]] : 400; y[i] = clamp(y[i] + clamp(goal[i] - y[i], -v * q, v * q), half[i], 100 - half[i]); }
          if (s.t < wait) return; b.x += b.vx * q; b.y += b.vy * q; trail.push([b.x, b.y]); if (trail.length > 14) trail.shift();
          if (b.y < 3 || b.y > 97) { b.y = clamp(b.y, 3, 97); b.vy *= -1; s.tone(260); }
          for (const i of [0, 1]) if (sign(b.vx) === (i ? 1 : -1) && abs(b.x - X(i)) < 3.2 && abs(b.y - y[i]) < half[i] + 2.5) { const v = min(190, hypot(b.vx, b.vy) * [1.02, 1.04, 1.06, 1.08][slow]), g = ((b.y - y[i]) / half[i]) * 0.95; b.vx = (i ? -1 : 1) * v * cos(g); b.vy = v * sin(g); aim = rnd(-1, 1) * half[0] * 0.9; fx.burst(b.x, b.y, s.neon[i], 10); s.tone(i ? 520 : 440); }
          if (b.x < -4 || b.x > s.L + 4) { const i = b.x < 0 ? 1 : 0; fx.burst(clamp(b.x, 2, s.L - 2), b.y, s.neon[i], 30, 70); s.point(i); serve(1 - i); }
        },
        draw() {
          night(s); for (let k = 3; k < 100; k += 8) box(c, s.L / 2 - 0.6, k, 1.2, 4, 0.6, 'rgba(255,255,255,.3)'); ring(c, s.L / 2, 50, 16, 0.5, 'rgba(255,255,255,.18)');
          trail.forEach(([x, k], i) => { c.globalAlpha = i / 40; circle(c, x, k, 2.4 * (i / 14), '#fff'); }); c.globalAlpha = 1; fx.draw();
          for (const i of [0, 1]) glow(c, X(i), y[i] - half[i] + 1.5, X(i), y[i] + half[i] - 1.5, 3, s.neon[i]); orb(c, b.x, b.y, 2.5, '#ffffff');
        },
      };
    } },

  { id: 'puck', name: 'Puckduell', shared: true, secs: 90, to: 5, how: 'Zieh deinen Schläger mit dem Finger und schieß den Puck ins andere Tor. Fünf Tore gewinnen.',
    make(s) {
      const { c } = s, R = s.lv.map((l) => [12, 10, 8.5, 7.5, 6.62][l]), m = [0, 1].map((i) => ({ x: s.L * (i ? 0.85 : 0.15), y: 50, vx: 0, vy: 0, tx: s.L * (i ? 0.85 : 0.15), ty: 50 })), fx = sparks(c), gate = 21, r = 4.6; let p, wait = 0, stuck = 0;
      const drop = (i) => { p = { x: s.L / 2 + (i ? 14 : -14), y: 50, vx: 0, vy: 0 }; wait = s.t + 500; stuck = s.t; }; drop(1);
      const hold = (q, i) => { m[i].tx = q.x; m[i].ty = q.y; };
      return {
        down: hold, move: hold,
        step(dt) {
          const q = dt / 1000; fx.step(dt);
          if (s.ai) { const l = s.lv[0]; if (p.x < s.L / 2) { const behind = p.x > m[0].x + 2; m[0].tx = behind ? p.x : p.x - 16; m[0].ty = behind ? p.y : p.y + (p.y > 50 ? -14 : 14); } else { m[0].tx = s.L * 0.13; m[0].ty = 50 + (p.y - 50) * [0.2, 0.4, 0.55, 0.7, 0.85][l]; } }
          m.forEach((k, i) => { const v = s.ai && !i ? [38, 58, 82, 112, 142][s.lv[0]] : 320, lo = i ? s.L / 2 + R[i] : R[i], hi = i ? s.L - R[i] : s.L / 2 - R[i], dx = clamp(k.tx, lo, hi) - k.x, dy = clamp(k.ty, R[i], 100 - R[i]) - k.y, d = hypot(dx, dy), go = min(d, v * q), ox = k.x, oy = k.y; if (d > 0.01) { k.x += (dx / d) * go; k.y += (dy / d) * go; } k.vx = (k.x - ox) / q; k.vy = (k.y - oy) / q; });
          if (s.t < wait) return; const f = 0.996 ** (dt / 8); p.vx *= f; p.vy *= f; p.x += p.vx * q; p.y += p.vy * q;
          m.forEach((k, i) => { const dx = p.x - k.x, dy = p.y - k.y, d = hypot(dx, dy) || 1, o = R[i] + r - d; if (o <= 0) return; const nx = dx / d, ny = dy / d; p.x += nx * o; p.y += ny * o; const rel = (p.vx - k.vx) * nx + (p.vy - k.vy) * ny; if (rel < 0) { p.vx -= 1.75 * rel * nx; p.vy -= 1.75 * rel * ny; const v = hypot(p.vx, p.vy), top = [90, 120, 155, 185, 215][min(...s.lv)]; if (v > top) { p.vx *= top / v; p.vy *= top / v; } fx.burst(p.x, p.y, s.neon[i], 5, 25); s.tone(330); } });
          if (p.y < r || p.y > 100 - r) { p.y = clamp(p.y, r, 100 - r); p.vy *= -0.92; } const inGate = abs(p.y - 50) < gate - 2;
          if (!inGate && (p.x < r || p.x > s.L - r)) { p.x = clamp(p.x, r, s.L - r); p.vx *= -0.92; }
          if (p.x < -r || p.x > s.L + r) { const i = p.x < 0 ? 1 : 0; fx.burst(clamp(p.x, 3, s.L - 3), p.y, s.neon[i], 34, 80); s.point(i); drop(1 - i); }
          if (hypot(p.vx, p.vy) > 6) stuck = s.t; else if (s.t - stuck > 5000) drop(p.x < s.L / 2 ? 1 : 0);
        },
        draw() {
          c.fillStyle = '#e8f4fb'; c.fillRect(0, 0, s.L, 100); for (const i of [0, 1]) { const x = i ? s.L : 0; c.globalAlpha = 0.25; circle(c, x, 50, gate + 6, s.neon[i]); c.globalAlpha = 1; box(c, i ? s.L - 2 : 0, 50 - gate, 2, gate * 2, 0, s.neon[i]); } c.fillStyle = '#d8322f'; c.fillRect(s.L / 2 - 0.5, 0, 1, 100); ring(c, s.L / 2, 50, 17, 0.9, '#2f7be0');
          fx.draw(); oval(c, p.x + 0.7, p.y + 0.9, r, r, 'rgba(0,0,0,.2)'); circle(c, p.x, p.y, r, '#1b1420'); ring(c, p.x, p.y, r * 0.65, 0.6, '#6b5f73');
          m.forEach((k, i) => { oval(c, k.x + 1, k.y + 1.3, R[i], R[i], 'rgba(0,0,0,.2)'); circle(c, k.x, k.y, R[i], s.neon[i]); circle(c, k.x, k.y, R[i] * 0.72, 'rgba(255,255,255,.35)'); circle(c, k.x, k.y, R[i] * 0.42, s.neon[i]); });
        },
      };
    } },

  { id: 'lichtspur', name: 'Lichtspur', shared: true, secs: 120, to: 3, how: 'Dein Flitzer zieht eine leuchtende Mauer hinter sich her. Bieg mit den Pfeiltasten ab und fahr in keine Mauer! Drei Runden gewinnen.',
    make(s) {
      const { c } = s, Z = 2.5, NY = 40, KEYS = 36, X0 = s.ai ? 0 : KEYS, NX = floor((s.L - KEYS - X0) / Z), l = min(...s.lv), pace = [170, 120, 88, 68, 53][l], fx = sparks(c), D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let grid, h, next, pause = 0; const pads = [s.ai ? null : keypad(c, KEYS / 2, 50, 16, s.neon[0]), keypad(c, s.L - KEYS / 2, 50, 16, s.neon[1])], turns = [[], []];
      const reset = () => { grid = new Int8Array(NX * NY).fill(-1); h = [0, 1].map((i) => ({ x: i ? NX - 6 : 5, y: 20, d: i ? 2 : 0, path: [] })); turns[0].length = turns[1].length = 0; next = s.t + 900; }; reset();
      const free = (x, y) => x >= 0 && y >= 0 && x < NX && y < NY && grid[y * NX + x] < 0;
      const room = (x, y, d, n) => { let k = 0; while (k < n && free(x + D[d][0] * (k + 1), y + D[d][1] * (k + 1))) k++; return k; };
      const think = () => { const k = h[0], see = [4, 8, 14, 24, 34][s.lv[0]], ahead = room(k.x, k.y, k.d, see); if (ahead > (random() < [0.12, 0.05, 0.02, 0, 0][s.lv[0]] ? 0 : 2) && random() > 0.03) return; const o = [(k.d + 1) % 4, (k.d + 3) % 4].map((d) => [d, room(k.x, k.y, d, see * 2)]).sort((a, b) => b[1] - a[1])[0]; if (o[1] > ahead) k.d = o[0]; };
      return {
        down(p, i) { const d = pads[i]?.hit(p, s.t); if (!d) return; const n = D.findIndex((q) => q[0] === d[0] && q[1] === d[1]), l = turns[i].at(-1) ?? h[i].d; if (n !== l && (n + 2) % 4 !== l && turns[i].length < 3) turns[i].push(n); },
        step(dt) {
          fx.step(dt); if (pause) { if (s.t > pause) { pause = 0; reset(); } return; } if (s.t < next) return; next = s.t + pace; if (s.ai) think();
          for (const k of h) { k.d = turns[h.indexOf(k)].shift() ?? k.d; grid[k.y * NX + k.x] = h.indexOf(k); k.path.push([k.x, k.y]); }
          for (const k of h) { k.x += D[k.d][0]; k.y += D[k.d][1]; } const head = h[0].x === h[1].x && h[0].y === h[1].y, dead = h.map((k) => head || !free(k.x, k.y));
          if (dead[0] || dead[1]) { h.forEach((k, i) => dead[i] && fx.burst(X0 + k.x * Z, k.y * Z, s.neon[i], 36, 60)); if (dead[0] !== dead[1]) s.point(dead[0] ? 1 : 0); else s.tone(180); pause = s.t + 1200; }
        },
        draw() {
          night(s, '#070b1c', '#0d1a3a'); c.strokeStyle = 'rgba(90,140,255,.14)'; c.lineWidth = 0.25; c.beginPath(); for (let x = 0; x <= s.L; x += 10) { c.moveTo(x, 0); c.lineTo(x, 100); } for (let y = 0; y <= 100; y += 10) { c.moveTo(0, y); c.lineTo(s.L, y); } c.stroke(); c.strokeStyle = '#7fa8ff'; c.lineWidth = 1; c.strokeRect(X0 + 0.5, 1.5, NX * Z - 1, 97); for (const k of pads) k?.draw(s.t);
          h.forEach((k, i) => { const pts = [...k.path, [k.x, k.y]].map(([x, y]) => [X0 + (x + 0.5) * Z, (y + 0.5) * Z]); for (const [w, al] of [[4.4, 0.25], [1.7, 1]]) { c.globalAlpha = al; c.strokeStyle = s.neon[i]; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.globalAlpha = 1; const e = pts[pts.length - 1]; orb(c, e[0], e[1], 1.9, '#fff'); }); fx.draw();
        },
      };
    } },

  { id: 'komet', name: 'Kometenschleuder', shared: true, secs: 90, to: 4, how: 'Zieh auf deiner Seite den Finger zurück wie bei einer Schleuder und lass los. Planeten krümmen die Bahn. Triff viermal die andere Station!',
    make(s) {
      const { c } = s, fx = sparks(c), base = [{ x: 9, y: 50 }, { x: s.L - 9, y: 50 }], aim = [null, null], ready = [0, 0], shots = [], n = max(...s.lv) > 1 ? 3 : 2; let hold = 1200;
      const world = [...Array(n)].map((_, i) => ({ x: s.L * (0.36 + (0.28 * i) / (n - 1)), y: rnd(24, 76), r: rnd(5, 8), f: ['#e0824f', '#7fb0e8', '#b98be0'][i], v: rnd(5, 9) * (i % 2 ? 1 : -1) })), size = s.lv.map((l) => [9, 7, 5.5, 5, 4.55][l]);
      const pull = (p, q) => { for (const w of world) { const dx = w.x - p.x, dy = w.y - p.y, d = max(4, hypot(dx, dy)), g = (w.r * w.r * 34) / (d * d); p.vx += (dx / d) * g * q; p.vy += (dy / d) * g * q; } p.x += p.vx * q; p.y += p.vy * q; };
      const fly = (i, v) => ({ i, x: base[i].x + sign(s.L / 2 - base[i].x) * 7, y: base[i].y, vx: v.x, vy: v.y, age: 0 });
      const power = (a) => { const dx = a.o.x - a.p.x, dy = a.o.y - a.p.y, d = hypot(dx, dy); if (d < 3) return null; const v = clamp(d * 3.4, 30, 105); return { x: (dx / d) * v, y: (dy / d) * v }; };
      const hits = (p) => { const o = base[1 - p.i]; return hypot(p.x - o.x, p.y - o.y) < size[p.i] + 3; };
      const plan = () => { let best = null; for (let k = 0; k < [3, 7, 14, 26, 38][s.lv[0]]; k++) { const g = rnd(-0.9, 0.9), v = rnd(55, 105), sh = fly(0, { x: cos(g) * v, y: sin(g) * v }), at = { x: sh.vx, y: sh.vy }; let d0 = 99; for (let q = 0; q < 130; q++) { pull(sh, 0.025); d0 = min(d0, hypot(sh.x - base[1].x, sh.y - base[1].y)); if (world.some((w) => hypot(w.x - sh.x, w.y - sh.y) < w.r)) break; } if (!best || d0 < best.d0) best = { d0, at }; } return best.at; };
      return {
        down(p, i) { aim[i] = { o: p, p }; }, move(p, i) { if (aim[i]) aim[i].p = p; }, up(p, i) { const a = aim[i]; aim[i] = null; if (!a || s.t < ready[i]) return; const v = power(a); if (v) { shots.push(fly(i, v)); ready[i] = s.t + 700; s.tone(300); } },
        step(dt) {
          const q = dt / 1000; fx.step(dt); base.forEach((b, i) => { b.y = 50 + sin(s.t / 2600 + i * 2) * [6, 12, 20, 26, 32][s.lv[1 - i]]; }); for (const w of world) { w.y += w.v * q; if (w.y < 16 || w.y > 84) w.v *= -1; w.y = clamp(w.y, 16, 84); }
          if (s.ai && s.t > hold) { hold = s.t + [3600, 2600, 1900, 1400, 1032][s.lv[0]]; shots.push(fly(0, plan())); }
          for (let k = shots.length; k--;) { const p = shots[k]; pull(p, q); p.age += dt; if (hits(p)) { fx.burst(p.x, p.y, s.neon[p.i], 40, 80); shots.splice(k, 1); s.point(p.i); } else if (world.some((w) => hypot(w.x - p.x, w.y - p.y) < w.r + 1)) { fx.burst(p.x, p.y, '#ffd98a', 14); shots.splice(k, 1); s.tone(200); } else if (p.age > 6000 || p.x < -30 || p.x > s.L + 30 || p.y < -40 || p.y > 140) shots.splice(k, 1); }
        },
        draw() {
          night(s, '#0a0a26', '#1f1145'); stars(s); for (const w of world) { c.globalAlpha = 0.13; circle(c, w.x, w.y, w.r * 2.3, w.f); c.globalAlpha = 1; circle(c, w.x, w.y, w.r, w.f); oval(c, w.x, w.y, w.r * 1.7, w.r * 0.35, 'rgba(255,255,255,.35)', 0.4); circle(c, w.x - w.r * 0.3, w.y - w.r * 0.3, w.r * 0.35, 'rgba(255,255,255,.25)'); }
          base.forEach((b, i) => { ring(c, b.x, b.y, size[1 - i], 1.2, s.neon[i]); circle(c, b.x, b.y, size[1 - i] * 0.55, s.neon[i]); for (let k = 0; k < 3; k++) { const g = s.t / 500 + (k * TAU) / 3; circle(c, b.x + cos(g) * size[1 - i], b.y + sin(g) * size[1 - i], 1, '#fff'); } });
          aim.forEach((a, i) => { const v = a && power(a); if (!v) return; const p = fly(i, v); for (let k = 0; k < [60, 42, 26, 16, 10][s.lv[i]]; k++) { pull(p, 0.03); if (k % 2) circle(c, p.x, p.y, 0.7, 'rgba(255,255,255,.75)'); } glow(c, a.o.x, a.o.y, a.p.x, a.p.y, 0.8, s.neon[i]); });
          for (const p of shots) { const v = hypot(p.vx, p.vy); poly(c, [[p.x - (p.vy / v) * 1.6, p.y + (p.vx / v) * 1.6], [p.x + (p.vy / v) * 1.6, p.y - (p.vx / v) * 1.6], [p.x - (p.vx / v) * 11, p.y - (p.vy / v) * 11]], s.neon[p.i]); orb(c, p.x, p.y, 1.9, '#fff'); } fx.draw();
        },
      };
    } },

  { id: 'kreisel', name: 'Kreiselkampf', shared: true, secs: 90, to: 3, how: 'Leg den Finger auf deine Seite und zieh: Dahin rollt dein Kreisel. Stoß den anderen von der Scheibe! Drei Siege gewinnen.',
    make(s) {
      const { c } = s, fx = sparks(c), O = s.L / 2, r = 7, mass = s.lv.map((l) => [2.4, 1.6, 1.15, 1, 0.87][l]), pull = [null, null]; let k, R, pause = 0, from = 0;
      const reset = () => { k = [0, 1].map((i) => ({ x: O + (i ? 24 : -24), y: 50, vx: 0, vy: 0, spin: 0 })); R = 46; from = s.t; }; reset();
      return {
        down(p, i) { pull[i] = { o: p, p }; }, move(p, i) { if (pull[i]) pull[i].p = p; }, up(p, i) { pull[i] = null; },
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (pause) { k.forEach((o) => { o.x += o.vx * q; o.y += o.vy * q; }); if (s.t > pause) { pause = 0; reset(); } return; } R = max(24, 46 - max(0, s.t - from - 8000) / 700);
          k.forEach((o, i) => {
            let ax = 0, ay = 0; const F = 105;
            if (s.ai && !i) { const e = k[1], out = hypot(o.x - O, o.y - 50), g = out > R * 0.62 ? atan2(50 - o.y, O - o.x) : atan2(e.y - o.y, e.x - o.x), f = [0.35, 0.55, 0.78, 1, 1.22][s.lv[0]] * F; ax = cos(g) * f; ay = sin(g) * f; } else if (pull[i]) { const dx = pull[i].p.x - pull[i].o.x, dy = pull[i].p.y - pull[i].o.y, d = hypot(dx, dy); if (d > 1) { const f = (min(d, 10) / 10) * F; ax = (dx / d) * f; ay = (dy / d) * f; } }
            const drag = 0.35 ** q; o.vx = (o.vx + ax * q) * drag; o.vy = (o.vy + ay * q) * drag; o.x += o.vx * q; o.y += o.vy * q; o.spin += dt / 90;
          });
          const [a, b] = k, dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 1; if (d < r * 2) { const nx = dx / d, ny = dy / d, o = r * 2 - d, rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= (nx * o) / 2; a.y -= (ny * o) / 2; b.x += (nx * o) / 2; b.y += (ny * o) / 2; if (rel < 0) { const j = (-(1.9) * rel + 12) / (1 / mass[0] + 1 / mass[1]); a.vx -= (j * nx) / mass[0]; a.vy -= (j * ny) / mass[0]; b.vx += (j * nx) / mass[1]; b.vy += (j * ny) / mass[1]; fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffe38a', 14); s.tone(380); } }
          const out = k.map((o) => hypot(o.x - O, o.y - 50) > R + 2); if (out[0] || out[1]) { if (out[0] !== out[1]) s.point(out[0] ? 1 : 0); pause = s.t + 1300; }
        },
        draw() {
          night(s, '#3a1230', '#5a1f3a'); circle(c, O, 52, R + 1, 'rgba(0,0,0,.35)'); circle(c, O, 50, R, '#f0cf8e'); for (const f of [0.75, 0.5, 0.25]) ring(c, O, 50, R * f, 0.6, 'rgba(120,70,30,.35)'); ring(c, O, 50, R, 1.6, '#c8452f');
          k.forEach((o, i) => { const out = pause && hypot(o.x - O, o.y - 50) > R + 2, z = out ? max(0.1, (pause - s.t) / 1300) : 1; c.save(); c.translate(o.x, o.y); c.scale(z, z); circle(c, 0.8, 1.2, r, 'rgba(0,0,0,.25)'); circle(c, 0, 0, r, s.neon[i]); c.rotate(o.spin); for (let n = 0; n < 4; n++) { c.rotate(TAU / 4); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.85, 0, TAU / 9); c.fill(); } circle(c, 0, 0, r * 0.3, '#1b1420'); c.restore(); }); fx.draw();
          pull.forEach((p, i) => { if (p) { ring(c, p.o.x, p.o.y, 6, 0.6, 'rgba(255,255,255,.6)'); circle(c, p.o.x + clamp(p.p.x - p.o.x, -7, 7), p.o.y + clamp(p.p.y - p.o.y, -7, 7), 3, s.neon[i]); } });
        },
      };
    } },

  // ---------- Jeder auf seiner Hälfte ----------
  { id: 'flitzer', name: 'Flitzerbahn', unit: true, secs: [36, 36, 48, 52, 52], goal: [8, 11, 14, 15, 17], how: 'Dein Auto fährt von selbst geradeaus. Linker Finger lenkt nach links, rechter Finger nach rechts. Bleib auf der Straße, weich den anderen aus und fahr durch alle Tore!',
    make(a) {
      // Im Duell fahren beide dieselbe Strecke und sehen den anderen als blasses Auto
      const now = performance.now(); if (now - rally.at > 80) rally = { at: now, seed: rnd(0, 1000), cars: [] };
      const { c } = a, L = a.lv, race = rally, V = [30, 38, 46, 54, 62][L], HALF = [25, 20, 17, 15, 13][L], AMP = [11, 21, 23, 22, 21][L], GATE = [80, 90, 100, 105, 110][L], fx = sparks(c), held = new Map(), Y = () => a.h - 27;
      const me = { d: 0, x: 0, v: V * 0.5, tilt: 0, color: a.neon }, bend = (d) => (d < 40 ? d / 40 : 1) * AMP * (0.75 * sin(d / 37 + race.seed) + 0.25 * sin(d / 16 + race.seed * 2)), dice = (n) => { const v = sin(n * 127.1 + race.seed * 311.7) * 43758.5; return v - floor(v); };
      me.x = bend(0); race.cars.push(me); const things = []; let next = 0, spin = 0, turbo = 0, gate = 1;
      const add = () => { // zwischen zwei Toren: Autos, Turbo-Pfeile und auf den oberen Stufen Ölflecken
        const d = 95 + next * [62, 50, 42, 36, 31][L], k = dice(next), lane = (dice(next + 0.5) * 2 - 1) * (HALF - 6), kind = k < [0.45, 0.55, 0.55, 0.55, 0.55][L] ? 'car' : k < 0.78 || L < 2 ? 'turbo' : 'oil';
        things.push({ d, lane, kind, v: kind === 'car' ? V * 0.35 : 0, col: ['#e2473a', '#f5d327', '#8fd0ee', '#c98aff'][floor(dice(next + 0.7) * 4)] }); next++;
      };
      const side = (p) => (p.x < a.w / 2 ? -1 : 1), car = (x, y, col, tilt, ghost) => {
        c.save(); c.globalAlpha = ghost ? 0.4 : 1; c.translate(x, y); c.rotate(tilt); oval(c, 0.7, 1.2, 4.6, 7.4, 'rgba(0,0,0,.3)'); for (const [u, v] of [[-4, -4.2], [4, -4.2], [-4, 4], [4, 4]]) box(c, u - 1.1, v - 1.8, 2.2, 3.6, 0.7, '#15101f');
        box(c, -3.8, -7, 7.6, 14, 2.6, col); box(c, -2.8, -2.8, 5.6, 3, 1, '#1b2440'); box(c, -2.6, 3, 5.2, 1.9, 0.8, '#1b2440'); box(c, -0.7, -7, 1.4, 4, 0.4, 'rgba(255,255,255,.75)'); box(c, -4, 5.8, 8, 1.5, 0.5, '#15101f'); circle(c, -2.4, -6.2, 0.8, '#fff6c8'); circle(c, 2.4, -6.2, 0.8, '#fff6c8'); c.restore();
      };
      return {
        down(p) { held.set(p.id, side(p)); }, move(p) { if (held.has(p.id)) held.set(p.id, side(p)); }, up(p) { held.delete(p.id); }, state: () => ({ me, bend, things, HALF, steer: (v) => { held.clear(); if (v) held.set(1, v); } }),
        step(dt) {
          const q = dt / 1000, h = [...held.values()], want = sign(h.reduce((s, v) => s + v, 0)) * 0.78; fx.step(dt); while (things.length < 8 || things.at(-1).d < me.d + a.h * 1.5) add();
          me.tilt += clamp(want - me.tilt, -3.6 * q, 3.6 * q); const off = me.x - bend(me.d), grass = abs(off) > HALF - 2, top = a.t < spin ? V * 0.25 : grass ? V * [0.5, 0.25, 0.28, 0.25, 0.223][L] : a.t < turbo ? V * 1.55 : V;
          me.v += clamp(top - me.v, -V * 3 * q, V * 0.9 * q); me.d += me.v * q; me.x += Math.tan(me.tilt) * me.v * q; if (L < 2) me.x += (bend(me.d + 4) - me.x) * [0.6, 0.08][L] * q; // für Kleine zieht das Auto sanft zur Mitte
          me.x = clamp(me.x, bend(me.d) - HALF - 9, bend(me.d) + HALF + 9); if (grass && random() < 0.25) fx.burst(a.w / 2 + me.x, Y() + 6, '#8a5a30', 2, 18);
          for (const o of things) { o.d += o.v * q; if (o.hit || abs(o.d - me.d) > (o.kind === 'car' ? 12 : 8) || abs(bend(o.d) + o.lane - me.x) > (o.kind === 'car' ? 7 : 6.5)) continue; o.hit = true; if (o.kind === 'turbo') { turbo = a.t + 1300; a.tone(990); } else { spin = a.t + (o.kind === 'oil' ? 700 : 900); turbo = 0; me.v *= 0.4; fx.burst(a.w / 2 + me.x, Y() - 6, '#ffb03c', 16, 40); a.tone(140); if (o.kind === 'car') { o.v = V * 1.3; } } }
          while (things.length && things[0].d < me.d - 60) things.shift();
          if (me.d >= gate * GATE) { gate++; a.ok(a.w / 2 + me.x, Y() - 14); }
        },
        draw() {
          const w = a.w, y0 = Y(), at = (d) => y0 - (d - me.d), mid = w / 2; box(c, 0, 0, w, a.h, 0, '#3c8f4a'); const first = floor((me.d - (a.h - y0) - 12) / 12) * 12, last = me.d + y0 + 12;
          for (let d = first; d < last; d += 12) { if ((d / 12) % 2) box(c, 0, at(d + 12), w, 12.1, 0, '#378544'); for (const s of [-1, 1]) { const k = dice(d + s), tx = mid + bend(d) + s * (HALF + 13 + k * 26); if (k > 0.45) { oval(c, tx + 1, at(d) + 1.5, 5, 4.5, 'rgba(0,0,0,.2)'); circle(c, tx, at(d), 4.6, '#1f6b35'); circle(c, tx - 1, at(d) - 1.3, 3, '#2f8a49'); } } }
          const edge = (o, wd, f) => { c.strokeStyle = f; c.lineWidth = wd; c.lineCap = 'butt'; c.beginPath(); for (let d = first; d <= last + 6; d += 4) c.lineTo(mid + bend(d) + o, at(d)); c.stroke(); };
          edge(0, HALF * 2 + 3, '#fff'); for (const s of [-1, 1]) { c.setLineDash([6, 6]); c.lineDashOffset = -(at(first) % 12) ; edge(s * (HALF + 0.75), 1.6, '#d8322f'); } c.setLineDash([]); edge(0, HALF * 2, '#4a4656');
          for (let d = first; d < last; d += 12) line(c, mid + bend(d), at(d), mid + bend(d + 5), at(d + 5), 0.8, 'rgba(255,255,255,.55)');
          for (let g = max(1, gate - 1); g * GATE < last; g++) { const d = g * GATE, x = mid + bend(d), y = at(d), done = g < gate; for (let i = 0; i < 12; i++) for (const r of [0, 1]) box(c, x - HALF + (i * HALF) / 6, y - 2 + r * 2, HALF / 6, 2, 0, (i + r) % 2 ? '#fff' : '#1b1420'); for (const s of [-1, 1]) { box(c, x + s * HALF - 1.2, y - 7, 2.4, 9, 1, done ? '#4be07a' : '#ffd23e'); circle(c, x + s * HALF, y - 7, 2, done ? '#4be07a' : '#ffd23e'); } }
          for (const o of things) { const x = mid + bend(o.d) + o.lane, y = at(o.d); if (y < -12 || y > a.h + 12) continue; if (o.kind === 'car') car(x, y, o.col, o.hit ? sin(a.t / 60) * 0.3 : -Math.atan((bend(o.d + 2) - bend(o.d - 2)) / -4)); else if (o.kind === 'oil') { oval(c, x, y, 6, 4, '#17131f'); oval(c, x - 1.5, y - 1, 2, 1, '#5b4f86'); } else for (let i = 0; i < 3; i++) { const g = y + 5 - i * 4 - ((a.t / 90) % 4) * 0.4; poly(c, [[x - 5, g], [x, g - 4], [x + 5, g], [x + 5, g + 2], [x, g - 2], [x - 5, g + 2]], i === floor(a.t / 130) % 3 ? '#fff' : '#4be0ff'); } }
          for (const r of race.cars) if (r !== me && abs(r.d - me.d) < a.h) car(mid + r.x, at(r.d), r.color, r.tilt, true);
          const px = mid + me.x; if (a.t < turbo) for (const s of [-2, 2]) poly(c, [[px + s - 1.4, y0 + 7], [px + s + 1.4, y0 + 7], [px + s, y0 + 13 + sin(a.t / 30) * 2]], '#ffb03c'); fx.draw(); car(px, y0, me.color, a.t < spin ? (a.t - spin) / 110 : me.tilt);
          for (const s of [-1, 1]) { const on = [...held.values()].includes(s), x = s < 0 ? 11 : w - 11, y = a.h - 11; c.globalAlpha = on ? 0.95 : 0.45; circle(c, x, y, 8, on ? '#ffd23e' : '#1b1420'); poly(c, [[x + s * 4.5, y], [x - s * 2.5, y - 4.5], [x - s * 2.5, y + 4.5]], on ? '#1b1420' : '#fff'); c.globalAlpha = 1; }
        },
      };
    } },

  { id: 'asteroiden', name: 'Asteroidensturm', unit: true, most: true, secs: 45, goal: [14, 24, 40, 58, 75], how: 'Steuere dein Raumschiff mit dem Finger, es schießt von selbst. Große Brocken zerfallen in kleine. Grüne Kapseln geben Dreifachfeuer. Vorsicht, das Ufo wirft Bomben! Und lass nichts auf die Erde fallen.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), rocks = [], shots = [], CITY = [0, 0, 0, 1, 1][L]; let quake = 0; let ufo = null, ufoAt = L > 1 ? rnd(4000, 7000) : 1e9; const bombs = []; let x = a.w / 2, tx = x, next = 300, fire = 0, triple = 0, hurt = 0, gift = null, giftAt = rnd(7000, 11000); const Y = () => a.h - 12, R = [0, 3.6, 6, 9];
      const rock = (px, py, z, vx = rnd(-6, 6)) => rocks.push({ x: px, y: py, z, vx, vy: rnd(0.75, 1.25) * [15, 21, 26, 31, 36][L], g: rnd(0, 6), s: rnd(-2, 2), hp: z > 1 && random() < [0, 0, 0, 0.14, 0.22][L] ? 2 : 1, shape: [...Array(9)].map(() => rnd(0.78, 1.12)) });
      const steer = (p) => { tx = p.x; };
      return {
        state: () => ({ rocks, bombs, shots, ufo, gift, x, y: Y(), R, go: (v) => { tx = v; } }), down: steer, move: steer,
        step(dt) {
          const q = dt / 1000, y = Y(); fx.step(dt); x = clamp(x + clamp(tx - x, -170 * q, 170 * q), 5, a.w - 5);
          if (a.t > next) { rock(rnd(8, a.w - 8), a.top - 8, L ? int(1, 3) : int(2, 3)); next = a.t + ([1100, 850, 620, 560, 480][L] * 100) / max(100, a.w); }
          if (a.t > fire) { for (const vx of a.t < triple ? [-26, 0, 26] : [0]) shots.push({ x, y: y - 5, vx }); fire = a.t + [210, 230, 240, 240, 240][L]; }
          if (a.t > giftAt) { gift = { x: rnd(10, a.w - 10), y: a.top }; giftAt = a.t + rnd(12000, 17000); }
          if (gift) { gift.y += 22 * q; if (hypot(gift.x - x, gift.y - y) < 8) { triple = a.t + 6000; gift = null; a.tone(980); } else if (gift.y > a.h + 5) gift = null; }
          if (a.t > ufoAt) { const s = pick([-1, 1]); ufo = { x: s > 0 ? -8 : a.w + 8, y: a.top + rnd(8, 18), s, hp: [0, 0, 2, 3, 4][L], drop: a.t + 700 }; ufoAt = 1e9; a.tone(360); }
          if (ufo) { ufo.x += ufo.s * [0, 0, 20, 24, 28][L] * q; if (a.t > ufo.drop) { bombs.push({ x: ufo.x, y: ufo.y + 3, vx: clamp((x - ufo.x) * 0.5, -22, 22) }); ufo.drop = a.t + [0, 0, 1100, 850, 650][L]; } if (ufo.x < -12 || ufo.x > a.w + 12) { ufo = null; ufoAt = a.t + rnd(...[[0, 0], [0, 0], [6000, 9000], [4000, 6500], [2500, 4500]][L]); } }
          for (let i = bombs.length; i--;) { const b = bombs[i]; if (L > 3) b.vx += clamp((x - b.x) * 1.4, -24, 24) * q; b.x += b.vx * q; b.y += 40 * q; if (b.y > a.h + 4) bombs.splice(i, 1); else if (a.t > hurt && hypot(b.x - x, b.y - y) < 5.5) { bombs.splice(i, 1); hurt = a.t + 1600; fx.burst(x, y, '#ff5a3c', 26, 60); a.add(-2, x, y - 8); } }
          for (let i = shots.length; i--;) { const b = shots[i]; b.y -= 130 * q; b.x += b.vx * q; if (b.y < a.top) { shots.splice(i, 1); continue; } if (ufo && hypot(ufo.x - b.x, (ufo.y - b.y) * 1.6) < 8) { shots.splice(i, 1); fx.burst(b.x, b.y, '#5ee08a', 6); if (--ufo.hp <= 0) { a.add(3, clamp(ufo.x, 10, a.w - 10), ufo.y + 6); fx.burst(ufo.x, ufo.y, '#5ee08a', 30, 60); ufo = null; ufoAt = a.t + rnd(5000, 8000); } continue; } const k = rocks.findIndex((o) => hypot(o.x - b.x, o.y - b.y) < R[o.z] + (L ? 1 : 2.5)); if (k < 0) continue; const o = rocks[k]; shots.splice(i, 1); if (--o.hp > 0) { fx.burst(b.x, b.y, '#dfe6f2', 4); a.tone(880); continue; } rocks.splice(k, 1); fx.burst(o.x, o.y, '#ffb36b', 6 + o.z * 4); a.ok(o.x, o.y, true); a.tone(200 + o.z * 40); if (o.z > 1 && L) for (const d of [-1, 1]) rock(o.x + d * 3, o.y, o.z - 1, d * rnd(8, 18)); }
          for (let i = rocks.length; i--;) { const o = rocks[i]; o.x += o.vx * q; o.y += o.vy * q; o.g += o.s * q; if (o.x < 2 || o.x > a.w - 2) { o.vx *= -1; o.x = clamp(o.x, 2, a.w - 2); } if (o.y > a.h + (CITY ? 1 : 10)) { rocks.splice(i, 1); if (CITY && o.z >= 2) { a.add(-CITY, clamp(o.x, 10, a.w - 10), a.h - 16); quake = a.t + 300; fx.burst(o.x, a.h - 3, '#ff8a3c', 22, 55); } } else if (a.t > hurt && hypot(o.x - x, o.y - y) < R[o.z] + 3) { rocks.splice(i, 1); hurt = a.t + 1600; fx.burst(x, y, '#ff5a3c', 26, 60); a.add(-2, x, y - 8); } }
        },
        draw() {
          night(a, '#070718', '#1c1240'); stars(a, 6); if (CITY) { const sh = a.t < quake ? sin(a.t / 14) * 0.8 : 0; oval(c, a.w / 2, a.h + 13 + sh, a.w * 0.66, 18, a.t < quake ? '#a8485a' : '#2f7be0'); for (let i = 0; i < 6; i++) oval(c, a.w * (0.1 + i * 0.165), a.h + 1.5 + abs(i - 2.5) * 1.1 + sh, 7, 1.8, '#4fbf6a'); } for (const b of shots) glow(c, b.x, b.y, b.x - b.vx * 0.02, b.y + 3, 0.9, a.neon);
          for (const o of rocks) { c.save(); c.translate(o.x, o.y); c.rotate(o.g); poly(c, o.shape.map((k, i) => [cos((i * TAU) / 9) * R[o.z] * k, sin((i * TAU) / 9) * R[o.z] * k]), o.hp > 1 ? '#7f97ad' : '#8b7f96'); circle(c, -R[o.z] * 0.3, -R[o.z] * 0.2, R[o.z] * 0.25, '#6c6178'); circle(c, R[o.z] * 0.35, R[o.z] * 0.3, R[o.z] * 0.18, '#6c6178'); c.restore(); }
          if (ufo) { oval(c, ufo.x, ufo.y - 1.6, 4, 3.4, '#bfeaff'); oval(c, ufo.x, ufo.y, 8.5, 2.7, '#5ee08a'); for (const d of [-5, 0, 5]) circle(c, ufo.x + d, ufo.y + 0.4, 0.8, floor(a.t / 150 + d) % 2 ? '#fff' : '#ff5a6e'); } for (const b of bombs) orb(c, b.x, b.y, 1.7, '#ff5a6e'); if (gift) { orb(c, gift.x, gift.y, 3, '#4be07a'); } fx.draw(); if (a.t < hurt && floor(a.t / 90) % 2) return; const y = Y(); c.globalAlpha = 0.8; poly(c, [[x - 1.8, y + 4], [x + 1.8, y + 4], [x, y + 8 + sin(a.t / 40) * 2]], '#ffb03c'); c.globalAlpha = 1; poly(c, [[x, y - 6], [x + 5.5, y + 5], [x, y + 2.5], [x - 5.5, y + 5]], '#fff'); poly(c, [[x, y - 4], [x + 3, y + 3], [x, y + 1.6], [x - 3, y + 3]], a.neon);
        },
      };
    } },

  { id: 'mauer', name: 'Mauerbrecher', unit: true, most: true, secs: 50, goal: [14, 22, 26, 30, 38], how: 'Halte den Ball mit deinem Brett im Spiel und brich die Mauer. Graue Steine brauchen zwei Treffer, Stahl hält ewig. Sterne bringen einen zweiten Ball, Bomben sprengen die Nachbarn.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), half = [17, 13, 10, 8, 6][L], N = max(6, Math.round(a.w / 13)), ROWS = 5, K = ['#ff6b6b', '#ffb03c', '#ffe14a', '#5ee08a', '#5ab4ff']; let x = a.w / 2, tx = x, wall, balls, again = 0;
      const build = () => { wall = [...Array(N * ROWS)].map((_, i) => ({ on: true, f: K[floor(i / N)], kind: random() < 0.07 ? 'star' : random() < 0.09 ? 'bomb' : random() < [0, 0.12, 0.25, 0.34, 0.42][L] ? 'stein' : random() < [0, 0, 0.05, 0.09, 0.13][L] ? 'stahl' : '' })); down = 0; }; let down = 0; build();
      const speed = [48, 62, 72, 80, 88][L], ball = () => ({ x: a.w / 2, y: a.h * 0.72, vx: rnd(-0.5, 0.5) * speed, vy: -speed, w: a.t + 500 }); balls = [ball()];
      const cell = () => ({ w: a.w / N, h: min(5.5, (a.h * 0.32) / ROWS), y: a.top + 5 + down }), steer = (p) => { tx = p.x; };
      const crack = (i) => { const o = wall[i]; if (!o?.on) return; if (o.kind === 'stahl') { a.tone(900); return; } if (o.kind === 'stein') { o.kind = 'riss'; a.tone(200); return; } o.on = false; const q = cell(), bx = (i % N + 0.5) * q.w, by = q.y + (floor(i / N) + 0.5) * q.h; fx.burst(bx, by, o.f, 10); a.ok(bx, by, true); if (o.kind === 'star' && balls.length < 4) balls.push({ ...ball(), x: bx, y: by + 6, vy: speed * 0.8, w: 0 }); if (o.kind === 'bomb') { a.tone(120); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const nx = (i % N) + dx, ny = floor(i / N) + dy; if (nx >= 0 && nx < N && ny >= 0 && ny < ROWS) crack(ny * N + nx); } } };
      return {
        state: () => ({ balls, half, py: a.h - 8, go: (v) => { tx = v; } }), down: steer, move: steer,
        step(dt) {
          const q = dt / 1000, g = cell(), py = a.h - 8; fx.step(dt); down = min(a.h * 0.28, down + [0, 0, 0.5, 0.8, 1.1][L] * q); x = clamp(x + clamp(tx - x, -260 * q, 260 * q), half, a.w - half);
          for (let i = balls.length; i--;) { const b = balls[i]; if (a.t < b.w) continue; b.x += b.vx * q; b.y += b.vy * q; if (b.x < 2 || b.x > a.w - 2) { b.x = clamp(b.x, 2, a.w - 2); b.vx *= -1; } if (b.y < a.top + 2) { b.y = a.top + 2; b.vy = abs(b.vy); }
            if (b.vy > 0 && abs(b.y - py) < 2.6 && abs(b.x - x) < half + 2) { const v = min(speed * 1.6, hypot(b.vx, b.vy) * 1.02), e = clamp((b.x - x) / half, -1, 1) * 1.05; b.vx = sin(e) * v; b.vy = -cos(e) * v; a.tone(320); }
            const cx = floor(b.x / g.w), cy = floor((b.y - g.y) / g.h); if (cy >= 0 && cy < ROWS && wall[cy * N + cx]?.on) { crack(cy * N + cx); const over = (b.y - g.y) / g.h - cy, side = b.x / g.w - cx; if (min(over, 1 - over) * g.h < min(side, 1 - side) * g.w) b.vy = over < 0.5 ? -abs(b.vy) : abs(b.vy); else b.vx = side < 0.5 ? -abs(b.vx) : abs(b.vx); a.tone(440 + (ROWS - cy) * 60); }
            if (b.y > a.h + 4) { balls.splice(i, 1); if (!balls.length) { a.say('Neuer Ball'); balls.push(ball()); balls[0].w = a.t + 1000; } } }
          if (!again && wall.every((o) => !o.on || o.kind === 'stahl')) again = a.t + 700; if (again && a.t > again) { again = 0; build(); }
        },
        draw() {
          night(a, '#141033', '#3a1a55'); const g = cell(); wall.forEach((o, i) => { if (!o.on) return; const X = (i % N) * g.w, Y = g.y + floor(i / N) * g.h; box(c, X + 0.4, Y + 0.4, g.w - 0.8, g.h - 0.8, 1, o.kind === 'stahl' ? '#5d6b86' : ['stein', 'riss'].includes(o.kind) ? '#a9a4b8' : o.f); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X + 1.2, Y + 0.9, g.w - 2.4, 0.7); if (o.kind === 'stahl') for (const d of [0.2, 0.8]) circle(c, X + g.w * d, Y + g.h / 2, 0.6, '#dfe6f2'); if (o.kind === 'riss') { line(c, X + g.w * 0.3, Y + 0.8, X + g.w * 0.5, Y + g.h * 0.5, 0.5, '#3a3448'); line(c, X + g.w * 0.5, Y + g.h * 0.5, X + g.w * 0.42, Y + g.h - 0.8, 0.5, '#3a3448'); } if (o.kind === 'star' || o.kind === 'bomb') { circle(c, X + g.w / 2, Y + g.h / 2, g.h * 0.34, o.kind === 'bomb' ? '#1b1420' : '#fff'); if (o.kind === 'star') circle(c, X + g.w / 2, Y + g.h / 2, g.h * 0.18, '#ffb03c'); } });
          fx.draw(); glow(c, x - half + 1.5, a.h - 6, x + half - 1.5, a.h - 6, 3, a.neon); for (const b of balls) orb(c, b.x, b.y, 2, '#fff');
        },
      };
    } },

  { id: 'mond', name: 'Mondlandung', unit: true, most: true, secs: 60, goal: [3, 4, 5, 4, 3], how: 'Halte gedrückt, dann zündet das Triebwerk und zieht zum Finger hin. Setz sanft auf der gelben Plattform auf! Oben fährt sie davon, und der Wind schiebt.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), G = [11, 15, 19, 21, 23][L], lim = [30, 22, 17, 13, 10][L], pw = [15, 12, 9.5, 8.5, 7.5][L]; let s, pad, touch = null, wait = 0; const ground = () => a.h - 9;
      let wind = 0, gust = 0; const hills = [...Array(14)].map(() => rnd(1, 9)), start = () => { s = { x: rnd(15, a.w - 15), y: a.top + 8, vx: 0, vy: 0 }; }, move = () => { const o = pad?.x; do pad = { x: rnd(pw + 3, a.w - pw - 3) }; while (o && abs(pad.x - o) < 15); }; move(); start();
      const hold = (p) => { touch = p; };
      return {
        state: () => ({ s, pad, G, lim, pw, wind, g: ground(), wait }), down: hold, move(p) { if (touch) touch = p; }, up() { touch = null; },
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (wait) { if (a.t > wait) { wait = 0; start(); } return; } s.vy += G * q; if (L > 2) { if (a.t > gust) { gust = a.t + rnd(2500, 4500); wind = rnd(-1, 1) * [0, 0, 0, 6, 9][L]; } s.vx += wind * q; pad.v ??= pick([-1, 1]) * [0, 0, 0, 4, 7][L]; pad.x += pad.v * q; if (pad.x < pw + 3 || pad.x > a.w - pw - 3) { pad.x = clamp(pad.x, pw + 3, a.w - pw - 3); pad.v *= -1; } }
          if (touch) { s.vy -= G * 2.3 * q; s.vx += clamp((touch.x - s.x) / 18, -1, 1) * 34 * q; if (random() < 0.5) fx.burst(s.x, s.y + 6, '#ffb03c', 1, 18); } s.vx *= 0.75 ** q; s.x += s.vx * q; s.y += s.vy * q; s.x = clamp(s.x, 4, a.w - 4); if (s.y < a.top + 4) { s.y = a.top + 4; s.vy = max(0, s.vy); }
          if (s.y > ground() - 5) { s.y = ground() - 5; const soft = s.vy < lim && abs(s.vx) < lim, on = abs(s.x - pad.x) < pw; if (soft && on) { a.ok(s.x, s.y - 8); fx.burst(s.x, s.y, '#4be07a', 24); move(); wait = a.t + 700; } else { fx.burst(s.x, s.y, '#ff5a3c', 34, 60); a.say(on ? 'Zu schnell!' : 'Daneben!'); a.tone(150); wait = a.t + 900; s.y = -99; } }
        },
        draw() {
          night(a, '#05060f', '#232a4d'); stars(a); circle(c, a.w * 0.82, a.top + 14, 7, '#5ab4ff'); circle(c, a.w * 0.82 + 2, a.top + 12, 3, '#5ee08a'); if (abs(wind) > 1) for (let i = 0; i < 14; i++) { const u = ((((i * 37 + (a.t / 1000) * wind * 4) % a.w) + a.w) % a.w), v = a.top + 8 + ((i * 23) % (a.h - a.top - 30)); line(c, u, v, u - wind * 0.7, v, 0.5, 'rgba(180,220,255,.35)'); } const g = ground(); poly(c, [[0, a.h], [0, g], ...hills.map((h, i) => [((i + 0.5) * a.w) / 14, g + 4 - h]), [a.w, g], [a.w, a.h]], '#5b5f7c'); c.fillStyle = '#8f93ad'; c.fillRect(0, g, a.w, 20); for (let i = 0; i < 9; i++) oval(c, ((i + 0.4) * a.w) / 9, g + 4 + (i % 2) * 3, 3, 1, '#74789a');
          box(c, pad.x - pw, g - 1.2, pw * 2, 2.4, 1, '#ffd23e'); for (const d of [-1, 1]) circle(c, pad.x + d * pw, g - 1.5, 1, floor(a.t / 300) % 2 ? '#ff5a3c' : '#fff');
          if (s.y > 0) { c.save(); c.translate(s.x, s.y); c.rotate(clamp(s.vx / 90, -0.4, 0.4)); if (touch) poly(c, [[-2, 3], [2, 3], [0, 9 + sin(a.t / 30) * 2]], '#ffb03c'); for (const d of [-1, 1]) line(c, d * 2.5, 2, d * 4.5, 5, 0.8, '#d9d3e0'); box(c, -3.6, -4, 7.2, 7, 2.4, '#fff'); circle(c, 0, -1, 1.8, a.neon); c.restore(); const ok = s.vy < lim && abs(s.vx) < lim; box(c, s.x + 6, s.y - 4, 1.6, 8, 0.6, 'rgba(255,255,255,.2)'); const f = clamp(s.vy / lim / 1.6, 0, 1) * 8; box(c, s.x + 6, s.y + 4 - f, 1.6, f, 0.6, ok ? '#4be07a' : '#ff5a3c'); } fx.draw();
        },
      };
    } },

  { id: 'schlange', name: 'Neonschlange', unit: true, most: true, secs: 50, goal: [6, 9, 14, 20, 28], how: 'Lenk die Schlange mit den Pfeiltasten. Friss die Leuchtperlen und beiß dich nicht selbst! Vorsicht bei Felsen, nach dem Fressen kommen neue dazu.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), Z = [9, 7.5, 6, 5.2, 4.51][L], H = a.h - a.top, side = a.w > H * 1.15, KEYS = side ? min(50, a.w * 0.36) : min(46, H * 0.4), FW = a.w - (side ? KEYS : 0), FH = H - (side ? 0 : KEYS), NX = floor((FW - 2) / Z), NY = floor((FH - 2) / Z), ox = (FW - NX * Z) / 2, oy = a.top + (FH - NY * Z) / 2, turns = [], pad = side ? keypad(c, FW + KEYS / 2 - 1, a.top + H * 0.56, KEYS / 2 - 1, a.neon) : keypad(c, a.w / 2, a.top + FH + KEYS / 2 - 0.5, KEYS / 2 - 1, a.neon); const stones = []; let body, d, food, next = 0, dead = 0; const free = (x, y) => !stones.some(([p, q]) => p === x && q === y), stone = () => { for (let i = 0; i < 40; i++) { const p = [int(1, NX - 2), int(1, NY - 2)], [hx, hy] = body[0]; if (free(...p) && abs(p[0] - hx) + abs(p[1] - hy) > 6 && abs(p[1] - floor(NY / 2)) > 1 && !body.some(([x, y]) => x === p[0] && y === p[1]) && (p[0] !== food[0] || p[1] !== food[1]) && !stones.some(([x, y]) => abs(x - p[0]) < 2 && abs(y - p[1]) < 2)) { stones.push(p); return; } } };
      const put = () => { do food = [int(0, NX - 1), int(0, NY - 1)]; while (!free(...food) || body.some(([x, y]) => x === food[0] && y === food[1])); }, reset = () => { const y = floor(NY / 2); body = [[3, y], [2, y], [1, y]]; d = [1, 0]; turns.length = 0; put(); stones.length = 0; for (let i = 0; i < [0, 0, 0, 6, 10][L]; i++) stone(); }; reset();
      return {
        state: () => ({ body, d, food, free, NX, NY, dead, turn: (n) => turns.push(n) }),
        // Schnelle Folgen werden gemerkt, zum Beispiel links und gleich runter für eine enge Kehre
        down(p) { const n = pad.hit(p, a.t), l = turns[turns.length - 1] || d; if (n && !dead && turns.length < 3 && (n[0] !== -l[0] || n[1] !== -l[1]) && (n[0] !== l[0] || n[1] !== l[1])) turns.push(n); },
        step(dt) {
          fx.step(dt); if (dead) { if (a.t > dead) { dead = 0; reset(); } return; } if (a.t < next) return; next = a.t + max(60, [250, 185, 140, 112, 90][L] - body.length * 1.2); d = turns.shift() || d; let x = body[0][0] + d[0], y = body[0][1] + d[1];
          if (L < 2) { x = (x + NX) % NX; y = (y + NY) % NY; } const at = [ox + (x + 0.5) * Z, oy + (y + 0.5) * Z];
          if (x < 0 || y < 0 || x >= NX || y >= NY || !free(x, y) || (L > 0 && body.some(([p, q], i) => i < body.length - 1 && p === x && q === y))) { for (const [p, q] of body) fx.burst(ox + (p + 0.5) * Z, oy + (q + 0.5) * Z, a.neon, 4); a.bad(clamp(at[0], 10, a.w - 10), at[1], 'Autsch!'); dead = a.t + 900; return; }
          body.unshift([x, y]); if (x === food[0] && y === food[1]) { a.ok(...at); fx.burst(...at, '#ffe14a', 16); put(); if (L > 2 && stones.length < 26) stone(); } else body.pop();
        },
        draw() {
          night(a, '#07151c', '#0e2f33'); for (let i = 0; i < NX; i++) for (let k = i % 2; k < NY; k += 2) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(ox + i * Z, oy + k * Z, Z, Z); } c.strokeStyle = L < 2 ? 'rgba(120,255,220,.2)' : '#5ee0c8'; c.lineWidth = 0.8; c.strokeRect(ox, oy, NX * Z, NY * Z); pad.draw(a.t); for (const [x, y] of stones) { box(c, ox + x * Z + 0.3, oy + y * Z + 0.3, Z - 0.6, Z - 0.6, Z * 0.25, '#5b5470'); box(c, ox + x * Z + 0.7, oy + y * Z + 0.6, Z - 1.8, Z * 0.35, Z * 0.15, '#837a9c'); }
          orb(c, ox + (food[0] + 0.5) * Z, oy + (food[1] + 0.5) * Z, Z * (0.3 + sin(a.t / 160) * 0.05), '#ffe14a'); if (!dead) { for (let i = body.length; i--;) { const [x, y] = body[i]; c.globalAlpha = i ? 0.95 - (0.45 * i) / body.length : 1; box(c, ox + x * Z + 0.3, oy + y * Z + 0.3, Z - 0.6, Z - 0.6, Z * 0.35, a.neon); } c.globalAlpha = 1; const [x, y] = body[0]; for (const e of [-1, 1]) { const ex = ox + (x + 0.5 + d[0] * 0.15 - d[1] * e * 0.22) * Z, ey = oy + (y + 0.5 + d[1] * 0.15 + d[0] * e * 0.22) * Z; circle(c, ex, ey, Z * 0.14, '#fff'); circle(c, ex + d[0] * 0.3, ey + d[1] * 0.3, Z * 0.07, '#1b1420'); } } fx.draw();
        },
      };
    } },

  { id: 'kristall', name: 'Kristallmine', unit: true, most: true, secs: 50, goal: [18, 24, 34, 44, 40], how: 'Tippe Gruppen aus mindestens drei gleichen Kristallen an. Je größer die Gruppe, desto mehr Punkte!',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), need = L ? 3 : 2, Z0 = [15, 12.5, 11, 10, 9.09][L], NX = floor((a.w - 2) / Z0), NY = floor((a.h - a.top - 3) / Z0), Z = Z0, ox = (a.w - NX * Z) / 2, oy = a.top + (a.h - a.top - NY * Z) / 2, F = ['#ff5a6e', '#4aa3ff', '#ffd23e', '#5ee08a', '#c678ff', '#ff9f43'].slice(0, [3, 4, 4, 5, 6][L]);
      const g = [...Array(NX * NY)].map(() => ({ k: int(0, F.length - 1), dy: 0 })), group = (i) => { const out = [i], seen = new Set(out); for (const n of out) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (n % NX) + dx, y = floor(n / NX) + dy, m = y * NX + x; if (x >= 0 && y >= 0 && x < NX && y < NY && !seen.has(m) && g[m].k === g[i].k) { seen.add(m); out.push(m); } } return out; };
      const alive = () => { while (!g.some((_, i) => group(i).length >= need)) for (const o of g) o.k = int(0, F.length - 1); }; alive(); let shake = -1, until = 0;
      return {
        down(p) {
          const x = floor((p.x - ox) / Z), y = floor((p.y - oy) / Z); if (x < 0 || y < 0 || x >= NX || y >= NY) return; const l = group(y * NX + x); if (l.length < need) { shake = y * NX + x; until = a.t + 250; a.tone(160); return; }
          for (const m of l) { fx.burst(ox + ((m % NX) + 0.5) * Z, oy + (floor(m / NX) + 0.5) * Z, F[g[m].k], 7); g[m].k = -1; } a.add(min(l.length - need + 1, [3, 5, 9, 9, 9][L]), p.x, p.y);
          for (let q = 0; q < NX; q++) { const col = []; for (let r = NY; r--;) { const o = g[r * NX + q]; if (o.k >= 0) col.push({ ...o, r }); } for (let r = NY, n = 0; r--; n++) { const o = col[n]; g[r * NX + q] = o ? { k: o.k, dy: (o.r - r) * Z } : { k: int(0, F.length - 1), dy: -(NY - col.length) * Z }; } } alive();
        },
        step(dt) { fx.step(dt); for (const o of g) if (o.dy < 0) o.dy = min(0, o.dy + dt * 0.11); },
        draw() {
          night(a, '#1d1430', '#3b2440'); c.save(); c.beginPath(); c.rect(ox, oy, NX * Z, NY * Z); c.clip(); g.forEach((o, i) => { const x = ox + ((i % NX) + 0.5) * Z + (i === shake && a.t < until ? sin(a.t / 18) * 0.9 : 0), y = oy + (floor(i / NX) + 0.5) * Z + o.dy, r = Z * 0.43, n = [4, 6, 3, 8, 5, 10][o.k], pts = [...Array(n)].map((_, k) => [x + cos((k * TAU) / n - PI / 2) * r, y + sin((k * TAU) / n - PI / 2) * r]); poly(c, pts, F[o.k]); poly(c, [pts[0], pts[1], [x, y]], 'rgba(255,255,255,.45)'); poly(c, [pts[n - 1], pts[0], [x, y]], 'rgba(255,255,255,.2)'); }); c.restore(); fx.draw();
        },
      };
    } },

  { id: 'rohre', name: 'Rohrleger', unit: true, most: true, secs: [90, 75, 70, 65, 65], goal: [2, 3, 3, 4, 4], how: 'Tippe die Rohre an, um sie zu drehen. Verbinde den Hahn links mit dem Becken rechts!',
    make(a) {
      const { c } = a, L = a.lv, N = [3, 4, 5, 6, 7][L], fx = sparks(c), D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; let g, src, dst, wet, won = 0;
      const spin = (m, k) => { for (; k--;) m = ((m << 1) & 15) | (m >> 3); return m; };
      const flood = () => { wet = new Set(); if (!(g[src * N].m & 8)) return false; const l = [src * N]; wet.add(l[0]); for (const i of l) for (let k = 0; k < 4; k++) { if (!(g[i].m & (1 << k))) continue; const x = (i % N) + D[k][0], y = floor(i / N) + D[k][1], n = y * N + x; if (x >= 0 && y >= 0 && x < N && y < N && !wet.has(n) && g[n].m & (1 << ((k + 2) % 4))) { wet.add(n); l.push(n); } } const e = dst * N + N - 1; return wet.has(e) && !!(g[e].m & 2); };
      const fresh = () => {
        let path; for (;;) { src = int(0, N - 1); path = [src * N]; const used = new Set(path); let i = path[0]; for (;;) { if (i % N === N - 1 && random() < 0.5) break; const o = mix([0, 1, 2, 3]).map((k) => [(i % N) + D[k][0], floor(i / N) + D[k][1]]).filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && !used.has(y * N + x)); if (!o.length) break; i = o[0][1] * N + o[0][0]; used.add(i); path.push(i); } if (i % N === N - 1 && path.length >= N) { dst = floor(i / N); break; } }
        g = [...Array(N * N)].map(() => ({ m: pick([3, 5, 3, 7]), turn: 0 })); path.forEach((i, n) => { const side = (j) => { const dx = (j % N) - (i % N), dy = floor(j / N) - floor(i / N); return 1 << D.findIndex((d) => d[0] === dx && d[1] === dy); }; g[i].m = (n ? side(path[n - 1]) : 8) | (n < path.length - 1 ? side(path[n + 1]) : 2); });
        do for (const o of g) o.m = spin(o.m, int(0, 3)); while (flood()); won = 0;
      }; fresh();
      const area = () => { const z = min((a.w - 16) / N, (a.h - a.top - 4) / N); return { z, x: (a.w - z * N) / 2, y: a.top + 1 + (a.h - a.top - z * N) / 2 }; };
      return {
        down(p) { if (won) return; const q = area(), x = floor((p.x - q.x) / q.z), y = floor((p.y - q.y) / q.z); if (x < 0 || y < 0 || x >= N || y >= N) return; const o = g[y * N + x]; o.m = spin(o.m, 1); o.turn = 1; a.tone(300); if (flood()) { won = a.t + 1100; a.ok(a.w / 2, a.h / 2); for (const i of wet) fx.burst(q.x + ((i % N) + 0.5) * q.z, q.y + (floor(i / N) + 0.5) * q.z, '#5ad0ff', 6); } },
        step(dt) { fx.step(dt); for (const o of g) o.turn = max(0, o.turn - dt / 130); if (won && a.t > won) fresh(); },
        draw() {
          night(a, '#12303a', '#1d4a4f'); const q = area(), z = q.z; box(c, q.x - 1.5, q.y - 1.5, z * N + 3, z * N + 3, 2, '#0b2028');
          g.forEach((o, i) => { const x = q.x + ((i % N) + 0.5) * z, y = q.y + (floor(i / N) + 0.5) * z, w = wet.has(i); box(c, x - z * 0.47, y - z * 0.47, z * 0.94, z * 0.94, 1.5, '#1f4852'); c.save(); c.translate(x, y); c.rotate((-o.turn * PI) / 2); for (const [t, f] of [[0.34, '#c3ccd4'], [0.2, w ? '#38b8ff' : '#6d7c88']]) { for (let k = 0; k < 4; k++) if (o.m & (1 << k)) { c.strokeStyle = f; c.lineWidth = z * t; c.lineCap = 'butt'; c.beginPath(); c.moveTo(0, 0); c.lineTo(D[k][0] * z * 0.48, D[k][1] * z * 0.48); c.stroke(); } circle(c, 0, 0, (z * t) / 2, f); } c.restore(); });
          const sy = q.y + (src + 0.5) * z, dy = q.y + (dst + 0.5) * z; box(c, q.x - 8, sy - 3, 7, 6, 1.5, '#38b8ff'); circle(c, q.x - 5, sy - 4.5, 2, '#ff5a6e'); box(c, q.x + z * N + 1, dy - 4, 7, 8, 1.5, won ? '#38b8ff' : '#ffd23e'); fx.draw();
        },
      };
    } },

  { id: 'laser', name: 'Laserspiegel', unit: true, most: true, secs: [80, 70, 65, 60, 60], goal: [3, 4, 5, 6, 6], how: 'Tippe die Spiegel an, um sie zu kippen. Lenk den Laserstrahl in den Stern!',
    make(a) {
      const { c } = a, L = a.lv, N = [4, 5, 6, 7, 8][L], K = [1, 2, 3, 4, 5][L], fx = sparks(c); let row, m, goal, won = 0;
      const trace = () => { let x = -1, y = row, dx = 1, dy = 0; const p = [[x, y]]; for (let k = 0; k < 90; k++) { x += dx; y += dy; p.push([x, y]); if (x < 0 || y < 0 || x >= N || y >= N) return p; const o = m.get(y * N + x); if (o) [dx, dy] = o > 0 ? [-dy, -dx] : [dy, dx]; } return p; };
      const hit = () => { const p = trace().pop(); return p[0] === goal[0] && p[1] === goal[1]; };
      const fresh = () => {
        for (;;) {
          row = int(0, N - 1); m = new Map(); const used = new Set(); let x = -1, y = row, dx = 1, dy = 0, ok = true;
          for (let k = 0; k < K && ok; k++) { const n = int(1, N - 1); for (let q = 0; q < n && ok; q++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= N || y >= N || used.has(y * N + x)) ok = false; else used.add(y * N + x); } if (!ok) break; const s = pick([1, -1]); m.set(y * N + x, s); [dx, dy] = s > 0 ? [-dy, -dx] : [dy, dx]; }
          while (ok) { x += dx; y += dy; if (x < 0 || y < 0 || x >= N || y >= N) break; if (m.has(y * N + x)) ok = false; } if (!ok || x < 0) continue; goal = [x, y]; if (!hit()) continue;
          for (let k = 0; k < K; k++) { const i = int(0, N * N - 1); if (!used.has(i) && !m.has(i)) m.set(i, pick([1, -1])); } if (!hit()) continue; const keys = [...m.keys()]; for (let k = 0; k < 40 && hit(); k++) for (const i of keys) if (random() < 0.5) m.set(i, -m.get(i)); if (!hit()) break;
        } won = 0;
      }; fresh();
      const area = () => { const z = min((a.w - 4) / (N + 2), (a.h - a.top - 3) / (N + 2)); return { z, x: (a.w - z * N) / 2, y: a.top + (a.h - a.top - z * N) / 2 }; };
      return {
        down(p) { if (won) return; const q = area(), x = floor((p.x - q.x) / q.z), y = floor((p.y - q.y) / q.z), i = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || !m.has(i)) return; m.set(i, -m.get(i)); a.tone(360); if (hit()) { won = a.t + 1100; const gx = q.x + (goal[0] + 0.5) * q.z, gy = q.y + (goal[1] + 0.5) * q.z; fx.burst(gx, gy, '#ffe14a', 36, 60); a.ok(gx, gy); } },
        step(dt) { fx.step(dt); if (won && a.t > won) fresh(); },
        draw() {
          night(a, '#120a1f', '#2a1030'); const q = area(), z = q.z, X = (v) => q.x + (v + 0.5) * z, Y = (v) => q.y + (v + 0.5) * z; for (let i = 0; i < N * N; i++) box(c, q.x + (i % N) * z + 0.4, q.y + floor(i / N) * z + 0.4, z - 0.8, z - 0.8, 1.4, 'rgba(255,255,255,.06)');
          const p = trace(); for (const [w, f, al] of [[3.6, '#ff3c6e', 0.3], [1.1, '#ff8fae', 1]]) { c.globalAlpha = al; c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); } c.globalAlpha = 1;
          for (const [i, s] of m) { const x = X(i % N), y = Y(floor(i / N)), r = z * 0.33; box(c, x - z * 0.44, y - z * 0.44, z * 0.88, z * 0.88, 1.6, 'rgba(120,200,255,.16)'); line(c, x - r, y + r * s, x + r, y - r * s, z * 0.13, '#dff2ff'); line(c, x - r, y + r * s, x + r, y - r * s, z * 0.05, '#6fb7e8'); }
          box(c, X(-1) - z * 0.35, Y(row) - z * 0.25, z * 0.6, z * 0.5, 1.2, '#ff3c6e'); const gx = X(goal[0]), gy = Y(goal[1]), r = z * (won ? 0.5 : 0.36 + sin(a.t / 200) * 0.03); poly(c, [...Array(10)].map((_, i) => { const k = i % 2 ? r * 0.45 : r, g = (i * TAU) / 10 - TAU / 4; return [gx + cos(g) * k, gy + sin(g) * k]; }), '#ffe14a'); fx.draw();
        },
      };
    } },

  { id: 'hyper', name: 'Hyperraum', unit: true, most: true, secs: 45, goal: [12, 18, 22, 28, 42], how: 'Rase durch den Tunnel und lenk dein Schiff mit dem Finger durch die Ringe. Rote Ringe kosten zwei Punkte!',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), R = [30, 23, 18, 14, 11][L], pace = [1500, 1150, 860, 700, 600][L], gates = []; let x = 0, y = 0, tx = 0, ty = 0, next = 0, roll = 0; const cx = () => a.w / 2, cy = () => (a.h + a.top) / 2, span = () => [a.w / 2 - 12, (a.h - a.top) / 2 - 12];
      const steer = (p) => { const [sx, sy] = span(); tx = clamp(p.x - cx(), -sx, sx); ty = clamp(p.y - cy(), -sy, sy); }; let last = [0, 0];
      return {
        state: () => ({ gates, x, y, go: (u, v) => { tx = u; ty = v; } }), down: steer, move: steer,
        step(dt) {
          const q = dt / 1000, [sx, sy] = span(); fx.step(dt); const f = 1 - 0.0008 ** q; roll += (clamp((tx - x) / 30, -1, 1) - roll) * min(1, q * 8); x += (tx - x) * f; y += (ty - y) * f;
          if (a.t > next) { const g = rnd(0, TAU), d = rnd(0.3, 1); last = [clamp(last[0] + cos(g) * d * sx * 1.1, -sx * 0.85, sx * 0.85), clamp(last[1] + sin(g) * d * sy * 1.1, -sy * 0.8, sy * 0.8)]; gates.push({ x: last[0], y: last[1], z: 9, bad: random() < [0, 0, 0.2, 0.28, 0.35][L], bx: last[0], by: last[1], go: [0, 0, 0, 0.3, 0.45][L] * rnd(0.5, 1), s: rnd(0, TAU) }); next = a.t + pace; }
          for (let i = gates.length; i--;) { const o = gates[i], z = o.z; o.z -= q * [2.6, 3.1, 3.5, 3.9, 4.3][L]; if (o.go) { o.x = clamp(o.bx + sin(a.t / 600 + o.s) * o.go * sx, -sx * 0.9, sx * 0.9); o.y = clamp(o.by + cos(a.t / 700 + o.s) * o.go * sy, -sy * 0.85, sy * 0.85); } if (z > 1 && o.z <= 1) { const inn = hypot(o.x - x, o.y - y) < R; if (o.bad) { if (inn) { a.add(-2, cx() + x, cy() + y - 8); fx.burst(cx() + x, cy() + y, '#ff3a5a', 18); a.tone(150); } } else if (inn) { a.ok(cx() + x, cy() + y); fx.burst(cx() + x, cy() + y, '#ffe14a', 14); } else a.say('Vorbei'); } if (o.z < 0.55) gates.splice(i, 1); }
        },
        draw() {
          night(a, '#050414', '#0e0730'); const X = cx() - x * 0.12, Y = cy() - y * 0.12; for (let i = 0; i < 14; i++) { const z = (((i / 14 - a.t / 2600) % 1) + 1) % 1, k = 1 / (z * 5 + 0.25); c.globalAlpha = 1 - z; c.strokeStyle = i % 2 ? '#7a3cff' : '#2f7be0'; c.lineWidth = 0.35 * k; c.beginPath(); for (let n = 0; n <= 8; n++) { const g = (n * TAU) / 8 + i * 0.12 + a.t / 4000; c[n ? 'lineTo' : 'moveTo'](X + cos(g) * 30 * k, Y + sin(g) * 30 * k); } c.stroke(); } c.globalAlpha = 1; for (let i = 0; i < 26; i++) { const g = i * 2.4, z = (((i * 0.137 - a.t / 1300) % 1) + 1) % 1, k = 1 / (z * 4 + 0.15), r = 14 + (i % 5) * 5; line(c, X + cos(g) * r * k, Y + sin(g) * r * k, X + cos(g) * r * k * 1.08, Y + sin(g) * r * k * 1.08, 0.3, 'rgba(255,255,255,.6)'); }
          for (const o of gates) { const k = 1 / max(0.3, o.z), gx = cx() + o.x * k + (X - cx()) * (1 - k), gy = cy() + o.y * k + (Y - cy()) * (1 - k); c.globalAlpha = o.z < 1 ? 0.35 : min(1, (9 - o.z) / 2); const near = o === gates[0]; ring(c, gx, gy, R * k * 1.25, 5 * k, o.bad ? 'rgba(255,58,90,.35)' : near ? 'rgba(255,225,74,.35)' : 'rgba(94,224,200,.25)'); ring(c, gx, gy, R * k * 1.25, 2 * k, o.bad ? '#ff3a5a' : near ? '#ffe14a' : '#5ee0c8'); if (o.bad) for (const d of [-1, 1]) line(c, gx - R * k * 0.5, gy - d * R * k * 0.5, gx + R * k * 0.5, gy + d * R * k * 0.5, 1.4 * k, 'rgba(255,58,90,.7)'); } c.globalAlpha = 1;
          c.save(); c.translate(cx() + x, cy() + y); c.rotate(roll * 0.6); poly(c, [[-9, 3], [0, -4], [9, 3], [3, 2.4], [0, 4], [-3, 2.4]], '#fff'); poly(c, [[-5, 1.8], [0, -2.6], [5, 1.8]], a.neon); for (const d of [-3, 3]) orb(c, d, 3, 0.9 + random() * 0.4, '#ffb03c'); c.restore(); fx.draw();
        },
      };
    } },

  { id: 'wolken', name: 'Wolkenhüpfer', unit: true, most: true, secs: 50, goal: [14, 22, 30, 36, 40], how: 'Dein Hüpfer springt von selbst. Lenk ihn mit dem Finger von Plattform zu Plattform, immer höher! Rosa Wolken zerbrechen, und den Krähen gehst du besser aus dem Weg.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), G = 150, V = 88, pw = [15, 11.5, 9, 7.5, 6.25][L], gap = [13, 16, 18.5, 20.5, 22.5][L], pads = []; const birds = []; let crow = 90, ouch = 0; let p, tx, cam = 0, top = 0, made, fell = 0;
      const more = () => { while (made * gap < cam + a.h + 30) { made++; const near = pads[pads.length - 1], far = near.wide ? a.w : 62; /* immer in einem Sprung erreichbar */ pads.push({ n: made, y: made * gap, x: rnd(max(pw, near.x - far), min(a.w - pw, near.x + far)), v: L && random() < [0, 0.12, 0.28, 0.42, 0.56][L] ? rnd(9, 20) * pick([1, -1]) : 0, once: L > 1 && made > 4 && random() < [0, 0, 0.15, 0.32, 0.55][L] }); } }, reset = () => { made = -1; pads.length = 0; pads.push({ n: 0, y: 0, x: a.w / 2, v: 0, wide: true }); made = 0; more(); p = { x: a.w / 2, y: 2, vy: V }; tx = p.x; }; reset();
      const steer = (q) => { tx = q.x; };
      return {
        state: () => ({ pads, birds, p, fell, pw, go: (v) => { tx = v; } }), down: steer, move: steer,
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (fell) { if (a.t > fell) { fell = 0; const o = pads.filter((k) => k.y > cam + 8).sort((m, n) => m.y - n.y)[0]; o.once = false; o.v = 0; p = { x: o.x, y: o.y + 2, vy: V }; tx = o.x; } return; }
          p.x = clamp(p.x + clamp(tx - p.x, -120 * q, 120 * q), 3, a.w - 3); const oy = p.y; p.vy -= G * q; p.y += p.vy * q; for (const o of pads) { if (o.gone && a.t > o.gone) o.gone = 0; /* zerbrochene wachsen nach, sonst sitzt man unten fest */ o.x += o.v * q; if (o.v) { o.home ??= o.x; const lo = max(pw, o.home - 25), hi = min(a.w - pw, o.home + 25); if (o.x < lo || o.x > hi) { o.x = clamp(o.x, lo, hi); o.v *= -1; } } }
          if (p.vy < 0) for (const o of pads) if (!o.gone && oy >= o.y && p.y <= o.y && abs(p.x - o.x) < (o.wide ? a.w : pw + 2)) { p.y = o.y; p.vy = V; a.tone(300 + (o.n % 12) * 25); fx.burst(p.x, a.h - 6 - (o.y - cam), '#fff', 5, 20); if (o.once) o.gone = a.t + 1800; if (o.n > top) { const n = o.n - top; top = o.n; a.add(n, p.x, a.h - 14 - (o.y - cam), true); } break; }
          if (L > 2 && cam + a.h > crow) { birds.push({ x: rnd(10, a.w - 10), y: crow, v: pick([-1, 1]) * rnd(16, 26) }); crow += [0, 0, 0, 80, 48][L] * rnd(0.8, 1.3); } for (let i = birds.length; i--;) { const b = birds[i]; b.x += b.v * q; if (b.x < 5 || b.x > a.w - 5) { b.x = clamp(b.x, 5, a.w - 5); b.v *= -1; } if (b.y < cam - 10) birds.splice(i, 1); else if (a.t > ouch && hypot(b.x - p.x, (b.y - p.y - 4) * 1.1) < 7) { ouch = a.t + 1500; p.vy = min(p.vy, -15); a.add(-2, p.x, a.h - 16 - (p.y - cam)); a.tone(200); fx.burst(p.x, a.h - 6 - (p.y - cam), '#3a3346', 14, 40); } }
          cam = max(cam, p.y - (a.h - a.top) * 0.5); more(); for (let i = pads.length; i--;) if (pads[i].y < cam - 12) pads.splice(i, 1); if (p.y < cam - 8) { a.add(-2, a.w / 2, a.h * 0.6); fell = a.t + 700; }
        },
        draw() {
          const h = min(1, cam / 600), g = c.createLinearGradient(0, 0, 0, a.h); g.addColorStop(0, h < 0.5 ? '#4aa8e8' : '#1d2a6b'); g.addColorStop(1, h < 0.5 ? '#c9efff' : '#6a5ab8'); c.fillStyle = g; c.fillRect(0, 0, a.w, a.h); if (h > 0.5) stars(a); for (let i = 0; i < 7; i++) { const y = ((i * 31 + cam * 0.35) % (a.h + 20)) - 10; oval(c, (i * 47) % a.w, y, 13, 4, 'rgba(255,255,255,.35)'); }
          const Y = (y) => a.h - 6 - (y - cam); for (const o of pads) { if (o.gone && a.t < o.gone - 500) continue; c.globalAlpha = o.gone ? 0.35 : 1; const w = o.wide ? a.w : pw; box(c, o.x - w, Y(o.y), w * 2, 3.4, 1.7, o.once ? '#ffb3c1' : o.v ? '#ffd23e' : '#5ee08a'); box(c, o.x - w, Y(o.y), w * 2, 1.3, 0.7, 'rgba(255,255,255,.5)'); } c.globalAlpha = 1; for (const b of birds) { const y = Y(b.y), w = sin(a.t / 70 + b.x) * 3.4, s = b.v > 0 ? 1 : -1; poly(c, [[b.x - 1, y], [b.x - s * 5, y - 2 - w], [b.x + s * 2, y - 1]], '#2a2438'); oval(c, b.x, y, 4.2, 2.5, '#1b1626'); circle(c, b.x + s * 3.4, y - 1.6, 1.9, '#1b1626'); poly(c, [[b.x + s * 5, y - 2.3], [b.x + s * 7.6, y - 1.3], [b.x + s * 5, y - 0.7]], '#ffb03c'); circle(c, b.x + s * 3.8, y - 2, 0.6, '#fff'); poly(c, [[b.x + 1, y - 1], [b.x + s * 1, y - 6 + w], [b.x - s * 3.5, y - 0.5]], '#3f3754'); } fx.draw(); if (fell) return;
          const s = clamp(p.vy / V, -1, 1) * 0.14; c.save(); c.translate(p.x, Y(p.y)); c.scale(1 - s, 1 + s); oval(c, 0, -4.4, 4.2, 4.6, a.neon); for (const d of [-1, 1]) { circle(c, d * 1.6, -5.6, 1.3, '#fff'); circle(c, d * 1.6 + clamp((tx - p.x) / 20, -0.5, 0.5), -5.8, 0.65, '#1b1420'); oval(c, d * 2, -0.4, 1.6, 0.8, '#1b1420'); } c.restore();
        },
      };
    } },

  { id: 'takt', name: 'Taktgefühl', unit: true, most: true, secs: 45, goal: [14, 24, 42, 66, 95], how: 'Die Töne fallen herunter. Tippe die Bahn genau dann an, wenn der Ton die Linie erreicht! Totenköpfe darfst du nicht antippen.',
    make(a) {
      const { c } = a, L = a.lv, n = [2, 3, 3, 4, 4][L], beat = 60000 / [76, 92, 112, 128, 144][L], fall = [2600, 2100, 1700, 1400, 1153][L], win = [330, 210, 150, 110, 81][L], F = ['#ff5a6e', '#ffd23e', '#5ee08a', '#4aa3ff'], S = [392, 440, 523, 587, 659, 784], fx = sparks(c), notes = [], lit = Array(n).fill(0); let next = fall, step = 2, combo = 0; const Y = () => a.h - 17, W = () => min(a.w, 130) / n, X = (i) => a.w / 2 + (i - (n - 1) / 2) * W();
      return {
        state: () => ({ notes, X, win }), down(p) { let i = clamp(floor((p.x - (a.w / 2 - (W() * n) / 2)) / W()), 0, n - 1); lit[i] = a.t + 130; const o = notes.filter((k) => k.i === i && !k.hit && abs(k.t - a.t) < win).sort((p1, p2) => abs(p1.t - a.t) - abs(p2.t - a.t))[0]; if (o?.bad) { o.hit = true; combo = 0; a.add(-3, X(i), Y() - 8); a.tone(120); fx.burst(X(i), Y(), '#8d86a0', 16); } else if (o) { o.hit = true; combo++; a.tone(o.f); fx.burst(X(i), Y(), F[i], 14); a.add(combo % 10 ? 1 : 3, X(i), Y() - 8, true); } else { combo = 0; if (L > 2) a.bad(X(i), Y() - 8, 'Daneben'); } },
        step(dt) { fx.step(dt); while (next < a.t + fall) { if (random() < [0.8, 0.85, 0.92, 0.95, 0.98][L]) { step = clamp(step + int(-2, 2), 0, 5); notes.push({ t: next, i: int(0, n - 1), f: S[step], bad: random() < [0, 0, 0, 0.12, 0.2][L] }); } next += beat * (random() < [0, 0.1, 0.25, 0.4, 0.55][L] ? 0.5 : 1); } for (let i = notes.length; i--;) if (notes[i].t < a.t - win - 60) { if (!notes[i].hit && !notes[i].bad) combo = 0; notes.splice(i, 1); } },
        draw() {
          night(a, '#1a0b2e', '#4a1550'); const y = Y(), w = W(), pulse = 1 - ((a.t % beat) / beat); for (let i = 0; i < n; i++) { const x = X(i), on = lit[i] > a.t; c.globalAlpha = on ? 0.4 : 0.12; box(c, x - w * 0.46, a.top, w * 0.92, a.h, 0, F[i]); c.globalAlpha = 1; ring(c, x, y, min(w * 0.36, 9) + pulse, 1.4, F[i]); if (on) circle(c, x, y, min(w * 0.36, 9), F[i]); }
          for (const o of notes) { if (o.hit) continue; const q = 1 - (o.t - a.t) / fall, ny = a.top + q * (y - a.top), r = min(w * 0.32, 7.5); if (o.bad) { orb(c, X(o.i), ny, r, '#4a4458'); for (const d of [-1, 1]) circle(c, X(o.i) + d * r * 0.36, ny - r * 0.1, r * 0.24, '#fff'); box(c, X(o.i) - r * 0.3, ny + r * 0.35, r * 0.6, r * 0.22, 0.3, '#fff'); continue; } orb(c, X(o.i), ny, r, F[o.i]); box(c, X(o.i) + r * 0.1, ny - r * 0.6, r * 0.16, r * 0.9, 0.2, '#fff'); oval(c, X(o.i) - r * 0.1, ny + r * 0.3, r * 0.3, r * 0.22, '#fff', -0.3); } fx.draw(); if (combo > 4) a.text(`${combo} am Stück`, a.w / 2, a.top + 9, 7, '#ffe14a');
        },
      };
    } },

  { id: 'stadt', name: 'Stadtwächter', unit: true, most: true, secs: 45, goal: [12, 18, 28, 40, 60], how: 'Tippe dorthin, wo deine Rakete explodieren soll. Fang die Meteore ab, bevor sie die Häuser treffen! Violette teilen sich unterwegs.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), rocks = [], shots = [], booms = [], homes = [...Array(5)].map((_, i) => ({ q: (i + 0.5) / 5, h: rnd(7, 12), down: 0 })); let next = 300; const g = () => a.h - 7, big = [17, 13, 10.5, 9, 7.71][L];
      return {
        down(p) { if (shots.length < 4) { shots.push({ x: a.w / 2, y: g() - 4, tx: p.x, ty: min(p.y, g() - 12) }); a.tone(260); } },
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (a.t > next) { const h = pick(homes); rocks.push({ x: rnd(5, a.w - 5), y: a.top, tx: h.q * a.w, home: h, v: [11, 16, 19, 22, 25][L] * rnd(0.8, 1.25), tail: [], split: random() < [0, 0, 0.25, 0.4, 0.5][L] ? rnd(0.25, 0.5) : 0 }); next = a.t + [1500, 1100, 800, 600, 450][L] * rnd(0.6, 1.3); }
          for (let i = shots.length; i--;) { const s = shots[i], dx = s.tx - s.x, dy = s.ty - s.y, d = hypot(dx, dy), v = 190 * q; if (d <= v) { booms.push({ x: s.tx, y: s.ty, at: a.t }); shots.splice(i, 1); a.tone(130); } else { s.x += (dx / d) * v; s.y += (dy / d) * v; } }
          for (let i = booms.length; i--;) if (a.t - booms[i].at > 650) booms.splice(i, 1);
          for (let i = rocks.length; i--;) { const o = rocks[i], dx = o.tx - o.x, dy = g() - 4 - o.y, d = hypot(dx, dy) || 1; o.x += (dx / d) * o.v * q; o.y += (dy / d) * o.v * q; o.tail.push([o.x, o.y]); if (o.tail.length > 22) o.tail.shift(); if (o.split && (o.y - a.top) / (a.h - a.top) > o.split) { o.split = 0; const h2 = pick(homes.filter((k) => k !== o.home)); rocks.push({ ...o, tx: h2.q * a.w, home: h2, tail: [...o.tail] }); fx.burst(o.x, o.y, '#c678ff', 10); a.tone(420); } if (booms.some((b) => hypot(b.x - o.x, b.y - o.y) < sin(((a.t - b.at) / 650) * PI) * big + 2)) { rocks.splice(i, 1); fx.burst(o.x, o.y, '#ffb03c', 14); a.ok(o.x, o.y, true); a.tone(520); } else if (d < 4) { rocks.splice(i, 1); fx.burst(o.x, o.y, '#ff5a3c', 28, 55); if (a.t > o.home.down) { o.home.down = a.t + 5000; a.add(-2, clamp(o.x, 12, a.w - 12), o.y - 10); } } }
        },
        draw() {
          night(a, '#0d1030', '#6a2a4a'); stars(a); c.fillStyle = '#1b1430'; c.fillRect(0, g(), a.w, 10); homes.forEach((h, i) => { const x = h.q * a.w, up = a.t > h.down, H = up ? h.h : 2.5; box(c, x - 5, g() - H, 10, H, 0.8, up ? ['#4a5aa8', '#a85a8a', '#4a8a9a', '#8a6ab8', '#a87a4a'][i] : '#40384f'); if (up) for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) box(c, x - 3.7 + k * 2.8, g() - H + 1.5 + r * 3, 1.6, 1.7, 0.2, '#ffe9a0'); });
          for (const o of rocks) { o.tail.forEach(([x, y], i) => { c.globalAlpha = i / 34; circle(c, x, y, (1.8 * i) / 22, '#ff8a3c'); }); c.globalAlpha = 1; orb(c, o.x, o.y, o.split ? 2.6 : L ? 1.8 : 2.8, o.split ? '#c678ff' : '#ffb36b'); } for (const s of shots) { glow(c, a.w / 2, g() - 4, s.x, s.y, 0.5, a.neon); ring(c, s.tx, s.ty, 1.6, 0.4, '#fff'); } for (const b of booms) { const q = (a.t - b.at) / 650, r = sin(q * PI) * big; circle(c, b.x, b.y, r, 'rgba(255,190,70,.55)'); circle(c, b.x, b.y, r * 0.6, 'rgba(255,255,230,.85)'); } circle(c, a.w / 2, g(), 5, a.neon); box(c, a.w / 2 - 1.2, g() - 8, 2.4, 6, 0.8, '#fff'); fx.draw();
        },
      };
    } },

  { id: 'golf', name: 'Minigolf', unit: true, most: true, secs: [75, 70, 65, 60, 60], goal: [3, 4, 5, 6, 6], how: 'Zieh den Finger zurück und lass los, um den Ball zu schlagen. Wie viele Löcher schaffst du?',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), hr = [6.5, 5, 4, 3.6, 3.24][L]; let b, hole, walls, aim = null, sunk = 0, hits = 0; const T = () => a.top + 3, far = (x, y, r) => walls.every((w) => x < w.x - r || x > w.x + w.w + r || y < w.y - r || y > w.y + w.h + r);
      const fresh = () => { const H = a.h - T() - 3; walls = [...Array([0, 1, 2, 3, 4][L])].map((_, i) => { const up = i % 2, w = up ? 4 : rnd(a.w * 0.22, a.w * 0.4), h = up ? rnd(H * 0.22, H * 0.4) : 4; return { x: rnd(6, a.w - w - 6), y: rnd(T() + H * 0.28, T() + H * 0.62), w, h, v: L > 2 && !i ? 14 : 0 }; }); let n = 0; do hole = { x: rnd(10, a.w - 10), y: rnd(T() + 8, T() + H * 0.3) }; while (!far(hole.x, hole.y, 7) && n++ < 60); n = 0; do b = { x: rnd(12, a.w - 12), y: a.h - rnd(10, 16), vx: 0, vy: 0 }; while (!far(b.x, b.y, 4) && n++ < 60); sunk = 0; hits = 0; }; fresh();
      const still = () => hypot(b.vx, b.vy) < 1.5, shot = () => { const dx = aim.o.x - aim.p.x, dy = aim.o.y - aim.p.y, d = hypot(dx, dy); if (d < 2) return null; const v = min(150, d * 4.2); return [(dx / d) * v, (dy / d) * v]; };
      return {
        down(p) { if (!sunk) aim = { o: p, p }; }, move(p) { if (aim) aim.p = p; }, up() { const v = aim && still() && !sunk && shot(); aim = null; if (v) { [b.vx, b.vy] = v; hits++; a.tone(420); } },
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (sunk) { if (a.t > sunk) fresh(); return; } for (const w of walls) if (w.v) { w.x += w.v * q; if (w.x < 4 || w.x + w.w > a.w - 4) { w.x = clamp(w.x, 4, a.w - 4 - w.w); w.v *= -1; } }
          const f = 0.42 ** q, v0 = hypot(b.vx, b.vy); b.vx *= f; b.vy *= f; const v = hypot(b.vx, b.vy), k = max(0, 1 - (7 * q) / (v || 1)); b.vx *= k; b.vy *= k; const d = hypot(hole.x - b.x, hole.y - b.y); if (d < hr * 1.7 && v0 < 60) { b.vx += (hole.x - b.x) * 9 * q; b.vy += (hole.y - b.y) * 9 * q; } b.x += b.vx * q; b.y += b.vy * q;
          if (b.x < 5 || b.x > a.w - 5) { b.x = clamp(b.x, 5, a.w - 5); b.vx *= -0.8; } if (b.y < T() + 2 || b.y > a.h - 5) { b.y = clamp(b.y, T() + 2, a.h - 5); b.vy *= -0.8; }
          for (const w of walls) { const nx = clamp(b.x, w.x, w.x + w.w), ny = clamp(b.y, w.y, w.y + w.h), dx = b.x - nx, dy = b.y - ny, e = hypot(dx, dy); if (e < 2.2) { if (e < 0.01) { b.y = w.y + w.h + 2.3; b.vy = abs(b.vy); } else { b.x = nx + (dx / e) * 2.2; b.y = ny + (dy / e) * 2.2; const r = (b.vx * dx + b.vy * dy) / e; if (r < 0) { b.vx -= (1.8 * r * dx) / e; b.vy -= (1.8 * r * dy) / e; } } a.tone(240); } }
          if (d < hr * 0.75 && v0 < [110, 85, 65, 55, 47][L]) { sunk = a.t + 900; fx.burst(hole.x, hole.y, '#ffe14a', 30, 50); a.add(1, hole.x, hole.y); if (hits === 1) a.say('Ass!'); }
        },
        draw() {
          c.fillStyle = '#7a4a26'; c.fillRect(0, 0, a.w, a.h); box(c, 3, T(), a.w - 6, a.h - T() - 3, 3, '#3fa85a'); for (let i = 0; i < 6; i += 2) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(3 + ((a.w - 6) * i) / 6, T(), (a.w - 6) / 6, a.h - T() - 3); } circle(c, hole.x, hole.y, hr, '#12301c'); line(c, hole.x, hole.y, hole.x, hole.y - 12, 0.7, '#fff'); poly(c, [[hole.x, hole.y - 12], [hole.x + 7, hole.y - 9.6], [hole.x, hole.y - 7.2]], a.neon);
          for (const w of walls) { box(c, w.x + 0.8, w.y + 1, w.w, w.h, 1, 'rgba(0,0,0,.25)'); box(c, w.x, w.y, w.w, w.h, 1, w.v ? '#e0662f' : '#d9b98a'); } const v = aim && still() && shot(); if (v) { for (let i = 1; i < 8; i++) circle(c, b.x + v[0] * i * [0.09, 0.07, 0.055, 0.04, 0.0291][L], b.y + v[1] * i * [0.09, 0.07, 0.055, 0.04, 0.0291][L], 0.7, 'rgba(255,255,255,.8)'); line(c, aim.o.x, aim.o.y, aim.p.x, aim.p.y, 0.8, 'rgba(255,255,255,.45)'); }
          if (!sunk) { circle(c, b.x + 0.5, b.y + 0.7, 2.2, 'rgba(0,0,0,.3)'); circle(c, b.x, b.y, 2.2, '#fff'); if (still() && !aim) ring(c, b.x, b.y, 4 + sin(a.t / 200), 0.5, 'rgba(255,255,255,.7)'); } fx.draw();
        },
      };
    } },

  { id: 'obst', name: 'Obstsalat', unit: true, most: true, secs: 42, goal: [14, 22, 36, 52, 78], how: 'Wische mit dem Finger durch das fliegende Obst. Finger weg von den Stachelkugeln! Auf „unmöglich“ darf auch nichts herunterfallen.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), KIND = [['#3f9a3a', '#ff5a5a', 8], ['#f08a24', '#ffc56b', 6.5], ['#7a5a2c', '#9be05a', 6], ['#e8c62c', '#fff2a8', 6.5], ['#c8322f', '#fff3dc', 6.5]], items = [], bits = [], big = [1.45, 1.2, 1, 0.9, 0.81][L]; let next = 200, trail = [], old = null; const G = 70;
      const cut = (p) => { if (old) for (let i = items.length; i--;) { const o = items[i], dx = p.x - old.x, dy = p.y - old.y, l = dx * dx + dy * dy || 1, q = clamp(((o.x - old.x) * dx + (o.y - old.y) * dy) / l, 0, 1); if (hypot(old.x + dx * q - o.x, old.y + dy * q - o.y) > o.r + (L ? 0 : 2)) continue; items.splice(i, 1); if (o.bad) { fx.burst(o.x, o.y, '#ff5a3c', 34, 70); a.add(-3, o.x, o.y); } else { const g = atan2(dy, dx); for (const d of [-1, 1]) bits.push({ ...o, g, d, vx: o.vx - sin(g) * 14 * d, vy: o.vy + cos(g) * 14 * d }); fx.burst(o.x, o.y, o.k[1], 14); a.ok(o.x, o.y, true); a.tone(rnd(500, 800)); } } old = p; trail.push({ ...p, at: a.t }); };
      return {
        state: () => ({ items }), down(p) { old = null; trail = []; cut(p); }, move: cut, up() { old = null; },
        step(dt) {
          const q = dt / 1000; fx.step(dt); if (a.t > next) { for (let n = L ? int(1, L + 1) : 1; n--;) { const k = pick(KIND), h = (a.h - a.top) * rnd(0.6, 0.9), x = rnd(a.w * 0.12, a.w * 0.88); items.push({ x, y: a.h + 8, vx: ((a.w / 2 - x) / a.w) * rnd(10, 40), vy: -Math.sqrt(2 * G * (h + 8)), k, r: k[2] * big, bad: random() < [0, 0.1, 0.18, 0.25, 0.32][L], g: 0, s: rnd(-3, 3) }); } next = a.t + [1000, 1150, 1100, 950, 820][L] * rnd(0.7, 1.2); }
          for (const l of [items, bits]) for (let i = l.length; i--;) { const o = l[i]; o.vy += G * q; o.x += o.vx * q; o.y += o.vy * q; o.g += l === items ? o.s * q : 0; if (o.y > a.h + 12 && o.vy > 0) { l.splice(i, 1); if (L > 3 && l === items && !o.bad) a.add(-1, clamp(o.x, 10, a.w - 10), a.h - 12); } } trail = trail.filter((p) => a.t - p.at < 150);
        },
        draw() {
          c.fillStyle = '#c98f56'; c.fillRect(0, 0, a.w, a.h); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(90,45,15,.12)' : 'rgba(255,220,170,.1)'; c.fillRect(0, (i * a.h) / 9, a.w, a.h / 9); }
          for (const o of bits) { c.save(); c.translate(o.x, o.y); c.rotate(o.g); c.beginPath(); c.arc(0, 0, o.r, o.d > 0 ? 0 : PI, o.d > 0 ? PI : TAU); c.fillStyle = o.k[0]; c.fill(); c.beginPath(); c.arc(0, 0, o.r * 0.82, o.d > 0 ? 0 : PI, o.d > 0 ? PI : TAU); c.fillStyle = o.k[1]; c.fill(); c.restore(); }
          for (const o of items) { c.save(); c.translate(o.x, o.y); c.rotate(o.g); if (o.bad) { for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); poly(c, [[-1.6, -4.4], [0, -8.4], [1.6, -4.4]], '#1b1420'); } circle(c, 0, 0, 5.6, '#2f2838'); circle(c, -1.8, -1.8, 1.4, '#ff5a3c'); } else { circle(c, 0, 0, o.r, o.k[0]); circle(c, -o.r * 0.35, -o.r * 0.35, o.r * 0.25, 'rgba(255,255,255,.45)'); line(c, 0, -o.r, 1, -o.r - 2, 0.9, '#4a2f18'); oval(c, 2.4, -o.r - 1.4, 2, 1, '#4fae3c', 0.4); } c.restore(); }
          for (let i = 1; i < trail.length; i++) line(c, trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y, (i / trail.length) * 2.6, '#fff'); fx.draw();
        },
      };
    } },

  { id: 'kopfueber', name: 'Kopfüber', unit: true, most: true, secs: 45, goal: [12, 18, 28, 40, 56], how: 'Tippe, um die Schwerkraft umzudrehen. Weich den Zacken aus und sammle Sterne! Sägen fahren auf und ab.',
    make(a) {
      const { c } = a, L = a.lv, fx = sparks(c), things = []; let up = 0, y = 1, vy = 0, dist = 30, hurt = 0, run = 0; const lo = () => a.h - 9, hi = () => a.top + 7, X = () => a.w * 0.22, speed = () => [32, 44, 56, 68, 80][L] * (1 + min(0.5, a.t / 90000));
      return {
        state: () => ({ things, X: X(), v: speed(), up, y, lo: lo(), hi: hi() }), down() { up = 1 - up; a.tone(up ? 520 : 390); },
        step(dt) {
          const q = dt / 1000, v = speed(); fx.step(dt); run += v * q; vy += (up ? -1 : 1) * 7.5 * q; y = clamp(y + vy * q, 0, 1); if ((y === 0 && vy < 0) || (y === 1 && vy > 0)) vy = 0; dist -= v * q;
          if (dist <= 0) { const side = int(0, 1), n = L > 1 ? int(1, L) : 1; for (let i = 0; i < n; i++) things.push({ x: a.w + 6 + i * 6, side, spike: true }); things.push({ x: a.w + 6 + (n * 6) / 2 - 3, side: 1 - side }); if (random() < [0, 0, 0, 0.35, 0.6][L]) things.push({ x: a.w + 6 + n * 6 + 22, saw: true, ph: rnd(0, TAU), side: 0 }); dist = [58, 50, 46, 44, 42][L] + n * 5 + rnd(0, 18) + (things.at(-1).saw ? 22 : 0); }
          const py = hi() + 4 + y * (lo() - hi() - 8); for (let i = things.length; i--;) { const o = things[i]; o.x -= v * q; const oy = o.saw ? (lo() + hi()) / 2 + sin(a.t / 420 + o.ph) * (lo() - hi() - 12) / 2 : o.side ? lo() - 4 : hi() + 4; if (o.x < -6) things.splice(i, 1); else if (o.saw || o.spike ? a.t > hurt && abs(o.x - X()) < [3, 4, 5, 5, 5][L] && abs(oy - py) < 6 : hypot(o.x - X(), oy - py) < 8) { if (o.spike) { hurt = a.t + 1100; fx.burst(X(), py, '#ff5a3c', 24, 55); a.add(-1, X() + 8, py); } else { things.splice(i, 1); fx.burst(o.x, oy, '#ffe14a', 12); a.ok(o.x, oy); } } }
        },
        draw() {
          night(a, '#0f2a4a', '#3a1f5e'); for (let i = 0; i < 12; i++) { const w = 9 + (i % 3) * 5, x = ((((i * 23 - run * 0.3) % (a.w + 30)) + a.w + 30) % (a.w + 30)) - 15, h = 14 + (i % 4) * 7; c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x, lo() - h, w, h); c.fillRect(x + 6, hi(), w, h * 0.7); }
          c.fillStyle = '#12183a'; c.fillRect(0, lo(), a.w, 20); c.fillRect(0, 0, a.w, hi()); glow(c, 0, lo(), a.w, lo(), 0.8, '#5ee0c8'); glow(c, 0, hi(), a.w, hi(), 0.8, '#5ee0c8'); for (let i = 0; i < a.w / 10 + 2; i++) { const x = i * 10 - (run % 10); line(c, x, lo() + 3, x - 4, lo() + 7, 0.5, 'rgba(94,224,200,.4)'); }
          for (const o of things) { if (o.saw) { const y = (lo() + hi()) / 2 + sin(a.t / 420 + o.ph) * (lo() - hi() - 12) / 2; line(c, o.x, hi(), o.x, lo(), 0.5, 'rgba(255,255,255,.18)'); c.save(); c.translate(o.x, y); c.rotate(a.t / 90); for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); poly(c, [[-1.4, -3.4], [1.8, -5.6], [1.6, -3.2]], '#dfe6f2'); } circle(c, 0, 0, 4, '#aab4c8'); circle(c, 0, 0, 1.3, '#ff5a6e'); c.restore(); continue; } const b = o.side ? lo() : hi(), d = o.side ? -1 : 1; if (o.spike) { poly(c, [[o.x - 3, b], [o.x, b + d * 8], [o.x + 3, b]], '#ff5a6e'); } else { const sy = b + d * 4.5; poly(c, [...Array(10)].map((_, i) => { const r = i % 2 ? 1.5 : 3.4, g = (i * TAU) / 10 - TAU / 4; return [o.x + cos(g) * r, sy + sin(g) * r]; }), '#ffe14a'); } }
          const py = hi() + 4 + y * (lo() - hi() - 8); if (!(a.t < hurt && floor(a.t / 80) % 2)) { c.save(); c.translate(X(), py); c.scale(1, up ? -1 : 1); if (y > 0 && y < 1) c.rotate((y - (up ? 1 : 0)) * 3.1 * (up ? 1 : -1) * 0.3); box(c, -3.6, -4, 7.2, 7, 2.2, a.neon); circle(c, 1.4, -1.4, 1.2, '#fff'); circle(c, 1.8, -1.4, 0.6, '#1b1420'); for (const d of [-1.7, 1.7]) line(c, d, 2.6, d + sin(run / 2 + d) * 1.4, 4, 1.1, '#fff'); c.restore(); } fx.draw();
        },
      };
    } },
];
