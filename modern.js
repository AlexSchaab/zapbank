// Moderne Spiele, Teil 1: räumliche Optik, weiche Bewegung, viel Rückmeldung. Alles mit der normalen Zeichenfläche, das schont den Akku.
// Maße in Hundertsteln der kurzen Seite, dt in Millisekunden. Vier Werte in einer Liste stehen für die vier Stufen.
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, int, pick, mix } from './draw.js';
import { drawEmil } from './games.js';

const { PI, sign, sqrt, exp } = Math;
export const clamp = (v, a, b) => max(a, min(b, v)), ease = (q) => 1 - (1 - clamp(q, 0, 1)) ** 3;
// Farbe heller oder dunkler: k unter 1 dunkelt ab, darüber wird es heller
const shades = new Map();
export function shade(hex, k) {
  k = Math.round(k * 24) / 24; const key = hex + k; let v = shades.get(key);
  if (!v) { const n = parseInt(hex.slice(1), 16), f = (s) => { const x = (n >> s) & 255; return Math.round(k <= 1 ? x * max(0, k) : x + (255 - x) * min(1, k - 1)); }; shades.set(key, (v = `rgb(${f(16)},${f(8)},${f(0)})`)); }
  return v;
}
export const sky = (a, ...f) => { const { c } = a, g = c.createLinearGradient(0, a.top, 0, a.h); f.forEach((x, i) => g.addColorStop(i / (f.length - 1), x)); c.fillStyle = g; c.fillRect(0, 0, a.w, a.h); };
export const glow = (c, x, y, r, f, k = 0.25) => { c.globalAlpha = k * 0.5; circle(c, x, y, r * 2.2, f); c.globalAlpha = k; circle(c, x, y, r * 1.55, f); c.globalAlpha = 1; circle(c, x, y, r, f); };
// Funken, Ringe und ein kurzes Wackeln der Kamera
export function juice(c) {
  const bits = [], rings = []; let quake = 0;
  return {
    burst(x, y, f, n = 14, v = 45, g = 60) { for (let i = 0; i < n && bits.length < 160; i++) { const w = rnd(0, TAU), s = rnd(0.25, 1) * v; bits.push({ x, y, vx: cos(w) * s, vy: sin(w) * s, f: Array.isArray(f) ? pick(f) : f, q: 1, g, r: rnd(0.5, 1.5), a: rnd(0, 6) }); } },
    ring(x, y, f, r = 14) { rings.push({ x, y, f, r, q: 0 }); }, shake(k = 1) { quake = max(quake, k); },
    step(dt) { const q = dt / 1000; quake *= exp(-q * 9); for (let i = bits.length; i--;) { const p = bits[i]; p.vy += p.g * q; p.x += p.vx * q; p.y += p.vy * q; p.a += q * 8; p.q -= q * 1.5; if (p.q <= 0) bits.splice(i, 1); } for (let i = rings.length; i--;) { rings[i].q += q * 2.2; if (rings[i].q >= 1) rings.splice(i, 1); } },
    push() { if (quake > 0.05) c.translate(rnd(-1, 1) * quake, rnd(-1, 1) * quake); },
    draw() { for (const r of rings) { c.globalAlpha = 1 - r.q; c.strokeStyle = r.f; c.lineWidth = 1.6 * (1 - r.q) + 0.2; c.beginPath(); c.arc(r.x, r.y, r.r * ease(r.q), 0, TAU); c.stroke(); } for (const p of bits) { c.globalAlpha = min(1, p.q * 1.6); const s = p.r * (0.5 + p.q * 0.5), u = cos(p.a) * s, v = sin(p.a) * s; poly(c, [[p.x + u, p.y + v], [p.x - v, p.y + u], [p.x - u, p.y - v], [p.x + v, p.y - u]], p.f); } c.globalAlpha = 1; },
  };
}
// Kugel mit Licht von oben links
export const ball = (c, x, y, r, f) => { circle(c, x, y, r, shade(f, 0.72)); circle(c, x - r * 0.1, y - r * 0.12, r * 0.84, f); oval(c, x - r * 0.32, y - r * 0.4, r * 0.34, r * 0.24, 'rgba(255,255,255,.75)', -0.6); };
const turnTo = (d) => ((((d + PI) % TAU) + TAU) % TAU) - PI;

const spirale = { id: 'spirale', name: 'Spiraltaucher', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [20, 26, 30, 34, 36],
  how: 'Wische zur Seite, um den Turm zu drehen. Lass die Kugel durch die Lücken fallen! Rote Stücke tun weh. Drei Etagen am Stück machen sie zum Feuerball.',
  make(a) {
    const { c } = a, L = a.lv, N = 12, D = 19, K = 0.36, T = 3.2, fx = juice(c), HUES = ['#ff5f8f', '#ff9f43', '#ffd23e', '#39d98a', '#28c7fa', '#8e6cff'], floors = []; let made = 0, rot = 0, spin = 0, y = -12, v = 0, cam = -12, run = 0, squash = 0, grab = null, lastBad = 0;
    const add = () => { const s = Array(N).fill(1), g = int(0, N - 1), n = [4, 3, 3, 2, 1][L]; for (let i = 0; i < n; i++) s[(g + i) % N] = 0; if (made) for (let i = 0, r = [0, 1, 2, 3, 4][L] - (random() < 0.4 ? 1 : 0); i < r; i++) { const k = (g + n + int(1, N - n - 2)) % N; s[k] = 2; } floors.push({ y: made * D, s, f: HUES[floor(made / 4) % HUES.length] }); made++; };
    const R = () => min(a.w * 0.4, 36), Y = (v2) => a.top + (a.h - a.top) * 0.36 + v2 - cam, at = (o) => o.s[floor((((PI / 2 - rot) % TAU) + TAU) % TAU / (TAU / N))];
    const smash = (o) => { const r = R(); fx.burst(a.w / 2, Y(o.y) + r * 0.2, [o.f, '#ffffff', shade(o.f, 0.7)], 20, 60, 90); floors.shift(); };
    for (let i = 0; i < 9; i++) add();
    return {
      state: () => ({ floors, rot, y, N, spin: (d) => { rot += d; } }),
      down(p) { if (!grab) grab = { id: p.id, x: p.x }; }, move(p) { if (grab?.id !== p.id) return; const d = ((p.x - grab.x) / min(a.w, 110)) * TAU * 0.8; rot -= d; spin = -d; grab.x = p.x; }, up(p) { if (grab?.id === p.id) grab = null; },
      step(dt) {
        const q = dt / 1000; fx.step(dt); if (!grab) { rot += spin * 0.5; spin *= exp(-q * 14); } while (floors.length < 9) add();
        v = min(v + 165 * q, 95); y += v * q; squash *= exp(-q * 10); cam += (max(cam, y) - cam) * min(1, q * 9);
        const o = floors[0]; if (y < o.y - 3 || v < 0) return; const k = at(o);
        if (k === 0) { if (y > o.y + 1) { run++; smash(o); a.ok(a.w / 2 + 12, Y(y) - 8, run < 2); if (run > 1) a.tone(500 + run * 70); } return; }
        if (run >= 3) { run = 0; smash(o); fx.shake(2.5); fx.ring(a.w / 2, Y(o.y), '#ffb03c', 40); a.ok(a.w / 2 + 12, Y(y) - 8); v = -30; return; }
        y = o.y - 3; v = -56; squash = 1; run = 0; if (k === 2 && a.t > lastBad) { lastBad = a.t + 500; fx.shake(2.5); a.bad(a.w / 2, Y(y) - 10, 'Autsch!'); } else fx.burst(a.w / 2, Y(o.y) + R() * 0.2, o.f, 4, 20);
      },
      draw() {
        const cx = a.w / 2, r = R(), ri = r * 0.3; sky(a, '#241a52', '#5b2a86', '#c04a8f'); for (let i = 0; i < 16; i++) circle(c, (i * 37.3) % a.w, a.top + (((i * 29.7 - cam * (0.15 + (i % 3) * 0.08)) % (a.h - a.top)) + a.h - a.top) % (a.h - a.top), 0.5 + (i % 3) * 0.4, 'rgba(255,255,255,.35)'); fx.push();
        const yb = Y(y), rb = 4.2, ballAt = () => { const by = yb + r * 0.7 * K, hot = run >= 3; if (hot) { glow(c, cx, by, rb, '#ff8a2c', 0.4); for (let i = 1; i < 5; i++) { c.globalAlpha = 0.5 - i * 0.1; circle(c, cx + sin(a.t / 60 + i) * 0.8, by - i * 3.2, rb * (1 - i * 0.16), i % 2 ? '#ffd23e' : '#ff6a3a'); } c.globalAlpha = 1; } c.save(); c.translate(cx, by); c.scale(1 + squash * 0.25, 1 - squash * 0.25); ball(c, 0, 0, rb, hot ? '#ff6a3a' : a.neon); c.restore(); };
        const col = (from, to) => { const g = c.createLinearGradient(cx - ri, 0, cx + ri, 0); g.addColorStop(0, '#cfc6ea'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(1, '#8d7fc0'); c.fillStyle = g; c.fillRect(cx - ri, from, ri * 2, to - from); };
        for (let i = floors.length - 1; i >= 0; i--) {
          const o = floors[i], py = Y(o.y), next = i ? Y(floors[i - 1].y) : a.top - 5; if (py > a.h + r) continue;
          for (let j = 0; j < N; j++) { const kind = o.s[j]; if (!kind || o.s[(j + N - 1) % N] === kind) continue; let n = 1; while (n < N && o.s[(j + n) % N] === kind) n++; // zusammenhängende Stücke in einem Zug
            const f = kind === 2 ? '#e0263c' : o.f, w0 = j * (TAU / N) + rot, w1 = w0 + n * (TAU / N);
            for (const w of [w0, w1]) { const x1 = cx + cos(w) * ri, x2 = cx + cos(w) * r, y1 = py + sin(w) * ri * K, y2 = py + sin(w) * r * K; poly(c, [[x1, y1], [x2, y2], [x2, y2 + T], [x1, y1 + T]], shade(f, 0.5)); }
            for (let w = w0; w < w1 - 0.001; w += TAU / N) { if (sin(w + TAU / N / 2) < -0.3) continue; const e = w + TAU / N + 0.01; poly(c, [[cx + cos(w) * r, py + sin(w) * r * K], [cx + cos(e) * r, py + sin(e) * r * K], [cx + cos(e) * r, py + sin(e) * r * K + T], [cx + cos(w) * r, py + sin(w) * r * K + T]], shade(f, 0.62 + 0.2 * cos(w - 2.4))); }
            c.fillStyle = kind === 2 && floor(a.t / 200) % 2 ? '#ff5a5a' : f; c.beginPath(); c.ellipse(cx, py, r, r * K, 0, w0, w1); c.ellipse(cx, py, ri, ri * K, 0, w1, w0, true); c.closePath(); c.fill(); }
          col(next, py); if (i === 0) { const k = at(o); if (k) { c.globalAlpha = 0.3 * clamp(1 - (o.y - y) / 30, 0, 1); oval(c, cx, py + r * 0.7 * K + 1, rb, rb * K, '#000'); c.globalAlpha = 1; } }
        }
        ballAt(); fx.draw();
      },
    };
  } };

const grat = { id: 'grat', name: 'Zickzackgrat', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [16, 34, 48, 58, 106],
  how: 'Die Kugel rollt von selbst über den schwebenden Weg. Tippe, um die Richtung zu wechseln. Sammle die Kristalle und fall nicht herunter!',
  make(a) {
    const { c } = a, L = a.lv, U = [8.6, 7.6, 6.8, 6.2, 5.65][L], V = [2.3, 3, 3.7, 4.3, 4.9][L], fx = juice(c), cells = []; let x = 0.5, y = 0.5, dir = 0, end = [0, 0], go = 0, cam = 1, fall = 0, z = 0, roll = 0, safe = a.t + 600, count = 0;
    const put = (i, j, gem) => cells.push({ i, j, gem, n: count++, born: a.t, gone: 0 }); put(0, 0); put(1, 0); put(2, 0); end = [2, 0];
    const more = () => { go = 1 - go; const n = int([3, 2, 1, 1, 1][L], [5, 5, 4, 4, 4][L]); for (let k = 1; k <= n; k++) { end[go ? 1 : 0]++; put(end[0], end[1], k === max(1, n - 1) || (n > 3 && k === 1)); } }; while (cells.length < 26) more();
    const P = (i, j, h = 0) => [a.w / 2 + (i - j - side) * U, a.top + (a.h - a.top) * 0.72 - (i + j - cam) * U * 0.52 - h]; let side = 0;
    const on = () => cells.find((k) => !k.gone && x > k.i - 0.12 && x < k.i + 1.12 && y > k.j - 0.12 && y < k.j + 1.12);
    return {
      state: () => ({ x, y, dir, cells, fall }), down() { if (fall || a.t < safe - 350) return; if (!L) { const k = cells.find((o) => !o.gone && x >= o.i - 0.02 && x < o.i + 1 && y >= o.j - 0.02 && y < o.j + 1), n = k && cells.find((o) => o.n === k.n + 1), d = 1 - dir; if (!n || !(d ? n.j > k.j : n.i > k.i)) return; if (d) x = k.i + 0.5; else y = k.j + 0.5; } dir = 1 - dir; a.tone(420); },
      step(dt) {
        const q = dt / 1000; fx.step(dt); cam += (x + y - cam) * min(1, q * 5); side += (x - y - side) * min(1, q * 4); while (cells.length < 26) more();
        if (fall) { z += (a.t - fall) * 0.09 * q * 10; if (a.t - fall < 850) { if (dir) y += V * q; else x += V * q; return; } // zurück auf den Weg, Richtung passt schon
          const k = cells.find((o) => !o.gone); const at = cells.indexOf(k), nxt = cells[at + 1]; x = k.i + 0.5; y = k.j + 0.5; dir = nxt.j > k.j ? 1 : 0; fall = z = 0; safe = a.t + 700; return; }
        if (a.t < safe) return; if (!L) { const k = cells.find((o) => !o.gone && x >= o.i - 0.02 && x < o.i + 1 && y >= o.j - 0.02 && y < o.j + 1), n = k && cells.find((o) => o.n === k.n + 1); if (n && (dir ? n.i > k.i && y >= k.j + 0.5 : n.j > k.j && x >= k.i + 0.5)) return; } // ganz leicht: an der Ecke wartet die Kugel auf das Tippen
        if (dir) y += V * q; else x += V * q; roll += V * q * 2.2;
        const k = on(); if (!k) { fall = a.t; a.bad(...P(x, y, 10), 'Huch!'); fx.shake(1.5); return; }
        if (k.gem) { k.gem = false; const p = P(k.i + 0.5, k.j + 0.5, 5); fx.burst(...p, ['#8ff6ff', '#ffffff', '#4fd2ff'], 12, 34); a.ok(p[0], p[1] - 4); }
        for (const o of cells) if (!o.gone && o.n < k.n - 1) o.gone = a.t; while (cells[0].gone && a.t - cells[0].gone > 900) cells.shift();
      },
      draw() {
        const hue = (n) => 190 + ((n * 3) % 160); sky(a, '#ffd9a8', '#ff9e9e', '#a56cc1'); circle(c, a.w * 0.75, a.top + 18, 10, 'rgba(255,255,255,.5)'); for (let i = 0; i < 7; i++) { const w = (i * 41 - side * 3 + 900) % (a.w + 60) - 30; poly(c, [[w - 24, a.h], [w, a.h - 26 - (i % 3) * 9], [w + 24, a.h]], 'rgba(110,60,140,.22)'); } fx.push();
        const me = () => { const [px, py] = P(x, y), r = U * 0.42, h = r - z * 10; if (!z) oval(c, px, py + 0.4, r * 0.95, r * 0.5, 'rgba(20,10,40,.35)'); c.save(); c.translate(px, py - h); ball(c, 0, 0, r, a.neon); c.globalAlpha = 0.55; c.strokeStyle = '#fff'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(0, 0, r * 0.95, abs(cos(roll)) * r * 0.95, dir ? 0.9 : -0.9, sin(roll) > 0 ? 0 : PI, sin(roll) > 0 ? PI : TAU); c.stroke(); c.globalAlpha = 1; c.restore(); };
        const list = [...cells].sort((p, q) => q.i + q.j - (p.i + p.j)), mine = x + y - 1; let done = false;
        for (const k of list) {
          if (!done && k.i + k.j < mine - 0.02 && fall) { me(); done = true; }
          const up = 1 - ease((a.t - k.born) / 450), dn = k.gone ? ((a.t - k.gone) / 260) ** 2 * 6 : 0, h = (k.n < 26 && a.t < 500 ? 0 : -up * 26) - dn, [px, py] = P(k.i, k.j, h); if (py < a.top - 12 || py > a.h + 30) continue;
          const b = U * 0.52, H = 15, l = hue(k.n); c.globalAlpha = k.gone ? max(0, 1 - (a.t - k.gone) / 800) : 1;
          poly(c, [[px - U, py - b], [px, py], [px, py + H], [px - U, py - b + H]], `hsl(${l} 60% 38%)`); poly(c, [[px + U, py - b], [px, py], [px, py + H], [px + U, py - b + H]], `hsl(${l} 62% 50%)`); poly(c, [[px, py], [px + U, py - b], [px, py - 2 * b], [px - U, py - b]], `hsl(${l} 75% ${k.n % 2 ? 72 : 67}%)`);
          if (k.gem) { const g = py - b - 5 - sin(a.t / 220 + k.n) * 0.8, w = 1.7 * abs(cos(a.t / 300 + k.n)) + 0.6; oval(c, px, py - b, 1.8, 0.9, 'rgba(20,10,40,.3)'); poly(c, [[px, g - 3.4], [px + w, g], [px, g + 3.4], [px - w, g]], '#5fe3ff'); poly(c, [[px, g - 3.4], [px + w * 0.4, g], [px, g + 3.4], [px - w, g]], '#d8fbff'); } c.globalAlpha = 1;
        }
        if (!done) me(); fx.draw();
      },
    };
  } };

const staub = { id: 'staub', name: 'Sternenstaub', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [16, 19, 19, 17, 21],
  how: 'Dein Finger zieht den Sternenstaub an. Führ den Schwarm in den leuchtenden Ring, bis er voll ist. Rote Wirbel verschlucken ihn!',
  make(a) {
    const { c } = a, L = a.lv, N = 110, NEED = [26, 30, 34, 38, 42][L], fx = juice(c), dust = [], traps = [], F = ['#fff3b0', '#ffd23e', '#ff8fd0', '#7fd8ff']; let gate = null, last = null; const fingers = new Map();
    const spot = (far) => { let best = null; for (let k = 0; k < 24; k++) { const p = { x: rnd(14, a.w - 14), y: rnd(a.top + 14, a.h - 14) }, d = min(...far.map((o) => hypot(o.x - p.x, o.y - p.y)), 60); if (!best || d > best.d) best = { ...p, d }; } return best; };
    const born = (o = {}) => { const w = rnd(0, TAU), r = rnd(0, 9); return Object.assign(o, { x: a.w / 2 + cos(w) * r, y: (a.top + a.h) / 2 + sin(w) * r, vx: cos(w) * 8, vy: sin(w) * 8, f: int(0, 3), age: 0, k: rnd(0.75, 1.25) }); };
    for (let i = 0; i < N; i++) dust.push(born()); const next = () => { gate = { ...spot([last || { x: a.w / 2, y: a.h / 2 }, ...traps]), r: [10, 9, 8, 7.2, 6.48][L], n: 0, born: a.t }; }; next(); for (let i = 0; i < [0, 1, 2, 3, 4][L]; i++) traps.push({ ...spot([gate, ...traps, { x: a.w / 2, y: a.h / 2 }]), w: rnd(0, 6), r: 5 });
    const hold = (p) => fingers.set(p.id ?? 0, { x: p.x, y: p.y });
    return {
      state: () => ({ gate, traps, dust }), down: hold, move(p) { if (fingers.has(p.id ?? 0)) hold(p); }, up(p) { fingers.delete(p.id ?? 0); },
      step(dt) {
        const q = dt / 1000, f = [...fingers.values()].pop(); fx.step(dt);
        for (const t of traps) { t.w += q * 0.5; t.x = clamp(t.x + cos(t.w * 1.3) * 5 * q * L, 10, a.w - 10); t.y = clamp(t.y + sin(t.w) * 5 * q * L, a.top + 10, a.h - 10); if (hypot(t.x - gate.x, t.y - gate.y) < gate.r + 12) { t.x += sign(t.x - gate.x) * 10 * q; t.y += sign(t.y - gate.y) * 10 * q; } }
        for (const o of dust) {
          o.age += q; if (f) { const dx = f.x - o.x, dy = f.y - o.y, d = hypot(dx, dy) + 1, g = (min(260, 90 + d * 5) * o.k) / d; o.vx += (dx * g - dy * g * 0.28) * q; o.vy += (dy * g + dx * g * 0.28) * q; } // ein bisschen seitlich, dann kreist der Schwarm
          const s = exp(-q * (f ? 2.1 : 0.9)); o.vx *= s; o.vy *= s; o.x += o.vx * q; o.y += o.vy * q; if (o.x < 1 || o.x > a.w - 1) { o.vx *= -0.7; o.x = clamp(o.x, 1, a.w - 1); } if (o.y < a.top + 1 || o.y > a.h - 1) { o.vy *= -0.7; o.y = clamp(o.y, a.top + 1, a.h - 1); }
          if (o.age > 0.4 && hypot(o.x - gate.x, o.y - gate.y) < gate.r) { gate.n++; gate.hit = a.t; if (gate.n % 6 === 0) a.tone(420 + (gate.n / NEED) * 500); born(o); if (gate.n >= NEED) { fx.burst(gate.x, gate.y, F, 40, 80, 0); fx.ring(gate.x, gate.y, '#fff', 40); a.ok(gate.x, gate.y - 8); last = gate; next(); return; } continue; }
          for (const t of traps) { const dx = t.x - o.x, dy = t.y - o.y, d = hypot(dx, dy); if (d < t.r) { born(o); t.eat = (t.eat || 0) + 1; if (t.eat >= 14) { t.eat = 0; a.tone(170); gate.n = max(0, gate.n - 4); fx.ring(t.x, t.y, '#ff3a5a', 14); } break; } if (d < 16) { o.vx += (dx / d) * 90 * q; o.vy += (dy / d) * 90 * q; } }
        }
      },
      draw() {
        sky(a, '#070a24', '#1b1450', '#3a1a5e'); for (let i = 0; i < 30; i++) circle(c, (i * 37.7) % a.w, a.top + ((i * 53.9) % (a.h - a.top)), 0.25 + (i % 3) * 0.15, 'rgba(255,255,255,.5)'); fx.push(); c.lineCap = 'round';
        for (const t of traps) { for (let i = 0; i < 3; i++) { c.strokeStyle = ['#ff3a5a', '#b01a4a', '#ff8a6a'][i]; c.lineWidth = 1.3 - i * 0.3; c.beginPath(); const w = a.t / 260 + (i * TAU) / 3; for (let k = 0; k <= 12; k++) { const r = t.r * 1.5 * (1 - k / 14), p = w + k * 0.35; c[k ? 'lineTo' : 'moveTo'](t.x + cos(p) * r, t.y + sin(p) * r); } c.stroke(); } circle(c, t.x, t.y, t.r * 0.5, '#0a0410'); }
        const g = gate, pop = ease((a.t - g.born) / 400), beat = max(0, 1 - (a.t - (g.hit || -999)) / 160); glow(c, g.x, g.y, g.r * pop * (1 + beat * 0.08), '#123a5e', 0.3); c.strokeStyle = 'rgba(127,216,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y, g.r * pop + 1.4, 0, TAU); c.stroke(); c.strokeStyle = '#7ff0ff'; c.beginPath(); c.arc(g.x, g.y, g.r * pop + 1.4, -PI / 2, -PI / 2 + (g.n / NEED) * TAU + 0.001); c.stroke();
        for (let k = 0; k < 4; k++) { c.strokeStyle = F[k]; c.lineWidth = 0.95; c.beginPath(); for (const o of dust) if (o.f === k) { const l = 0.045; c.moveTo(o.x, o.y); c.lineTo(o.x - o.vx * l - 0.05, o.y - o.vy * l); } c.stroke(); }
        for (const f of fingers.values()) { c.globalAlpha = 0.5; c.strokeStyle = '#fff'; c.lineWidth = 0.5; for (const k of [0, 0.5]) { c.beginPath(); c.arc(f.x, f.y, 14 * (1 - ((a.t / 700 + k) % 1)), 0, TAU); c.stroke(); } c.globalAlpha = 1; } fx.draw();
      },
    };
  } };

const roehre = { id: 'roehre', name: 'Röhrenrausch', unit: true, most: true, secs: [48, 46, 45, 44, 44], goal: [80, 100, 100, 100, 200],
  how: 'Du rast durch eine riesige Röhre. Zieh den Finger nach links und rechts, dann fährst du die Wände hoch. Sammle die Kugeln und weich den Sperren aus!',
  make(a) {
    const { c } = a, L = a.lv, V = [17, 21, 25, 29, 33][L], FAR = 46, fx = juice(c), things = []; let z = 0, phi = 0, want = 0, lean = 0, next = 14, path = 0, slow = 0, flash = 0, boost = 0;
    const grow = () => { const kind = random(), at = next; if (kind < 0.6 || !things.length) { const n = int(4, 6), cross = random() < 0.35, to = (path > 0 ? -1 : 1) * rnd(0.55, 1.2); for (let i = 0; i < n; i++) things.push({ z: at + i * 2.2, p: cross ? path + (to - path) * (i / (n - 1)) : to, k: 'perle' }); path = to; next += n * 2.2 + 2; } else if (kind < 0.92) { const n = [1, 1, 2, 2, 2][L], p = rnd(-1, 1); for (let i = 0; i < n; i++) things.push({ z: at + 2, p: clamp(p + i * (p > 0 ? -1.15 : 1.15), -1.25, 1.25), k: 'sperre' }); next += [9, 8, 7, 6.5, 6.04][L]; } else { things.push({ z: at + 1, p: rnd(-0.8, 0.8), k: 'turbo' }); next += 6; } };
    const ring = (d) => { const q = 4.2 / (4.2 + max(-2.4, d)), H = a.h - a.top, bx = (sin((z + d) / 23) - sin(z / 23)) * 26 * (1 - q) * 1.4, by = (cos((z + d) / 31) - cos(z / 31)) * 12 * (1 - q); return { x: a.w / 2 + bx, y: a.top + H * 0.34 + by, r: min(a.w * 0.62, H * 0.62) * q, q }; };
    const at = (d, p, up = 0) => { const g = ring(d), r = g.r * (1 - up); return [g.x + sin(p) * r, g.y + cos(p) * r, g.q]; }, aim = (p) => { want = clamp((p.x / a.w - 0.5) * 3.4, -1.4, 1.4); };
    return {
      state: () => ({ things, z, phi, aim: (p) => { want = p; } }), down: aim, move: aim,
      step(dt) {
        const q = dt / 1000, was = phi; fx.step(dt); phi += (want - phi) * min(1, q * 9); lean += ((phi - was) / max(q, 0.001) * 0.12 - lean) * min(1, q * 10); slow = max(0, slow - q); boost = max(0, boost - q); z += V * (slow > 0 ? 0.45 : boost > 0 ? 1.5 : 1) * q; while (next < z + FAR) grow();
        for (const o of things) { const d = o.z - z; if (o.hit || d > 0.5 || d < -0.7) continue; const w = abs(o.p - phi), [x, y] = at(0, phi, 0.12); if (o.k === 'perle' && w < [0.36, 0.3, 0.26, 0.24, 0.222][L]) { o.hit = true; a.ok(x, y - 12, true); a.tone(620 + (a.score % 8) * 45); fx.burst(x, y, ['#fff3a0', '#ffd23e'], 6, 40, 20); } else if (o.k === 'turbo' && w < 0.35) { o.hit = true; boost = 1.6; a.tone(980); fx.ring(x, y, '#5ff0ff', 30); } else if (o.k === 'sperre' && w < [0.26, 0.3, 0.33, 0.35, 0.37][L]) { o.hit = true; slow = 0.8; boost = 0; flash = a.t + 250; fx.shake(3); fx.burst(x, y, ['#ff5a5a', '#fff'], 18, 60); a.bad(x, y - 12, 'Rums!'); } }
        while (things[0]?.z < z - 3) things.shift();
      },
      draw() {
        c.fillStyle = '#0b0726'; c.fillRect(0, 0, a.w, a.h); fx.push(); const S = 9, M = 1.75, off = z % 2, base = floor(z / 2);
        const far = ring(FAR); glow(c, far.x, far.y, 7, '#ffb3f0', 0.35);
        let g1 = ring(24 * 2 - off); for (let i = 23; i >= -1; i--) { // Bodenplatten von hinten nach vorn, hinten verschwimmen sie im Licht
          const g0 = ring(i * 2 - off), fog = clamp(1 - i / 25, 0, 1), n = base + i; for (let s = 0; s < S; s++) { const p0 = -M + (s / S) * 2 * M, p1 = p0 + (2 * M) / S + 0.012, edge = s === 0 || s === S - 1, on = (n + s) % 2, h = 250 + 50 * sin(n / 9) + s * 5; c.fillStyle = edge && n % 2 ? `hsl(${h + 90} 90% ${30 + 35 * fog}%)` : `hsl(${h} 65% ${(on ? 20 : 27) + (1 - fog) * 16 + abs(s - (S - 1) / 2) * 1.6}%)`; c.beginPath(); c.moveTo(g0.x + sin(p0) * g0.r, g0.y + cos(p0) * g0.r); c.lineTo(g0.x + sin(p1) * g0.r, g0.y + cos(p1) * g0.r); c.lineTo(g1.x + sin(p1) * g1.r, g1.y + cos(p1) * g1.r); c.lineTo(g1.x + sin(p0) * g1.r, g1.y + cos(p0) * g1.r); c.closePath(); c.fill(); } g1 = g0;
        }
        for (let i = things.length; i--;) { const o = things[i], d = o.z - z; if (o.hit || d < -1 || d > 44) continue; const [x, y, q] = at(d, o.p, 0.07), k = q * 40; if (o.k === 'perle') { const [x2, y2] = at(d, o.p, 0.02); oval(c, x2, y2, k * 0.07, k * 0.03, 'rgba(0,0,0,.35)', -o.p); ball(c, x, y, k * 0.075, '#ffd23e'); } else if (o.k === 'turbo') { for (let j = 0; j < 3; j++) { const [u0, v0] = at(d + j * 0.7, o.p - 0.2, 0.01), [u1, v1] = at(d + j * 0.7 + 0.6, o.p, 0.01), [u2, v2] = at(d + j * 0.7, o.p + 0.2, 0.01); c.globalAlpha = 0.5 + 0.5 * sin(a.t / 80 - j); line(c, u0, v0, u1, v1, k * 0.03, '#5ff0ff'); line(c, u1, v1, u2, v2, k * 0.03, '#5ff0ff'); c.globalAlpha = 1; } } else { const w = 0.24, A = at(d, o.p - w, 0), B = at(d, o.p + w, 0), C = at(d, o.p + w, 0.34), D = at(d, o.p - w, 0.34), E = at(d + 0.9, o.p + w, 0.34), F = at(d + 0.9, o.p - w, 0.34); poly(c, [D, C, E, F], '#ff9a8a'); poly(c, [A, B, C, D], '#e0263c'); for (const t of [0.2, 0.6]) { const m = (u, v, s) => [u[0] + (v[0] - u[0]) * s, u[1] + (v[1] - u[1]) * s]; poly(c, [m(A, B, t), m(A, B, t + 0.2), m(D, C, t + 0.3), m(D, C, t + 0.1)], '#fff'); } } }
        const [x, y] = at(0, phi, 0.09), r = ring(0).r, u = clamp(r / 62, 0.6, 1.1); c.save(); c.translate(x, y); c.rotate(-phi * 0.85 + lean * 0.4); c.scale(u, u); oval(c, 0, 4.4, 8, 1.8, 'rgba(0,0,0,.4)'); if (boost > 0) for (const k of [-3, 3]) poly(c, [[k - 1.4, 3], [k + 1.4, 3], [k, 9 + random() * 5]], '#5ff0ff'); c.globalAlpha = 0.6; oval(c, 0, 3.2, 8, 2.2, a.neon); c.globalAlpha = 1; box(c, -7.4, 1, 14.8, 2.4, 1.2, '#f4f0ff'); box(c, -7.4, 2.4, 14.8, 1, 0.5, a.neon); drawEmil(c, 0, 1.4, 0.13, 0, a.t < flash); c.restore();
        if (boost > 0) for (let i = 0; i < 10; i++) { const w = i * 0.63 + floor(a.t / 60), q = rnd(0.6, 1); line(c, a.w / 2 + cos(w) * 50 * q, a.h / 2 + sin(w) * 50 * q, a.w / 2 + cos(w) * 66 * q, a.h / 2 + sin(w) * 66 * q, 0.4, 'rgba(255,255,255,.5)'); } fx.draw();
      },
    };
  } };

// Gitterkugel aus Dreiecken: Ikosaeder, jede Seite einmal geteilt
function sphere() {
  const f = (1 + sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(unit);
  return [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].flatMap((t) => { const [p, q, r] = t.map((i) => V[i]), m = (u, v) => unit([u[0] + v[0], u[1] + v[1], u[2] + v[2]]), x = m(p, q), y = m(q, r), z = m(r, p); return [[p, x, z], [q, y, x], [r, z, y], [x, y, z]]; });
}
const unit = (v) => { const l = hypot(...v); return v.map((x) => x / l); };
const kanone = { id: 'kanone', name: 'Farbkanone', unit: true, most: true, secs: [45, 45, 44, 42, 42], goal: [240, 190, 190, 180, 205],
  how: 'Tippe auf die Figur und beschieß sie mit Farbe. Mal alle Flächen an! Die schwarzen Flächen mit Blitz darfst du nicht treffen.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c), INKS = [['#ff5f8f', '#ffd23e', '#5fd0ff'], ['#39d98a', '#ffd23e', '#ff7a3a'], ['#8e6cff', '#5ff0d0', '#ff8fd0']], SHAPES = [() => 1, (p) => 1 + 0.32 * abs(p[1]) ** 3 - 0.1, (p) => 0.86 + 0.24 * cos(p[0] * 5) * cos(p[1] * 5), (p) => (abs(p[0]) ** 4 + abs(p[1]) ** 4 + abs(p[2]) ** 4) ** -0.25 * 0.84, (p) => 0.8 + 0.42 * max(0, abs(p[0]), abs(p[1]), abs(p[2])) ** 9]; let tris = [], round = 0, w = 0, tilt = 0.35, shots = [], ready = 0, ink = 0, born = 0, over = 0, kick = 0;
    const build = () => { const f = SHAPES[round % SHAPES.length]; tris = sphere().map((t) => ({ v: t.map((p) => p.map((x) => x * f(p))), f: null, hot: false, at: 0 })); for (const t of tris) { t.m = [0, 1, 2].map((k) => (t.v[0][k] + t.v[1][k] + t.v[2][k]) / 3); const u = t.v[1].map((x, k) => x - t.v[0][k]), v = t.v[2].map((x, k) => x - t.v[0][k]); t.n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); if (t.n[0] * t.m[0] + t.n[1] * t.m[1] + t.n[2] * t.m[2] < 0) t.n = t.n.map((x) => -x); } for (const t of mix(tris).slice(0, [0, 3, 5, 7, 9][L])) t.hot = true; born = a.t; over = 0; round++; }; build();
    const S = () => min(a.w, a.h - a.top) * 0.36, cy = () => a.top + (a.h - a.top) * 0.45, turn = (p) => { const x = p[0] * cos(w) + p[2] * sin(w), z = p[2] * cos(w) - p[0] * sin(w); return [x, p[1] * cos(tilt) - z * sin(tilt), z * cos(tilt) + p[1] * sin(tilt)]; }, at = (p) => { const k = 1 / (1 - p[2] * 0.22); return [a.w / 2 + p[0] * S() * k, cy() + p[1] * S() * k]; };
    const hit = (s) => { // Treffer: nächste sichtbare Fläche, dann alles im Umkreis
      let best = null; for (const t of tris) { const n = turn(t.n); if (n[2] <= 0.05) continue; const [x, y] = at(turn(t.m)), d = hypot(x - s.x, y - s.y); if (!best || d < best.d) best = { t, d }; } fx.burst(s.x, s.y, s.f, 12, 40); if (!best || best.d > S() * 0.3) return;
      if (best.t.hot) { a.bad(s.x, s.y - 6, 'Bzzt!'); fx.shake(2.5); fx.burst(s.x, s.y, ['#ffe27a', '#fff'], 16, 70); return; }
      let n = 0; for (const t of tris) if (!t.hot && !t.f && hypot(t.m[0] - best.t.m[0], t.m[1] - best.t.m[1], t.m[2] - best.t.m[2]) < [0.62, 0.52, 0.46, 0.42, 0.383][L]) { t.f = s.f; t.at = a.t; n++; } if (n) { a.add(n, s.x, s.y - 6, true); a.tone(480 + n * 40); fx.shake(0.8); } const open = tris.filter((t) => !t.f && !t.hot); if (open.length <= [10, 6, 4, 3, 2][L]) { for (const t of open) { t.f = s.f; t.at = a.t; } // die letzten verstreuten Flächen malt der Jubel an
       over = a.t + 900; fx.burst(a.w / 2, cy(), INKS.flat(), 60, 90); a.tone(1040); } };
    return {
      state: () => ({ tris, turn, at, busy: over > 0 || a.t < ready }),
      down(p) { if (over || a.t < ready || p.y < a.top) return; ready = a.t + [200, 260, 300, 330, 360][L]; kick = 1; const f = INKS[(round - 1) % 3][ink++ % 3]; shots.push({ x: p.x, y: p.y, f, at: a.t }); a.tone(300); },
      step(dt) { const q = dt / 1000; fx.step(dt); kick *= exp(-q * 12); w += [0.45, 0.6, 0.75, 0.9, 1.05][L] * q; tilt = 0.35 + sin(a.t / 2600) * 0.45; for (let i = shots.length; i--;) if (a.t - shots[i].at > 210) hit(shots.splice(i, 1)[0]); if (over && a.t > over) build(); },
      draw() {
        sky(a, '#f6e7ff', '#cfe3ff', '#a9c7ff'); const s = S(), pop = ease((a.t - born) / 500) * (over ? 1 + 0.12 * sin((a.t - over) / 90) : 1); oval(c, a.w / 2, cy() + s * 1.28, s * 0.8, s * 0.14, 'rgba(60,50,120,.18)'); fx.push();
        const seen = tris.map((t) => ({ t, n: turn(t.n) })).filter((o) => o.n[2] > -0.12).map((o) => ({ ...o, v: o.t.v.map(turn) })).sort((p, q) => p.v[0][2] + p.v[1][2] + p.v[2][2] - (q.v[0][2] + q.v[1][2] + q.v[2][2]));
        for (const { t, n, v } of seen) { const k = max(0, -n[0] * 0.4 - n[1] * 0.65 + n[2] * 0.6), new1 = max(0, 1 - (a.t - t.at) / 300), f = t.hot ? '#2a2140' : t.f || '#eef0f8', p = v.map((x) => { const [u, y] = at(x); return [a.w / 2 + (u - a.w / 2) * pop, cy() + (y - cy()) * pop]; }), col = shade(f, 0.58 + k * 0.5 + (t.f ? new1 * 0.6 : 0)); poly(c, p, col); c.strokeStyle = t.f || t.hot ? col : 'rgba(120,120,170,.35)'; c.lineWidth = 0.3; c.stroke(); if (t.hot && n[2] > 0.3) { const x = (p[0][0] + p[1][0] + p[2][0]) / 3, y = (p[0][1] + p[1][1] + p[2][1]) / 3; poly(c, [[x + 0.8, y - 2.6], [x - 1.5, y + 0.4], [x - 0.1, y + 0.4], [x - 0.8, y + 2.6], [x + 1.5, y - 0.5], [x + 0.1, y - 0.5]], floor(a.t / 180) % 2 ? '#ffe27a' : '#ffb03c'); } }
        const kx = a.w / 2, ky = a.h + 2 + kick * 3, to = shots.at(-1) || { x: a.w / 2, y: cy() }, g = Math.atan2(to.y - ky, to.x - kx); c.save(); c.translate(kx, ky); c.rotate(g); box(c, 0, -4, 17 - kick * 3, 8, 2, '#4b3f7a'); box(c, 13 - kick * 3, -5, 4, 10, 1.6, INKS[(round - 1) % 3][ink % 3]); c.restore(); circle(c, kx, ky, 8, '#362c5e');
        for (const o of shots) { const q = clamp((a.t - o.at) / 210, 0, 1), x = kx + (o.x - kx) * q, y = ky + (o.y - ky) * q - sin(q * PI) * 8; ball(c, x, y, 4.4 - q * 1.8, o.f); } fx.draw();
        const left = tris.filter((t) => !t.f && !t.hot).length; box(c, a.w / 2 - 22, a.top + 2, 44, 3, 1.5, 'rgba(60,50,120,.2)'); box(c, a.w / 2 - 22, a.top + 2, 44 * (1 - left / tris.length), 3, 1.5, '#8e6cff');
      },
    };
  } };

const kette = { id: 'kette', name: 'Kettenblitz', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [45, 50, 52, 52, 66],
  how: 'Du hast pro Runde nur einen Blitz. Tippe dort, wo viele Leuchtkugeln zusammenkommen. Jede getroffene Kugel zündet die nächsten!',
  make(a) {
    const { c } = a, L = a.lv, N = [22, 24, 25, 26, 27][L], BIG = [15, 13, 12, 11.2, 10.45][L] * clamp(sqrt((a.w * (a.h - a.top)) / 12700), 0.7, 1.3), fx = juice(c), F = ['#5ff0ff', '#7f9bff', '#c77dff', '#ff7ac0', '#ff9f5a', '#ffe15a']; let orbs = [], blasts = [], used = false, rest = 0, n = 0, round = 0;
    const deal = () => { round++; used = false; n = 0; blasts = []; orbs = Array.from({ length: N }, () => { const w = rnd(0, TAU), v = rnd(5, [9, 12, 15, 18, 21][L]); return { x: rnd(6, a.w - 6), y: rnd(a.top + 6, a.h - 6), vx: cos(w) * v, vy: sin(w) * v, r: rnd(1.7, 2.7), born: a.t + rnd(0, 300), p: rnd(0, 6) }; }); }; deal();
    return {
      state: () => ({ orbs, used, BIG }),
      down(p) { if (used || p.y < a.top) return; used = true; blasts.push({ x: p.x, y: p.y, at: a.t, d: 0 }); fx.shake(1); a.tone(330); },
      step(dt) {
        const q = dt / 1000; fx.step(dt); for (const o of orbs) { o.x += o.vx * q; o.y += o.vy * q; if (o.x < 3 || o.x > a.w - 3) { o.vx = abs(o.vx) * (o.x < 3 ? 1 : -1); } if (o.y < a.top + 3 || o.y > a.h - 3) { o.vy = abs(o.vy) * (o.y < a.top + 3 ? 1 : -1); } }
        for (const b of blasts) { const t = a.t - b.at; b.r = t < 260 ? BIG * ease(t / 260) : t < 1050 ? BIG : BIG * max(0, 1 - (t - 1050) / 220); for (let i = orbs.length; i--;) { const o = orbs[i]; if (hypot(o.x - b.x, o.y - b.y) > b.r + o.r) continue; orbs.splice(i, 1); n++; blasts.push({ x: o.x, y: o.y, at: a.t, d: b.d + 1, r: 0 }); a.add(1, o.x, o.y, true); a.tone(360 * 2 ** (min(n, 24) / 12)); fx.burst(o.x, o.y, F[(b.d + 1) % 6], 7, 40, 0); fx.shake(min(2.2, 0.4 + n * 0.1)); } }
        blasts = blasts.filter((b) => a.t - b.at < 1270); if (used && !blasts.length && !rest) { rest = a.t + 700; if (n >= N * 0.8) { a.say('Riesenkette!'); fx.burst(a.w / 2, a.h / 2, F, 60, 90, 20); } else if (n >= N / 2) a.say('Stark!'); } if (rest && a.t > rest) { rest = 0; deal(); }
      },
      draw() {
        sky(a, '#0a0826', '#1a0f48', '#2c0f4e'); c.strokeStyle = 'rgba(140,120,255,.1)'; c.lineWidth = 0.3; c.beginPath(); for (let x = 5; x < a.w; x += 10) { c.moveTo(x, a.top); c.lineTo(x, a.h); } for (let y = a.top + 5; y < a.h; y += 10) { c.moveTo(0, y); c.lineTo(a.w, y); } c.stroke(); fx.push();
        for (const b of blasts) { const f = F[b.d % 6]; c.globalAlpha = 0.22; circle(c, b.x, b.y, b.r * 1.12, f); c.globalAlpha = 0.5; circle(c, b.x, b.y, b.r, f); c.globalAlpha = 0.55; circle(c, b.x, b.y, b.r * 0.62, '#fff'); c.globalAlpha = 1; }
        for (const o of orbs) { const k = ease((a.t - o.born) / 300) * (1 + 0.12 * sin(a.t / 200 + o.p)); glow(c, o.x, o.y, max(0, o.r * k), used ? '#8f86d8' : '#bfe9ff', 0.22); } fx.draw(); const s = String(n); if (n) { c.globalAlpha = 0.16; a.text(s, a.w / 2, (a.top + a.h) / 2, 44 + min(n, 20) * 0.8); c.globalAlpha = 1; } else if (!used && round < 3 && a.t % 900 < 600) a.text('Ein Blitz!', a.w / 2, a.h - 7, 6);
      },
    };
  } };

const schwinger = { id: 'schwinger', name: 'Seilschwinger', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [32, 38, 40, 40, 54],
  how: 'Halte den Finger auf dem Bildschirm, dann greift Emil mit dem Seil den nächsten Haken und schwingt. Lass los, wenn er nach vorn oben fliegt!',
  make(a) {
    const { c } = a, L = a.lv, GAP = [30, 33, 36, 39, 42][L], G = 95, fx = juice(c), hooks = [], X = () => a.w * 0.34; let x = 0, y = 0, vx = 16, vy = 0, rope = null, hold = false, auto = true, cam = 0, best = 0, coil = 0, dead = 0, trail = []; const mid = () => (a.top + a.h) / 2, floorY = () => a.h - 5, H = () => a.h - a.top;
    const grow = () => { const n = hooks.length ? hooks.at(-1).n + 1 : 0; hooks.push({ n, x: n * GAP + (n ? rnd(-3, 3) : 0), y: a.top + H() * 0.2 + (n ? rnd(-0.07, 0.12) * H() : 0), star: n > 0 }); }; for (let i = 0; i < 10; i++) grow(); const len = () => min(27, H() * 0.36);
    const grip = () => { let h = null; for (const k of hooks) { if (k.x < x - 2 || k.x > x + GAP * 1.75) continue; const d = abs(k.x - (x + GAP * 0.55)); if (!h || d < h.d) h = { k, d }; } if (!h) return; rope = { h: h.k, l: clamp(hypot(h.k.x - x, h.k.y - y), 13, 60), at: a.t }; a.tone(520); };
    const hang = (h) => { x = h.x - 13; y = h.y + len() * 0.87; vx = 24; vy = 6; rope = { h, l: len(), at: a.t }; auto = true; }; hang(hooks[0]);
    return {
      state: () => ({ x, y, vx, vy, rope, hooks, auto }),
      down() { hold = true; if (auto) return; if (!dead) grip(); }, up() { hold = false; if (rope && !dead) { rope = null; auto = false; const s = hypot(vx, vy); vx = max(vx, 0) + 5; vy -= 9 + s * 0.08; a.tone(380); fx.burst(X() + (x - cam), y, '#fff', 5, 25); } },
      step(dt) {
        const q = dt / 1000; fx.step(dt); cam += (x - cam) * min(1, q * 6); while (hooks.at(-1).x < x + a.w + 60) grow(); while (hooks.length > 4 && hooks[1].x < x - a.w) hooks.shift();
        if (dead) { if (a.t > dead) { dead = 0; hang(hooks.find((h) => h.n >= best) || hooks[1]); cam = x; } return; } vy += G * q;
        if (rope) { const want = max(15, min(rope.l, len())); rope.l += (want - rope.l) * min(1, q * 3); x += vx * q; y += vy * q; const dx = x - rope.h.x, dy = y - rope.h.y, d = hypot(dx, dy) || 1; if (d > rope.l || auto) { const nx = dx / d, ny = dy / d; x = rope.h.x + nx * rope.l; y = rope.h.y + ny * rope.l; const r = vx * nx + vy * ny; vx -= r * nx; vy -= r * ny; const s = hypot(vx, vy); if (y > rope.h.y + rope.l * 0.8 && s > 1 && s < [44, 47, 50, 52, 54][L]) { const k = 1 + 1.6 * q; vx *= k; vy *= k; } } if (rope.h.x < x - rope.l * 0.94 && vx > 0 && !auto) vx *= 0.99; } else { x += vx * q; y += vy * q; vx = clamp(vx, 8, [36, 40, 44, 48, 52][L]); if (hold) { grip(); } }
        if (y < a.top + 5) { y = a.top + 5; vy = max(vy, 0); }
        coil += rope ? 0 : q * 7; if (floor(a.t / 40) !== floor((a.t - dt) / 40)) { trail.push([x, y]); if (trail.length > 12) trail.shift(); }
        for (const h of hooks) if (h.star && x > h.x + 2) { h.star = false; best = max(best, h.n); a.ok(X() + h.x - cam, h.y - 5); fx.burst(X() + h.x - cam, h.y, ['#ffd23e', '#fff'], 12, 40); }
        if (y > floorY() - 5) { if (L < 2) { y = floorY() - 5; vy = -abs(vy) * 0.55 - 45; vx = max(vx, 22); fx.ring(X() + x - cam, floorY(), '#5ff0ff', 14); a.tone(240); if (rope) rope = null; } else { fx.shake(3); fx.burst(X() + x - cam, floorY() - 3, ['#7fd8ff', '#fff'], 24, 60); a.bad(X() + x - cam, y - 12, 'Platsch!'); rope = null; dead = a.t + 700; trail = []; } }
      },
      draw() {
        sky(a, '#1a1446', '#6a2f8f', '#ff8a6a'); circle(c, a.w * 0.72, a.top + H() * 0.5, 15, '#ffd9a0'); const row = (k, W, f, win, hh) => { const o = cam * k; for (let i = floor(o / W) - 1; i * W < o + a.w + W; i++) { const s = ((i * 7919) % 97) / 97 + 1, h = H() * hh * (0.6 + (s % 1) * 0.6), px = i * W - o; c.fillStyle = f; c.fillRect(px, a.h - h, W * 0.86, h); c.fillStyle = win; for (let r = 0; r < 7; r++) for (let m = 0; m < 3; m++) if ((i * 5 + r * 3 + m * 7) % 4 === 0) c.fillRect(px + W * (0.14 + m * 0.24), a.h - h + 4 + r * 6, W * 0.11, 2.6); } }; row(0.12, 17, '#4a2a78', 'rgba(255,220,150,.25)', 0.42); row(0.3, 25, '#33205e', 'rgba(255,220,150,.45)', 0.36); row(0.6, 38, '#21164a', 'rgba(255,214,120,.8)', 0.2); fx.push();
        const s = (w) => X() + w - cam; if (L < 2) { box(c, 0, floorY(), a.w, 6, 0, '#123a5e'); for (let i = 0; i < 20; i++) line(c, i * 9 - (cam % 9), floorY(), i * 9 + 5 - (cam % 9), floorY(), 1, '#5ff0ff'); } else { box(c, 0, floorY(), a.w, 8, 0, '#2a6fc0'); for (let i = 0; i < 18; i++) oval(c, i * 9 - (cam % 9), floorY() + sin(a.t / 300 + i), 5, 1.2, '#5aa8ea'); }
        for (const h of hooks) { const p = s(h.x); if (p < -10 || p > a.w + 10) continue; line(c, p, a.top - 2, p, h.y - 2, 0.8, 'rgba(20,12,50,.8)'); circle(c, p, h.y, 3, '#2a1c55'); circle(c, p, h.y, 2, rope?.h === h ? '#5ff0ff' : h.star ? '#ffd23e' : '#a99ad0'); }
        trail.forEach(([u, v], i) => { c.globalAlpha = i / 40; circle(c, s(u), v, 1 + i * 0.28, a.neon); }); c.globalAlpha = 1; if (dead) { fx.draw(); return; }
        const px = s(x); if (rope) { const k = ease((a.t - rope.at) / 120), hx = s(rope.h.x); line(c, px, y - 3, px + (hx - px) * k, y - 3 + (rope.h.y - y + 3) * k, 0.9, '#fff'); } c.save(); c.translate(px, y); c.rotate(rope ? clamp((x - rope.h.x) / 40, -0.7, 0.7) : coil); poly(c, [[-2, -1], [-9 - sin(a.t / 60), -3 + sin(a.t / 80) * 2], [-8, 2], [-1, 2]], a.neon); drawEmil(c, 0, 5, 0.125, a.t / 90, !rope && vy > 40); c.restore(); fx.draw(); if (auto && a.t % 1000 < 650) a.text(hold ? 'Loslassen!' : 'Halten', a.w / 2, a.h - 12, 6.5);
      },
    };
  } };

const tunnel = { id: 'tunnel', name: 'Tunnelgräber', unit: true, most: true, secs: [55, 52, 50, 48, 48], goal: [14, 16, 14, 13, 13],
  how: 'Grab mit dem Finger einen Gang durch den Sand, damit die Kugeln in den Eimer rollen. Pass auf die Lava auf!',
  make(a) {
    const { c } = a, L = a.lv, Q = 1.5, M = 12, fx = juice(c), F = ['#5ff0ff', '#ff8fd0', '#ffe15a', '#8dff9a']; let nx, ny, sand, balls, cup, lava, rocks, start = 0, art = null, over = 0, last = null, count = 0, W, H, ox, oy;
    const solid = (i, j) => i < 0 || i >= nx || (j >= ny ? true : j < 0 ? false : sand[j * nx + i] > 0);
    const build = () => {
      W = min(a.w, 130); H = a.h - a.top; ox = (a.w - W) / 2; oy = a.top; nx = Math.ceil(W / Q); ny = Math.ceil(H / Q); sand = new Uint8Array(nx * ny).fill(1); rocks = []; lava = []; const sx = rnd(0.22, 0.78) * W; do cup = { x: rnd(0.14, 0.86) * W, w: 9 - L * 0.6 }; while (abs(cup.x - sx) < W * 0.2);
      const far = (x, y, d) => rocks.every((r) => hypot(r.x - x, r.y - y) > r.r + d) && lava.every((r) => hypot(r.x - x, r.y - y) > r.r + d); for (let k = 0; k < 60 && rocks.length < [1, 2, 3, 4, 5][L]; k++) { const r = rnd(4.5, 7.5), x = rnd(8, W - 8), y = rnd(0.42, 0.72) * H; if (far(x, y, r + 7)) rocks.push({ x, y, r }); } for (let k = 0; k < 60 && lava.length < [0, 1, 2, 2, 2][L]; k++) { const x = rnd(10, W - 10), y = rnd(0.5, 0.8) * H; if (far(x, y, 13) && abs(x - cup.x) > 15) lava.push({ x, y, r: 5 }); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * Q, y = (j + 0.5) * Q, k = j * nx + i; if (((x - sx) / 13) ** 2 + ((y - H * 0.17) / (H * 0.1)) ** 2 < 1 || y < 3 || (abs(x - cup.x) < cup.w && y > H - 12)) sand[k] = 0; if (rocks.some((r) => hypot(r.x - x, r.y - y) < r.r)) sand[k] = 2; if (lava.some((r) => hypot(r.x - x, r.y - y) < r.r)) sand[k] = 0; }
      balls = Array.from({ length: M }, (_, i) => ({ x: sx + ((i % 5) - 2) * 3.8, y: H * 0.17 - 4 + floor(i / 5) * 3.8, vx: 0, vy: 0, f: F[i % 4], r: 1.9 })); art = null; start = a.t; over = 0; count++;
    }; build();
    const dig = (x, y) => { const r = [5.4, 4.8, 4.4, 4.1, 3.82][L]; let n = 0; for (let j = floor((y - r) / Q); j <= (y + r) / Q; j++) for (let i = floor((x - r) / Q); i <= (x + r) / Q; i++) if (i >= 0 && j >= 0 && i < nx && j < ny - 1 && sand[j * nx + i] === 1 && hypot((i + 0.5) * Q - x, (j + 0.5) * Q - y) < r) { sand[j * nx + i] = 0; n++; } if (art) { art.x.globalCompositeOperation = 'destination-out'; circle(art.x, x, y, r, '#000'); art.x.globalCompositeOperation = 'source-over'; for (const k of rocks) if (hypot(k.x - x, k.y - y) < k.r + r + 1) rock(art.x, k); } if (n > 3) fx.burst(ox + x, oy + y, ['#e2a85a', '#c98a45'], 2, 22, 90); };
    const stroke = (p) => { const x = p.x - ox, y = p.y - oy, n = last ? Math.ceil(hypot(x - last.x, y - last.y) / 2.5) : 0; for (let i = 1; i <= n; i++) dig(last.x + ((x - last.x) * i) / n, last.y + ((y - last.y) * i) / n); if (!n) dig(x, y); last = { x, y, id: p.id }; };
    const rock = (x, r) => { poly(x, Array.from({ length: 9 }, (_, i) => { const w = (i * TAU) / 9 + r.x, k = r.r * (i % 2 ? 0.96 : 1.08); return [r.x + cos(w) * k, r.y + sin(w) * k]; }), '#5d5570'); oval(x, r.x - r.r * 0.2, r.y - r.r * 0.3, r.r * 0.55, r.r * 0.4, '#857c9c'); };
    return {
      state: () => ({ W, H, ox, oy, balls, cup, rocks, lava, count }), down(p) { last = null; stroke(p); }, move(p) { if (last && last.id === p.id) stroke(p); }, up(p) { if (last?.id === p.id) last = null; },
      step(dt) {
        const q = dt / 1000; fx.step(dt); if (over) { if (a.t > over) build(); return; }
        for (let s = 0; s < 2; s++) { const e = q / 2; for (const b of balls) { b.vy += 95 * e; b.x += b.vx * e; b.y += b.vy * e; let gx = 0, gy = 0, n = 0; for (let j = floor((b.y - b.r) / Q); j <= (b.y + b.r) / Q; j++) for (let i = floor((b.x - b.r) / Q); i <= (b.x + b.r) / Q; i++) if (solid(i, j)) { const dx = b.x - (i + 0.5) * Q, dy = b.y - (j + 0.5) * Q, d = hypot(dx, dy); if (d < b.r + 0.5) { const w = b.r + 0.6 - d; gx += (dx / (d || 1)) * w; gy += (dy / (d || 1)) * w; n++; } } if (n) { const g = hypot(gx, gy); if (g > 0.01) { const ux = gx / g, uy = gy / g, v = b.vx * ux + b.vy * uy; const k = min(0.8, g * 0.5); b.x += ux * k; b.y += uy * k; if (v < 0) { b.vx -= v * ux * 1.25; b.vy -= v * uy * 1.25; } b.vx *= 0.995; b.vy *= 0.995; } } b.x = clamp(b.x, b.r, W - b.r); if (hypot(b.vx, b.vy) > 85) { b.vx *= 0.9; b.vy *= 0.9; } }
          for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const p = balls[i], r = balls[j], dx = r.x - p.x, dy = r.y - p.y, d = hypot(dx, dy) || 0.1, o = p.r + r.r - d; if (o > 0) { const ux = dx / d, uy = dy / d; p.x -= (ux * o) / 2; p.y -= (uy * o) / 2; r.x += (ux * o) / 2; r.y += (uy * o) / 2; const v = (r.vx - p.vx) * ux + (r.vy - p.vy) * uy; if (v < 0) { p.vx += v * ux * 0.6; p.vy += v * uy * 0.6; r.vx -= v * ux * 0.6; r.vy -= v * uy * 0.6; } } } }
        for (let i = balls.length; i--;) { const b = balls[i]; if (b.y > H - 6 && abs(b.x - cup.x) < cup.w) { balls.splice(i, 1); a.ok(ox + b.x, oy + H - 14, true); a.tone(560 + (M - balls.length) * 40); fx.burst(ox + b.x, oy + H - 9, b.f, 7, 40); } else if (lava.some((l) => hypot(l.x - b.x, l.y - b.y) < l.r + 0.5)) { balls.splice(i, 1); a.tone(170); fx.burst(ox + b.x, oy + b.y, ['#ff6a2a', '#ffd23e'], 12, 45); if (L > 1) a.bad(ox + b.x, oy + b.y - 5, 'Zisch!'); } }
        if (!balls.length || a.t - start > 24000) { over = a.t + (balls.length ? 200 : 600); if (balls.length < 1) fx.burst(ox + cup.x, oy + H - 10, F, 30, 70); }
      },
      draw() {
        if (!art && typeof document !== 'undefined') { const k = 5, cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const x = cv.getContext('2d'); x.scale(k, k); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f2c572'); g.addColorStop(0.5, '#dc9a4c'); g.addColorStop(1, '#a9632f'); x.fillStyle = g; x.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(120,60,20,.13)'; x.lineWidth = 2.4; x.beginPath(); for (let u = 0; u <= W; u += 4) x.lineTo(u, H * (0.2 + i * 0.14) + sin(u / 11 + i * 2) * 2.4); x.stroke(); } for (let i = 0; i < 160; i++) circle(x, random() * W, random() * H, rnd(0.2, 0.6), i % 2 ? 'rgba(255,235,180,.5)' : 'rgba(110,55,20,.3)'); x.globalCompositeOperation = 'destination-out'; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!sand[j * nx + i]) circle(x, (i + 0.5) * Q, (j + 0.5) * Q, Q * 0.85, '#000'); x.globalCompositeOperation = 'source-over'; for (const r of rocks) rock(x, r); art = { cv, x }; }
        sky(a, '#5a3a2c', '#38211f', '#1f1218'); fx.push(); c.save(); c.translate(ox, oy); for (const l of lava) { glow(c, l.x, l.y, l.r, '#ff5a1f', 0.35); for (let i = 0; i < 4; i++) circle(c, l.x + cos(a.t / 400 + i * 2) * 2.4, l.y + sin(a.t / 330 + i * 1.7) * 2.2, 1.6, i % 2 ? '#ffd23e' : '#ff8a2c'); }
        if (art) { c.globalAlpha = 0.4; c.filter = 'none'; c.drawImage(art.cv, 1.1, 1.6, W, H); c.globalAlpha = 1; c.drawImage(art.cv, 0, 0, W, H); } poly(c, [[cup.x - cup.w - 1, H - 12], [cup.x + cup.w + 1, H - 12], [cup.x + cup.w - 1.6, H], [cup.x - cup.w + 1.6, H]], 'rgba(95,240,255,.28)'); line(c, cup.x - cup.w - 1, H - 12, cup.x - cup.w + 1.6, H, 1.1, '#5ff0ff'); line(c, cup.x + cup.w + 1, H - 12, cup.x + cup.w - 1.6, H, 1.1, '#5ff0ff'); const j = (a.t / 500) % 1; c.globalAlpha = 1 - j; poly(c, [[cup.x - 3, H - 20 + j * 4], [cup.x + 3, H - 20 + j * 4], [cup.x, H - 16 + j * 4]], '#fff'); c.globalAlpha = 1;
        for (const b of balls) ball(c, b.x, b.y, b.r + 0.1, b.f); c.restore(); fx.draw();
      },
    };
  } };

// Figuren aus Dreiecken, y zeigt nach unten, Maße etwa von -1 bis 1
const FIGURES = [
  ['Herz', [[[0, 0.95], [-0.95, -0.15], [0, -0.35]], [[0, 0.95], [0.95, -0.15], [0, -0.35]], [[-0.95, -0.15], [-0.85, -0.6], [0, -0.35]], [[0.95, -0.15], [0.85, -0.6], [0, -0.35]], [[-0.85, -0.6], [-0.45, -0.85], [0, -0.35]], [[0.85, -0.6], [0.45, -0.85], [0, -0.35]]], ['#ff4f7b', '#ff7a9c', '#e0305f']],
  ['Haus', [[[-0.7, 0.9], [0.7, 0.9], [-0.7, -0.1]], [[0.7, 0.9], [0.7, -0.1], [-0.7, -0.1]], [[-0.95, -0.1], [0.95, -0.1], [0, -0.95]], [[0.4, -0.55], [0.62, -0.9], [0.62, -0.35]]], ['#ffb347', '#ff9a3c', '#d8483a', '#8a4a3a']],
  ['Fisch', [[[-0.4, -0.5], [0.95, 0], [-0.4, 0.5]], [[-0.4, -0.5], [-0.65, 0], [-0.4, 0.5]], [[-0.6, 0], [-1, -0.55], [-0.95, 0.05]], [[-0.6, 0], [-1, 0.55], [-0.95, -0.05]], [[-0.1, -0.4], [-0.35, -0.85], [0.3, -0.25]]], ['#39b8ff', '#5fd0ff', '#ff9f43', '#ffb866', '#2a8ae0']],
  ['Rakete', [[[0, -1], [-0.35, -0.4], [0.35, -0.4]], [[-0.35, -0.4], [0.35, -0.4], [-0.35, 0.45]], [[0.35, -0.4], [0.35, 0.45], [-0.35, 0.45]], [[-0.35, 0], [-0.8, 0.65], [-0.35, 0.45]], [[0.35, 0], [0.8, 0.65], [0.35, 0.45]], [[-0.22, 0.48], [0.22, 0.48], [0, 1]]], ['#e2473a', '#f1f2fa', '#d7daf0', '#e2473a', '#c23327', '#ffd23e']],
  ['Baum', [[[0, -1], [-0.5, -0.35], [0.5, -0.35]], [[0, -0.65], [-0.7, 0.1], [0.7, 0.1]], [[0, -0.2], [-0.9, 0.6], [0.9, 0.6]], [[-0.15, 0.6], [0.15, 0.6], [-0.15, 1]], [[0.15, 0.6], [0.15, 1], [-0.15, 1]]], ['#4fc26a', '#37a955', '#268c43', '#8a5a34', '#74492a']],
  ['Katze', [[[-0.7, -0.35], [-0.65, -1], [-0.2, -0.6]], [[0.7, -0.35], [0.65, -1], [0.2, -0.6]], [[-0.7, -0.35], [0.7, -0.35], [0, 0.85]], [[-0.7, -0.35], [-0.2, -0.62], [0.7, -0.35]], [[-0.2, -0.62], [0.2, -0.62], [0.7, -0.35]], [[-0.7, -0.35], [-0.6, 0.4], [0, 0.85]], [[0.7, -0.35], [0.6, 0.4], [0, 0.85]]], ['#f0923a', '#f0923a', '#ffb866', '#ffa64d', '#ffa64d', '#ff9a3c', '#f0862c']],
  ['Stern', Array.from({ length: 5 }, (_, i) => { const w = (i * TAU) / 5 - PI / 2, p = (k, r) => [cos(w + (k * TAU) / 10) * r, sin(w + (k * TAU) / 10) * r]; return [p(0, 1), p(-1, 0.42), p(1, 0.42)]; }).concat([[[0, 0.42], [-0.4, 0.13], [0.4, 0.13]], [[-0.4, 0.13], [0.4, 0.13], [-0.25, -0.34]], [[0.4, 0.13], [0.25, -0.34], [-0.25, -0.34]]]), ['#ffd23e', '#ffc21a', '#ffdf70']],
  ['Schiff', [[[-0.95, 0.35], [0.95, 0.35], [0.6, 0.85]], [[-0.95, 0.35], [0.6, 0.85], [-0.6, 0.85]], [[-0.05, 0.25], [-0.05, -0.95], [-0.75, 0.25]], [[0.08, 0.25], [0.08, -0.7], [0.7, 0.25]]], ['#a5633a', '#8a4f2c', '#ffffff', '#ff6a6a']],
];
const blick = { id: 'blick', name: 'Blickwinkel', unit: true, most: true, secs: [60, 58, 55, 52, 52], goal: [6, 8, 9, 10, 17],
  how: 'Die Scherben schweben kreuz und quer im Raum. Zieh mit dem Finger und dreh sie, bis aus dem richtigen Blickwinkel ein Bild entsteht!',
  make(a) {
    const { c } = a, L = a.lv, NEAR = [0.36, 0.28, 0.22, 0.17, 0.131][L], fx = juice(c); let bag = [], fig, parts, M, grab = null, done = 0, born = 0, vel = [0, 0], warm = 0;
    const mul = (p, q) => p.map((r) => [0, 1, 2].map((j) => r[0] * q[0][j] + r[1] * q[1][j] + r[2] * q[2][j])), RX = (w) => [[1, 0, 0], [0, cos(w), -sin(w)], [0, sin(w), cos(w)]], RY = (w) => [[cos(w), 0, sin(w)], [0, 1, 0], [-sin(w), 0, cos(w)]];
    const split = (t, n) => { if (!n) return [t]; const e = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => [hypot(t[i][0] - t[j][0], t[i][1] - t[j][1]), i, j]).sort((p, q) => q[0] - p[0])[0], [, i, j] = e, k = 3 - i - j, s = rnd(0.35, 0.65), m = [t[i][0] + (t[j][0] - t[i][0]) * s, t[i][1] + (t[j][1] - t[i][1]) * s]; return [...split([t[i], m, t[k]], n - 1), ...split([m, t[j], t[k]], n - 1)]; };
    const next = () => { if (!bag.length) bag = mix(FIGURES); fig = bag.pop(); parts = fig[1].flatMap((t, i) => split(t, L > 1 ? 2 : 1).map((v) => { const z = rnd(-0.85, 0.85); return { v: v.map(([x, y]) => [x * 0.95, y * 0.95, z]), f: shade(fig[2][i % fig[2].length], rnd(0.92, 1.08)) }; })); const s = pick([-1, 1]), u = pick([-1, 1]); M = mul(RX(u * rnd(0.5, [0.8, 1, 1.15, 1.25, 1.35][L])), RY(s * rnd(0.8, 1.3))); done = 0; born = a.t; vel = [0, 0]; }; next();
    const off = () => Math.acos(clamp(abs(M[2][2]), 0, 1)), spin = (dx, dy) => { M = mul(mul(RX(-dy), RY(dx)), M); };
    return {
      state: () => ({ M, off, spin, done, fig }),
      down(p) { if (!grab) grab = { ...p }; }, move(p) { if (grab?.id !== p.id || done) return; const k = 2.6 / min(a.w, a.h); vel = [(p.x - grab.x) * k, (p.y - grab.y) * k]; spin(...vel); grab = { ...p }; }, up(p) { if (grab?.id === p.id) grab = null; },
      step(dt) {
        const q = dt / 1000; fx.step(dt); if (!grab && !done) { spin(vel[0] * 0.5, vel[1] * 0.5); vel = vel.map((v) => v * exp(-q * 9)); } const e = off(); warm += (clamp(1 - (e - NEAR) / 0.7, 0, 1) - warm) * min(1, q * 8);
        if (!done && a.t - born > 500 && e < NEAR) { done = a.t; a.ok(a.w / 2, a.top + 16); fx.burst(a.w / 2, (a.top + a.h) / 2, fig[2], 40, 80, 20); fx.ring(a.w / 2, (a.top + a.h) / 2, '#fff', 50); }
        if (done) { const s = sign(M[2][2]) || 1, k = min(1, q * 9), T = [[s * sign(M[1][1] || 1), 0, 0], [0, sign(M[1][1] || 1), 0], [0, 0, s]]; M = M.map((r, i) => r.map((v, j) => v + (T[i][j] - v) * k)); if (a.t - done > 1300) next(); }
      },
      draw() {
        const cx = a.w / 2, cy = (a.top + a.h) / 2, S = min(a.w, a.h - a.top) * 0.36; sky(a, '#12223f', '#1f4a6e', '#3f8a96'); const g = c.createRadialGradient(cx, cy, 5, cx, cy, S * 2); g.addColorStop(0, `rgba(255,240,190,${0.1 + warm * 0.45})`); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, a.top, a.w, a.h); for (let i = 0; i < 24; i++) circle(c, (i * 41.3 + a.t / 300) % a.w, a.top + ((i * 27.1 + a.t / (180 + i * 9)) % (a.h - a.top)), 0.3 + (i % 3) * 0.2, 'rgba(255,255,255,.35)'); fx.push();
        const pop = ease((a.t - born) / 500), out = done ? clamp((a.t - done - 1000) / 300, 0, 1) : 0, flat = done ? ease((a.t - done) / 350) : 0;
        const l = parts.map((p) => { const v = p.v.map(([x, y, z]) => { const w = [x, y, z * (1 - flat)]; return M.map((r) => r[0] * w[0] + r[1] * w[1] + r[2] * w[2]); }); return { v, f: p.f, z: v[0][2] + v[1][2] + v[2][2], n: 0 }; }).sort((p, q) => p.z - q.z);
        c.globalAlpha = 1 - out; for (const p of l) { const u = p.v.map(([x, y, z]) => { const k = S * pop * (1 + out * 0.4) * (1 + z * 0.09 * (1 - warm)); return [cx + x * k, cy + y * k]; }); poly(c, u, p.f); c.strokeStyle = p.f; c.lineWidth = 0.45; c.lineJoin = 'round'; c.stroke(); if (!done) { c.globalAlpha = 0.16 * (p.z < 0 ? 1 : 0.2); poly(c, u, '#0b1a30'); c.globalAlpha = 1 - out; } } c.globalAlpha = 1; fx.draw(); if (done) a.text(fig[0] + '!', cx, a.h - 9, 9);
      },
    };
  } };

const parken = { id: 'parken', name: 'Parkplatz-Chaos', unit: true, most: true, secs: [55, 52, 50, 48, 48], goal: [14, 20, 30, 46, 58],
  how: 'Alle wollen raus! Tippe ein Auto an, dann fährt es in Pfeilrichtung los. Ist der Weg versperrt, muss erst ein anderes weg. Pass auf die Polizei auf der Straße auf, und hilf zuerst dem, der es eilig hat.',
  make(a) {
    const { c } = a, L = a.lv, N = [5, 5, 6, 6, 7][L], CARS = [5, 7, 10, 13, 19][L], D = [[1, 0], [0, 1], [-1, 0], [0, -1]], F = ['#ff5f5f', '#ffb03c', '#39c98a', '#3aa0ff', '#a06cff', '#ff7ac0', '#ffe15a'], fx = juice(c); let cars = [], born = 0, rest = 0, hurry = null, nextHurry = 5000;
    // Ab „knifflig“ führt eine Straße rundherum: Dort fährt Polizei, und wer ihr vor die Nase fährt, muss zurück
    const RING = L > 2, M = RING ? N + 2.2 : N, LANE = 0.85, SIDE = N + 2 * LANE, cops = RING ? Array.from({ length: L > 3 ? 3 : 1 }, (_, i) => ({ at: (i * SIDE * 4) / (L > 3 ? 3 : 1) + 1, v: L > 3 ? 2.7 : 2.1 })) : [];
    const copAt = (o, t = 0) => { const u = (((o.at + o.v * t) % (SIDE * 4)) + SIDE * 4) % (SIDE * 4), d = floor(u / SIDE), q = u % SIDE; return [[-LANE + q, -LANE, 1, 0], [N + LANE, -LANE + q, 0, 1], [N + LANE - q, N + LANE, -1, 0], [-LANE, N + LANE - q, 0, -1]][d]; };
    const extCop = ([x, y, dx]) => ({ x0: x - (dx ? 0.62 : 0.34), x1: x + (dx ? 0.62 : 0.34), y0: y - (dx ? 0.34 : 0.62), y1: y + (dx ? 0.34 : 0.62) }), clash = (A, B) => A.x0 < B.x1 && A.x1 > B.x0 && A.y0 < B.y1 && A.y1 > B.y0;
    const cellsOf = (k) => Array.from({ length: k.n }, (_, i) => [k.i + D[k.d][0] * i, k.j + D[k.d][1] * i]), way = (k) => { const l = []; let [x, y] = [k.i + D[k.d][0] * k.n, k.j + D[k.d][1] * k.n]; while (x >= 0 && y >= 0 && x < N && y < N) { l.push([x, y]); x += D[k.d][0]; y += D[k.d][1]; } return l; }, same = (p, q) => p[0] === q[0] && p[1] === q[1];
    const blocker = (k) => { for (const p of way(k)) { const o = cars.find((q) => q !== k && !q.go && cellsOf(q).some((r) => same(r, p))); if (o) return o; } return null; };
    // Rückwärts aufgestellt: Jedes neue Auto hat beim Aufstellen freie Fahrt. Darum geht es immer auf.
    const lay = () => { cars = []; for (let t = 0; t < 600 && cars.length < CARS; t++) { const n = random() < (L > 1 ? 0.3 : 0.15) ? 3 : 2, d = int(0, 3), k = { i: int(0, N - 1), j: int(0, N - 1), d, n, f: F[cars.length % F.length], s: 0, v: 0, at: 0 }, l = cellsOf(k); if (l.some(([x, y]) => x < 0 || y < 0 || x >= N || y >= N) || cars.some((o) => cellsOf(o).some((p) => l.some((q) => same(p, q))))) continue; if (blocker(k)) continue; if (cars.length > 1 && t < 400 && random() < [0.55, 0.55, 0.55, 0.75, 0.92][L] && !cars.some((o) => way(o).some((p) => l.some((q) => same(p, q))))) continue; cars.push(k); } };
    // Je weniger Autos am Anfang frei sind, desto mehr muss man nachdenken
    const build = () => { let best = null; for (let i = 0; i < [1, 1, 3, 8, 14][L]; i++) { lay(); const v = cars.filter((k) => !blocker(k)).length - cars.length * 0.8; if (!best || v < best.v) best = { v, cars }; } cars = best.cars; born = a.t; rest = 0; hurry = null; nextHurry = a.t + 2500; }; build();
    const U = () => min(a.w / (M * 2 + 1.6), (a.h - a.top) / (M + 2.4)), P = (x, y, z = 0) => { const u = U(); return [a.w / 2 + (x - y) * u, a.top + (a.h - a.top) / 2 + (x + y - N) * u * 0.5 - z * u]; }, center = (k) => { const h = (k.n - 1) / 2; return [k.i + 0.5 + D[k.d][0] * (h + k.s), k.j + 0.5 + D[k.d][1] * (h + k.s)]; };
    const cube = (x0, y0, x1, y1, z0, z1, f) => { poly(c, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], shade(f, 0.78)); poly(c, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], shade(f, 0.6)); poly(c, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], f); };
    return {
      state: () => ({ cars, blocker, P, center, hurry, risk: (k) => { let v = 0, z = 0; for (let t = 0; t < 1.6; t += 0.05) { v = min(16, v + 26 * 0.05); z += v * 0.05; const w = ext({ k, p: center({ ...k, s: z }) }); if (cops.some((o) => clash(w, extCop(copAt(o, t))))) return true; } return false; } }),
      down(p) { let b = null; for (const k of cars) { if (k.go) continue; for (const [x, y] of cellsOf(k)) { const [u, v] = P(x + 0.5, y + 0.5, 0.35), d = hypot(u - p.x, (v - p.y) * 1.5); if (d < U() * 1.25 && (!b || d < b.d)) b = { k, d }; } } if (!b) return; const k = b.k, o = blocker(k); if (!o) { k.go = a.t; a.tone(420); const [u, v] = P(...center(k), 0.6); if (k === hurry?.k) { a.add(4, u, v - 5); a.say('Eilig geschafft!'); hurry = null; nextHurry = a.t + 1800; } else a.ok(u, v - 5, true); a.tone(700 + (a.score % 8) * 40); } else if (a.t - k.at > 350) { k.at = o.hit = a.t; const [u, v] = P(...center(k), 0.8); if (L > 2) a.add(L > 3 ? -3 : -2, u, v - 4); else a.bad(u, v - 4, 'Tut tut!'); fx.shake(1.2); } },
      step(dt) { const q = dt / 1000; fx.step(dt); for (const o of cops) o.at += o.v * q;
        for (const o of cops) for (const k of cars) if (k.go && k.s > 0.4 && clash(ext({ k, p: center(k) }), extCop(copAt(o)))) { const [u, v] = P(...center(k), 0.8); a.add(L > 3 ? -4 : -2, u, v - 4); a.say('Halt, Polizei!'); a.tone(150); fx.shake(2.5); fx.burst(u, v, ['#ff5f6d', '#fff', '#3aa0ff'], 20, 60); k.go = 0; k.s = k.v = 0; rest = 0; }
        if (RING && !hurry && a.t > nextHurry) { const l = cars.filter((k) => !k.go && blocker(k)); if (l.length) hurry = { k: pick(l), from: a.t, end: a.t + [0, 0, 0, 13000, 9000][L] }; }
        if (hurry && a.t > hurry.end) { const [u, v] = P(...center(hurry.k), 0.8); a.add(L > 3 ? -4 : -2, u, v - 4); a.say('Zu spät!'); a.tone(140); hurry = null; nextHurry = a.t + 2500; }
        for (let i = cars.length; i--;) { const k = cars[i]; if (k.go) { k.v = min(16, k.v + 26 * q); k.s += k.v * q; if (random() < 0.4) { const b = [k.i + 0.5 + D[k.d][0] * (k.s - 0.4), k.j + 0.5 + D[k.d][1] * (k.s - 0.4)]; fx.burst(...P(...b, 0.15), 'rgba(255,255,255,.7)', 1, 8, -10); } if (k.s > N + 7) cars.splice(i, 1); } else { const t = (a.t - k.at) / 260; k.s = k.at && t < 1 ? sin(t * PI) * 0.16 : 0; } } if (!rest && cars.every((k) => k.go && (!RING || k.s > 3 + N * 0.6))) { rest = a.t + 550; a.say('Alles frei!'); a.tone(1040); } if (rest && a.t > rest) build(); },
      draw() {
        sky(a, '#7fd6c2', '#5bbfb0'); fx.push(); const e = 0.35, pop = ease((a.t - born) / 450); const g = RING ? 1.5 : e + 0.5; cube(-g, -g, N + g, N + g, -0.55, -0.12, '#8fdc8a'); if (RING) { cube(-1.32, -1.32, N + 1.32, N + 1.32, -0.12, -0.08, '#3d4458'); c.setLineDash([2, 2]); c.strokeStyle = '#ffe15a'; c.lineWidth = 0.4; c.beginPath(); [[-LANE, -LANE], [N + LANE, -LANE], [N + LANE, N + LANE], [-LANE, N + LANE], [-LANE, -LANE]].forEach(([x, y], i) => (i ? c.lineTo(...P(x, y)) : c.moveTo(...P(x, y)))); c.stroke(); c.setLineDash([]); cube(-0.44, -0.44, N + 0.44, N + 0.44, -0.1, -0.04, '#d8dce6'); } cube(-e, -e, N + e, N + e, -0.12, 0, '#5a6478'); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.5; c.beginPath(); for (let i = 0; i <= N; i++) { c.moveTo(...P(i, 0)); c.lineTo(...P(i, N)); c.moveTo(...P(0, i)); c.lineTo(...P(N, i)); } c.stroke();
        const l = [...cars.map((k) => ({ k, p: center(k) })), ...cops.map((o) => { const [x, y, dx, dy] = copAt(o); return { k: { cop: true, d: dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3, s: 0, f: '#f4f6ff' }, p: [x, y] }; })].sort((p, q) => p.p[0] + p.p[1] - q.p[0] - q.p[1]); // hinten zuerst
        // Bei langen Autos entscheidet, wer auf der gemeinsamen Achse weiter vorn liegt
        for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const A = ext(l[i]), B = ext(l[j]); if (A.x0 >= B.x1 - 0.05 && A.y1 > B.y0 + 0.05 && A.y0 < B.y1 - 0.05 || A.y0 >= B.y1 - 0.05 && A.x1 > B.x0 + 0.05 && A.x0 < B.x1 - 0.05) [l[i], l[j]] = [l[j], l[i]]; }
        for (const o of l) {
          const { k } = o, { x0, y0, x1, y1 } = ext(o), dr = k.cop ? 0 : (1 - pop) * 3, z = dr + (k.hit && a.t - k.hit < 260 ? sin(((a.t - k.hit) / 260) * PI) * 0.12 : 0), [dx, dy] = D[k.d], fade = k.go ? clamp((N + 7 - k.s) / 3, 0, 1) : 1; c.globalAlpha = fade; poly(c, [P(x0 - 0.04, y0 - 0.04), P(x1 + 0.08, y0 - 0.04), P(x1 + 0.08, y1 + 0.08), P(x0 - 0.04, y1 + 0.08)], 'rgba(0,0,0,.28)');
          const wheel = (x, y) => { const [u, v] = P(x, y, 0.13 + z); oval(c, u, v, U() * 0.16, U() * 0.18, '#20202c'); oval(c, u, v, U() * 0.07, U() * 0.08, '#c8ccd8'); }; cube(x0, y0, x1, y1, 0.12 + z, 0.42 + z, k.f); const m = 0.26, lx = x1 - x0, ly = y1 - y0; if (dx) { wheel(x0 + lx * 0.2, y1); wheel(x0 + lx * 0.8, y1); } else { wheel(x1, y0 + ly * 0.2); wheel(x1, y0 + ly * 0.8); }
          const cx0 = dx ? x0 + lx * (dx > 0 ? 0.16 : 0.34) : x0 + 0.09, cx1 = dx ? x0 + lx * (dx > 0 ? 0.66 : 0.84) : x1 - 0.09, cy0 = dy ? y0 + ly * (dy > 0 ? 0.16 : 0.34) : y0 + 0.09, cy1 = dy ? y0 + ly * (dy > 0 ? 0.66 : 0.84) : y1 - 0.09; cube(cx0, cy0, cx1, cy1, 0.42 + z, 0.42 + m + z, '#bfe6ff'); poly(c, [P(cx0, cy0, 0.44 + m + z), P(cx1, cy0, 0.44 + m + z), P(cx1, cy1, 0.44 + m + z), P(cx0, cy1, 0.44 + m + z)], shade(k.f, 1.12));
          const ax = (cx0 + cx1) / 2, ay = (cy0 + cy1) / 2, H = 0.46 + m + z, s = 0.26; poly(c, [P(ax + dx * s * 1.3, ay + dy * s * 1.3, H), P(ax - dx * s * 0.5 - dy * s, ay - dy * s * 0.5 + dx * s, H), P(ax - dx * s * 0.1, ay - dy * s * 0.1, H), P(ax - dx * s * 0.5 + dy * s, ay - dy * s * 0.5 - dx * s, H)], '#fff');
          if (k.cop) { const on = floor(a.t / 160) % 2; for (const m2 of [0, 1]) { const [u, v] = P(ax + (dy ? (m2 - 0.5) * 0.4 : 0), ay + (dx ? (m2 - 0.5) * 0.4 : 0), H + 0.12); circle(c, u, v, U() * 0.16, m2 === on ? (m2 ? '#ff3b4e' : '#2f7bff') : '#5d6478'); } }
          if (dx > 0 || dy > 0) for (const t of [0.2, 0.8]) circle(c, ...(dx ? P(x1, y0 + ly * t, 0.3 + z) : P(x0 + lx * t, y1, 0.3 + z)), U() * 0.07, '#fff6c0'); c.globalAlpha = 1;
        }
        if (hurry && cars.includes(hurry.k)) { const [u, v] = P(...center(hurry.k), 1.35), z = U() * (0.62 + 0.06 * sin(a.t / 90)), left = (hurry.end - a.t) / (hurry.end - hurry.from); poly(c, [[u - z * 0.4, v + z * 0.7], [u + z * 0.4, v + z * 0.7], [u, v + z * 1.6]], '#fff'); circle(c, u, v, z, '#fff'); c.strokeStyle = left < 0.35 ? '#ff3b4e' : '#ff9f1a'; c.lineWidth = z * 0.28; c.beginPath(); c.arc(u, v, z * 0.8, -PI / 2, -PI / 2 + TAU * left); c.stroke(); a.text('!', u, v, z * 1.2, '#1b1420'); } fx.draw();
      },
    };
    function ext({ k, p }) { if (k.cop) return extCop([p[0], p[1], D[k.d][0]]); const h = k.n / 2 - 0.09, [dx] = D[k.d], X = dx ? h : 0.36, Y = dx ? 0.36 : h; return { x0: p[0] - X, x1: p[0] + X, y0: p[1] - Y, y1: p[1] + Y }; }
  } };

export const MODERN = [spirale, grat, staub, roehre, kanone, kette, schwinger, tunnel, blick, parken];
