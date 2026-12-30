// Neigungsspiele, immer für eine Person: Man hält das Gerät in der Hand und kippt es. Ohne Sensor zeigt der Finger die Richtung.
import { drawEmil } from './games.js';
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, pick, mix } from './draw.js';

const { atan2, PI, round } = Math, clamp = (v, a, b) => max(a, min(b, v));
const ring = (c, x, y, r, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.stroke(); };
const ball = (c, x, y, r, f, shine = 'rgba(255,255,255,.75)') => { oval(c, x + r * 0.25, y + r * 0.45, r, r * 0.95, 'rgba(0,0,0,.28)'); circle(c, x, y, r, f); circle(c, x - r * 0.32, y - r * 0.36, r * 0.28, shine); };

// Gemeinsamer Rahmen: feste Spielfläche F, auch wenn die Anzeige sich mitten im Spiel dreht, und die Steuerung lean()
const tilted = ({ make, ...game }) => ({ ...game, tilt: true, solo: true, unit: true, most: true, make(a) {
  const F = { w: a.w, h: a.h - a.top }, s = a.tilt; let finger = null, g = null, set = false;
  const at = (p) => { finger = { x: clamp((p.x - a.w / 2) / 34, -1, 1), y: clamp((p.y - a.top - (a.h - a.top) / 2) / 34, -1, 1) }; };
  const lean = () => (s === 'probe' ? g.auto() : s ? s.lean(a.rot) : finger || { x: 0, y: 0 });
  g = make(a, F, lean); const plus = a.ok; a.ok = (x, y, q) => plus(x, y + a.top, q);
  const drop = a.bad; a.bad = (x, y, t) => drop(x, y + a.top, t);
  return {
    down: at, move: at, up() { finger = null; }, auto: () => g.auto(), // auto: spielt von allein, für Vorschaubilder und Tests
    step(dt) { if (!set) { set = true; s?.zero?.(); } g.step(dt / 1000); }, // gerade ist, wie man es beim Start hält
    draw() {
      const { c } = a, k = min(a.w / F.w, (a.h - a.top) / F.h); c.fillStyle = '#1b1420'; c.fillRect(0, 0, a.w, a.h); c.translate(a.w / 2, a.top + (a.h - a.top) / 2); c.scale(k, k); c.translate(-F.w / 2, -F.h / 2); c.beginPath(); c.rect(0, 0, F.w, F.h); c.clip(); c.save(); g.draw(); c.restore();
    },
  };
} });

export const NEIGUNG = [
  { id: 'labyrinth', name: 'Kugellabyrinth', secs: [80, 85, 90, 95, 95], goal: [2, 2, 2, 2, 2], how: 'Kipp das Gerät und roll die Kugel ins grüne Ziel. Pass auf die Löcher auf! Du musst zwei Bretter schaffen.', touch: 'Halte den Finger dorthin, wohin die Kugel rollen soll. Roll sie an den Löchern vorbei ins grüne Ziel.',
    make(a, F, lean) {
      const { c, lv } = a, tall = F.h > F.w, [m, n] = [[4, 3], [6, 4], [7, 5], [8, 5], [9, 6]][lv], X = tall ? n : m, Y = tall ? m : n, S = min((F.w - 5) / X, (F.h - 5) / Y), ox = (F.w - X * S) / 2, oy = (F.h - Y * S) / 2, R = S * 0.19, HOLE = S * 0.24, T = S * 0.06; let walls, holes, goal, start, b, safe, fall = 0, won = 0, way;
      const mid = (k) => ({ x: ox + ((k % X) + 0.5) * S, y: oy + (floor(k / X) + 0.5) * S }), cell = (x, y) => clamp(floor((x - ox) / S), 0, X - 1) + clamp(floor((y - oy) / S), 0, Y - 1) * X, around = (k) => [k % X < X - 1 ? k + 1 : -1, k % X ? k - 1 : -1, k < X * (Y - 1) ? k + X : -1, k - X].filter((v) => v >= 0);
      const key = (p, q) => `${min(p, q)}-${max(p, q)}`;
      const build = () => {
        const open = new Set(), seen = new Set([0]), stack = [0]; while (stack.length) { const k = stack[stack.length - 1], l = around(k).filter((v) => !seen.has(v)); if (!l.length) { stack.pop(); continue; } const v = pick(l); open.add(key(k, v)); seen.add(v); stack.push(v); }
        for (let k = 0; k < X * Y; k++) for (const v of around(k)) if (v > k && random() < [0.55, 0.3, 0.16, 0.12, 0.09][lv]) open.add(key(k, v));
        // Weg vom Ziel zu jedem Feld, das Ziel liegt möglichst weit weg
        const flood = (from) => { const d = { [from]: 0 }, q = [from]; for (const k of q) for (const v of around(k)) if (open.has(key(k, v)) && d[v] === undefined) { d[v] = d[k] + 1; q.push(v); } return d; };
        start = pick([0, X - 1, X * (Y - 1), X * Y - 1]); const d = flood(start); goal = +Object.keys(d).reduce((p, q) => (d[q] > d[p] ? q : p)); way = flood(goal); const path = [start]; while (path[path.length - 1] !== goal) { const k = path[path.length - 1]; path.push(around(k).find((v) => open.has(key(k, v)) && way[v] === way[k] - 1)); }
        walls = [[0, 0, X, 0], [0, Y, X, Y], [0, 0, 0, Y], [X, 0, X, Y]]; for (let k = 0; k < X * Y; k++) { const x = k % X, y = floor(k / X); if (x < X - 1 && !open.has(key(k, k + 1))) walls.push([x + 1, y, x + 1, y + 1]); if (y < Y - 1 && !open.has(key(k, k + X))) walls.push([x, y + 1, x + 1, y + 1]); } walls = walls.map(([p, q, r, s]) => [ox + p * S, oy + q * S, ox + r * S, oy + s * S]);
        holes = []; const off = mix(Object.keys(d).map(Number).filter((k) => !path.includes(k))), on = mix(path.slice(2, -1)); for (const k of off.slice(0, [0, 2, 5, 7, 9][lv])) holes.push({ ...mid(k), k }); for (const k of on.slice(0, [0, 0, 1, 3, 5][lv])) { const p = mid(k); holes.push({ x: p.x + pick([-1, 1]) * S * 0.27, y: p.y + pick([-1, 1]) * S * 0.27, k }); }
        b = { ...mid(start), vx: 0, vy: 0 }; safe = start; fall = 0;
      }; build();
      return {
        auto() { const k = cell(b.x, b.y), next = k === goal ? goal : around(k).find((v) => way[v] === way[k] - 1 && !walls.some(([p, q, r, s]) => { const u = mid(k), w = mid(v); return abs((p + r) / 2 - (u.x + w.x) / 2) + abs((q + s) / 2 - (u.y + w.y) / 2) < 0.1; })) ?? k; const p = mid(next), h = holes.find((o) => o.k === next) || holes.find((o) => o.k === k); if (h) { p.x -= Math.sign(round(h.x - mid(h.k).x)) * S * 0.18; p.y -= Math.sign(round(h.y - mid(h.k).y)) * S * 0.18; } return { x: clamp((p.x - b.x) * 0.09 - b.vx * 0.055, -1, 1), y: clamp((p.y - b.y) * 0.09 - b.vy * 0.055, -1, 1) }; },
        step(q) {
          if (won) { if (a.t > won) { won = 0; build(); } return; } if (fall) { if (a.t > fall) { fall = 0; const p = mid(safe); b = { ...p, vx: 0, vy: 0 }; } return; }
          const l = lean(); for (let i = 0; i < 2; i++) { const t = q / 2; b.vx += l.x * 80 * t; b.vy += l.y * 80 * t; const f = 1 - 0.9 * t; b.vx *= f; b.vy *= f; b.x += b.vx * t; b.y += b.vy * t;
            for (const [p, r, s, u] of walls) { const x = clamp(b.x, min(p, s), max(p, s)), y = clamp(b.y, min(r, u), max(r, u)), dx = b.x - x, dy = b.y - y, d = hypot(dx, dy) || 0.001, over = R + T / 2 - d; if (over > 0) { const nx = dx / d, ny = dy / d; b.x += nx * over; b.y += ny * over; const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= 1.35 * v * nx; b.vy -= 1.35 * v * ny; if (v < -14) a.tone(200); } } } }
          const k = cell(b.x, b.y); if (!holes.some((h) => h.k === k)) safe = k; const h = holes.find((o) => hypot(o.x - b.x, o.y - b.y) < HOLE * 0.8); if (h) { b.x = h.x; b.y = h.y; fall = a.t + 900; a.say('Plumps!'); a.tone(130); return; }
          const g = mid(goal); if (hypot(g.x - b.x, g.y - b.y) < S * 0.27) { a.ok(g.x, g.y); won = a.t + 900; }
        },
        draw() {
          c.fillStyle = '#7a4a20'; c.fillRect(0, 0, F.w, F.h); box(c, ox - 1.5, oy - 1.5, X * S + 3, Y * S + 3, 1.5, '#5a3414'); box(c, ox, oy, X * S, Y * S, 0.5, '#e5bd7d'); for (let k = 0; k < Y * 5; k++) line(c, ox, oy + (k * S) / 5, ox + X * S, oy + (k * S) / 5 + sin(k * 2) * 0.6, 0.25, 'rgba(120,70,20,.22)');
          const g = mid(goal), z = mid(start), w = sin(a.t / 200) * 0.03; circle(c, z.x, z.y, S * 0.3, 'rgba(255,255,255,.35)'); circle(c, g.x, g.y, S * (0.36 + w), 'rgba(55,178,77,.35)'); circle(c, g.x, g.y, S * 0.3, '#37b24d'); circle(c, g.x, g.y, S * 0.21, '#1c5a2a'); for (const h of holes) { circle(c, h.x, h.y, HOLE * 1.14, '#b88847'); circle(c, h.x, h.y, HOLE, '#1b1420'); }
          for (const [p, r, s, u] of walls) { c.lineCap = 'round'; line(c, p + T * 0.4, r + T * 0.8, s + T * 0.4, u + T * 0.8, T, 'rgba(60,30,5,.35)'); } for (const [p, r, s, u] of walls) { line(c, p, r, s, u, T, '#8a4f1d'); line(c, p, r - T * 0.18, s, u - T * 0.18, T * 0.35, '#c07f3c'); } c.lineCap = 'butt';
          const q = fall ? max(0, 1 - (900 - (fall - a.t)) / 350) : 1; if (q > 0) ball(c, b.x, b.y, R * q, '#c9d3de', '#fff');
        },
      };
    } },

  { id: 'ringflug', name: 'Ringflieger', secs: [55, 52, 50, 48, 48], goal: [7, 10, 12, 13, 13], how: 'Kipp das Gerät, um das Flugzeug zu lenken: links, rechts, hoch und runter. Flieg durch alle goldenen Ringe!', touch: 'Halte den Finger dorthin, wohin das Flugzeug fliegen soll. Flieg durch alle goldenen Ringe!',
    make(a, F, lean) {
      const { c, lv } = a, cx = F.w / 2, cy = F.h * 0.46, RX = F.w * 0.36, RY = F.h * 0.33, p = { x: 0, y: 0, vx: 0, vy: 0, roll: 0 }, WIDE = [0.42, 0.34, 0.28, 0.25, 0.223][lv], SPEED = [0.3, 0.36, 0.42, 0.47, 0.52][lv], list = [], cloud = Array.from({ length: 16 }, () => ({ x: rnd(-3, 3), y: rnd(-1.6, 1.8), z: random() })); let next = 0, last = { x: 0, y: 0 };
      const show = (o, z) => { const k = 0.16 / (z + 0.16); return { x: cx + (o.x - p.x * 0.35) * RX * k * 1.25, y: cy + (o.y - p.y * 0.35) * RY * k * 1.25, k }; };
      return {
        auto() { const o = list.find((v) => !v.done) || last; return { x: clamp((o.x - p.x) * 4 - p.vx * 0.8, -1, 1), y: clamp((o.y - p.y) * 4 - p.vy * 0.8, -1, 1) }; },
        step(q) {
          const l = lean(); p.vx += (l.x * 2.1 - p.vx) * min(1, 5 * q); p.vy += (l.y * 2.1 - p.vy) * min(1, 5 * q); p.x = clamp(p.x + p.vx * q, -1.1, 1.1); p.y = clamp(p.y + p.vy * q, -1.1, 1.1); p.roll += (l.x * 0.7 - p.roll) * min(1, 8 * q);
          if (a.t > next) { const reach = [0.7, 0.95, 1.2, 1.4, 1.6][lv]; last = { x: clamp(last.x + rnd(-reach, reach), -0.95, 0.95), y: clamp(last.y + rnd(-reach, reach), -0.9, 0.9), z: 1, spin: rnd(0, 6) }; list.push(last); next = a.t + [2600, 2150, 1850, 1650, 1472][lv]; }
          for (const o of list) { o.z -= SPEED * q; if (!o.done && o.z <= 0) { o.done = a.t; o.hit = hypot(o.x - p.x, (o.y - p.y) * 0.9) < WIDE + 0.06; const s = show(o, 0); if (o.hit) a.ok(s.x, s.y); else { a.say('Vorbei'); a.tone(200); } } } while (list.length && list[0].done && a.t - list[0].done > 400) list.shift(); for (const k of cloud) { k.z -= SPEED * 0.8 * q; if (k.z < -0.05) Object.assign(k, { z: 1, x: rnd(-3, 3), y: rnd(-1.6, 1.8) }); }
        },
        draw() {
          const hy = cy - p.y * 7; c.save(); c.translate(cx, hy); c.rotate(-p.roll * 0.22); c.translate(-cx, -hy); c.fillStyle = '#7cc4ee'; c.fillRect(-F.w, -F.h, F.w * 3, F.h + hy); c.fillStyle = '#2b86a3'; c.fillRect(-F.w, hy, F.w * 3, F.h * 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-F.w, hy - 1.2, F.w * 3, 1.2); for (let k = 0; k < 9; k++) { const z = ((k / 9 + a.t / 4200) % 1) ** 2; oval(c, cx + sin(k * 9) * F.w * 0.5 * (0.2 + z), hy + z * F.h * 0.6, 3 + z * 14, 0.3 + z * 0.8, 'rgba(255,255,255,.25)'); }
          for (const o of [...cloud].sort((u, v) => v.z - u.z)) { const s = show(o, max(0, o.z)); if (s.y > hy) continue; c.globalAlpha = clamp((1 - o.z) * 3, 0, 0.8); for (const [x, y, r] of [[-1, 0, 1], [0, -0.5, 1.3], [1.1, 0, 1]]) circle(c, s.x + x * 14 * s.k, s.y + y * 14 * s.k, r * 13 * s.k, '#fff'); c.globalAlpha = 1; }
          for (const o of [...list].reverse()) { const z = o.z, s = show(o, max(-0.045, z)), r = WIDE * RX * 1.3 * s.k; c.globalAlpha = o.done ? clamp(1 - (a.t - o.done) / 350, 0, 1) : clamp((1 - z) * 5, 0, 1); ring(c, s.x, s.y, r, max(0.5, r * 0.22), '#a86c08'); ring(c, s.x, s.y, r, max(0.4, r * 0.15), o.hit ? '#4be07a' : '#ffd23e'); for (let k = 0; k < 8; k++) { const v = (k * TAU) / 8 + a.t / 500; circle(c, s.x + cos(v) * r, s.y + sin(v) * r, r * 0.05, '#fff'); } c.globalAlpha = 1; } c.restore();
          const o = list.find((v) => !v.done), px = cx + p.x * RX * 0.8, py = cy + p.y * RY * 0.8; if (o && lv < 2) { const s = atan2(o.y - p.y, o.x - p.x), d = hypot(o.x - p.x, o.y - p.y); if (d > WIDE) { c.save(); c.translate(px, py); c.rotate(s); poly(c, [[17, 0], [12, -3.4], [12, 3.4]], '#fff'); c.restore(); } }
          c.save(); c.translate(px, py); c.rotate(p.roll); oval(c, 0, 0, 14, 2, '#d8322f'); oval(c, 0, -0.4, 13, 1, '#ff6b5a'); circle(c, 0, 0, 3.6, '#ffd23e'); circle(c, 0, -0.4, 2.6, '#fff1b0'); box(c, -0.7, -6.6, 1.4, 5, 0.6, '#d8322f'); oval(c, 0, -3, 5, 0.8, '#ff6b5a'); for (const k of [-1, 1]) { circle(c, k * 8, 1.4, 1, '#1b1420'); circle(c, k * 13.2, 0, 0.8, k < 0 ? '#ff3b30' : '#4be07a'); } c.restore();
        },
      };
    } },

  { id: 'abfahrt', name: 'Skiabfahrt', secs: [55, 52, 50, 48, 48], goal: [14, 20, 26, 30, 30], how: 'Kipp nach links und rechts, um zu lenken. Kippst du zu dir hin, fährst du schneller. Fahr zwischen den Fahnen durch und weich den Bäumen aus!', touch: 'Halte den Finger links oder rechts, um zu lenken, und unten für mehr Tempo. Fahr zwischen den Fahnen durch!',
    make(a, F, lean) {
      const { c, lv } = a, p = { x: F.w / 2, v: 20, vx: 0, down: 0 }, sy = F.h * 0.27, GAP = [30, 25, 21, 19, 17][lv], STEP = [42, 40, 38, 38, 38][lv], gates = [], trees = [], track = []; let y = 0, mid = F.w / 2, no = 0;
      const more = () => { while (gates.length < 5) { mid = clamp(mid + rnd(-1, 1) * [20, 30, 38, 42, 46][lv], GAP / 2 + 9, F.w - GAP / 2 - 9); const gy = 45 + no * STEP; gates.push({ x: mid, y: gy, red: no % 2 }); const n = [0, 1, 2, 3, 4][lv]; for (let k = 0; k < n + 2; k++) { const x = k < 2 ? (k ? F.w - rnd(0, 5) : rnd(0, 5)) : rnd(8, F.w - 8), ty = gy + rnd(0.3, 0.7) * STEP; if (k < 2 || abs(x - mid) > GAP * 0.62) trees.push({ x, y: ty, r: rnd(3.6, 5), edge: k < 2 }); } no++; } }; more();
      return {
        auto() { const o = gates.find((g) => !g.done), dy = o.y - y, t = trees.find((k) => !k.edge && k.y > y - 2 && k.y - y < 20 && abs(k.x - p.x) < k.r + 5); let goal = o.x; if (t) goal = t.x + (p.x < t.x ? -1 : 1) * (t.r + 8); return { x: clamp((goal - p.x) * 0.09 - p.vx * 0.03, -1, 1), y: dy > 25 ? 0.5 : 0.1 }; },
        step(q) {
          if (a.t < p.down) return; const l = lean(); p.v += ([25, 30, 35, 38, 41][lv] * (1 + l.y * 0.45) - p.v) * min(1, 1.6 * q); p.vx += (l.x * 58 - p.vx) * min(1, 4.5 * q); p.x = clamp(p.x + p.vx * q, 3, F.w - 3); y += p.v * q; track.push([p.x, y]); if (track.length > 90) track.shift();
          for (const g of gates) if (!g.done && y >= g.y) { g.done = true; g.hit = abs(p.x - g.x) < GAP / 2; if (g.hit) a.ok(p.x, sy); else { a.say('Vorbei'); a.tone(200); } } for (const t of trees) if (!t.hit && hypot(t.x - p.x, t.y - y) < t.r * 0.62 + 1.4) { t.hit = true; p.down = a.t + [600, 800, 1000, 1200, 1400][lv]; p.v = 5; p.vx = 0; a.say('Autsch!'); a.tone(130); } if (gates[0].y < y - sy - 8) gates.shift(); while (trees[0]?.y < y - sy - 10) trees.shift(); more();
        },
        draw() {
          c.fillStyle = '#eef7fd'; c.fillRect(0, 0, F.w, F.h); const Y = (v) => v - y + sy; for (let k = 0; k < 26; k++) { const yy = ((((k * 37.7 - y) % (F.h + 20)) + F.h + 20) % (F.h + 20)) - 10; oval(c, (k * 53.3) % F.w, yy, 7, 1.1, 'rgba(130,180,215,.28)'); }
          for (const d of [-0.9, 0.9]) { c.strokeStyle = 'rgba(110,160,200,.6)'; c.lineWidth = 0.7; c.beginPath(); track.forEach(([x, v], i) => c[i ? 'lineTo' : 'moveTo'](x + d, Y(v))); c.stroke(); }
          for (const g of gates) { const f = g.done ? (g.hit ? '#37b24d' : '#9aa4ae') : g.red ? '#e2473a' : '#1d5fbf', yy = Y(g.y); c.setLineDash([2, 2]); line(c, g.x - GAP / 2, yy, g.x + GAP / 2, yy, 0.5, f); c.setLineDash([]); for (const k of [-1, 1]) { const x = g.x + (k * GAP) / 2; oval(c, x + 1, yy + 0.4, 1.6, 0.6, 'rgba(40,80,120,.25)'); line(c, x, yy, x, yy - 9, 0.9, '#4b3a55'); poly(c, [[x, yy - 9], [x + k * 6.5, yy - 7 + sin(a.t / 120) * 0.5], [x, yy - 4.6]], f); } }
          const me = () => { const l = clamp(p.vx / 58, -1, 1), dn = a.t < p.down; c.save(); c.translate(p.x, sy); c.rotate(dn ? sin(a.t / 60) * 0.7 : -l * 0.5); oval(c, 0.6, 1, 3.6, 4.2, 'rgba(40,80,120,.25)'); for (const k of [-1.2, 1.2]) box(c, k - 0.5, -4.5, 1, 10, 0.5, '#e2473a'); oval(c, 0, 0, 3.1, 3, a.neon); circle(c, 0, -1.6, 2.4, '#ffd9b8'); box(c, -2.5, -4, 5, 2.2, 1.1, '#1d5fbf'); circle(c, 0, -4.2, 0.9, '#fff'); for (const k of [-1, 1]) line(c, k * 2.8, 0.4, k * 4.6, 4.4, 0.5, '#4b3a55'); c.restore(); }; let done = false;
          for (const t of trees) { const yy = Y(t.y); if (!done && yy > sy) { me(); done = true; } oval(c, t.x + 1.4, yy + 0.6, t.r, t.r * 0.4, 'rgba(40,80,120,.25)'); box(c, t.x - 0.8, yy - 2, 1.6, 3, 0.3, '#6b4423'); for (let k = 0; k < 3; k++) poly(c, [[t.x, yy - t.r * (1.6 + k * 0.55)], [t.x - t.r * (1 - k * 0.24), yy - 1 - k * t.r * 0.6], [t.x + t.r * (1 - k * 0.24), yy - 1 - k * t.r * 0.6]], ['#1f6a3a', '#2a834a', '#e8f5f0'][k]); } if (!done) me();
        },
      };
    } },

  { id: 'tablett', name: 'Volles Tablett', secs: [60, 60, 60, 60, 60], goal: [7, 9, 11, 13, 13], how: 'Halte das Tablett gerade, damit keine Orange herunterrollt. Emil läuft damit durchs Schaukelschiff! Bei jedem Gast gibt es einen Punkt.', touch: 'Halte den Finger dorthin, wohin das Tablett kippen soll, damit keine Orange herunterrollt. Bei jedem Gast gibt es einen Punkt.',
    make(a, F, lean) {
      const { c, lv } = a, N = [1, 2, 3, 4, 5][lv], P = min(F.w, F.h) * [0.44, 0.42, 0.4, 0.38, 0.361][lv], r = [5.4, 4.8, 4.4, 4.2, 4.01][lv], cx = F.w / 2, cy = F.h / 2, list = [], TIME = [4000, 3700, 3500, 3300, 3111][lv], sway = { x: 0, y: 0 }, turn = rnd(0, TAU), HOLD = [0.6, 0.45, 0.32, 0.22, 0.151][lv]; /* Das Tablett ist leicht gewölbt */  let walk = 0;
      const put = (o) => Object.assign(o, { x: rnd(-6, 6) * N * 0.5, y: rnd(-6, 6) * N * 0.5, vx: 0, vy: 0, off: 0 }); for (let i = 0; i < N; i++) list.push(put({}));
      return {
        auto() { let x = 0, y = 0; for (const o of list) if (!o.off) { x -= o.x * 0.05 + o.vx * 0.05; y -= o.y * 0.05 + o.vy * 0.05; } return { x: clamp(x / N - sway.x, -1, 1), y: clamp(y / N - sway.y, -1, 1) }; },
        step(q) {
          const l = lean(), power = [0.2, 0.26, 0.31, 0.36, 0.41][lv] * min(1, 0.6 + a.t / 30000), g = a.t / 1000; sway.x = (sin(g * 1.1 + turn) + sin(g * 1.9) * 0.6) * power; sway.y = (cos(g * 0.9 + turn) + sin(g * 1.6 + 2) * 0.6) * power;
          for (const o of list) { if (o.off) { if (a.t > o.off) put(o); continue; } o.vx += ((l.x + sway.x) * 55 - o.x * HOLD) * q; o.vy += ((l.y + sway.y) * 55 - o.y * HOLD) * q; const f = 1 - 1.5 * q; o.vx *= f; o.vy *= f; o.x += o.vx * q; o.y += o.vy * q; if (hypot(o.x, o.y) > P + r * 0.2) { o.off = a.t + 1300; o.fx = o.x; o.fy = o.y; walk = 0; a.bad(cx + o.x, cy + o.y, 'Heruntergerollt!'); } }
          for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const u = list[i], v = list[j]; if (u.off || v.off) continue; const dx = v.x - u.x, dy = v.y - u.y, d = hypot(dx, dy) || 0.01, o = 2 * r - d; if (o <= 0) continue; const nx = dx / d, ny = dy / d; u.x -= (nx * o) / 2; u.y -= (ny * o) / 2; v.x += (nx * o) / 2; v.y += (ny * o) / 2; const w = (u.vx - v.vx) * nx + (u.vy - v.vy) * ny; if (w > 0) { u.vx -= w * nx * 0.9; u.vy -= w * ny * 0.9; v.vx += w * nx * 0.9; v.vy += w * ny * 0.9; } }
          if (list.every((o) => !o.off)) walk += q * 1000; if (walk > TIME) { walk = 0; a.ok(cx, cy); }
        },
        draw() {
          c.fillStyle = '#8a5a34'; c.fillRect(0, 0, F.w, F.h); const o = (a.t / 60) % 12; for (let k = -1; k < F.w / 12 + 1; k++) { c.fillStyle = k % 2 ? '#94633a' : '#83532e'; c.fillRect(k * 12 + sway.x * 14, 0, 12, F.h); for (let j = -1; j < F.h / 12 + 1; j++) line(c, k * 12 + sway.x * 14, j * 24 + o * 2 + (k % 2) * 12, k * 12 + 12 + sway.x * 14, j * 24 + o * 2 + (k % 2) * 12, 0.4, 'rgba(50,25,5,.4)'); }
          circle(c, cx + 2 + sway.x * 9, cy + 4 + sway.y * 9, P + 3, 'rgba(0,0,0,.3)'); circle(c, cx, cy, P + 3, '#8f9aa6'); circle(c, cx, cy, P + 2, '#dfe7ee'); circle(c, cx, cy, P - 1, '#c3ced8'); ring(c, cx, cy, P * 0.72, 0.5, 'rgba(255,255,255,.8)'); ring(c, cx, cy, P * 0.4, 0.5, 'rgba(255,255,255,.8)'); oval(c, cx - P * 0.35, cy - P * 0.5, P * 0.3, P * 0.1, 'rgba(255,255,255,.5)', -0.6);
          for (const e of [[-1, 0.35], [1, 0.35]]) { oval(c, cx + e[0] * (P + 3), cy + P * e[1], 5, 7, '#fff', e[0] * 0.3); } for (const k of list) { const d = k.off ? clamp((k.off - a.t) / 1300, 0, 1) : 1, m = k.off ? 1 + (1 - d) * 0.35 : 1; if (d < 0.4) continue; ball(c, cx + k.x * m, cy + k.y * m, r * d, '#ff8c1a'); circle(c, cx + k.x * m + r * 0.1, cy + k.y * m - r * 0.1, r * 0.12 * d, '#3d7a2a'); }
          const w = clamp(walk / TIME, 0, 1), y = 6; box(c, F.w * 0.2, y - 1.2, F.w * 0.6, 2.4, 1.2, 'rgba(27,20,32,.45)'); box(c, F.w * 0.2, y - 1.2, max(2.4, F.w * 0.6 * w), 2.4, 1.2, '#4be07a'); drawEmil(c, F.w * (0.2 + 0.6 * w), y + 5, 0.11); circle(c, F.w * 0.8 + 3, y, 2.6, '#ffd9b8'); circle(c, F.w * 0.8 + 2.2, y - 0.4, 0.4, '#1b1420'); circle(c, F.w * 0.8 + 3.8, y - 0.4, 0.4, '#1b1420');
        },
      };
    } },

  { id: 'klebekugel', name: 'Klebekugel', secs: [55, 52, 50, 48, 48], goal: [14, 20, 25, 30, 30], how: 'Roll die Klebekugel durchs Kinderzimmer! Alles, was kleiner ist als sie, bleibt kleben und macht sie größer. Vor großen Sachen prallt sie ab.', touch: 'Halte den Finger dorthin, wohin die Klebekugel rollen soll. Alles, was kleiner ist, bleibt kleben und macht sie größer.',
    make(a, F, lean) {
      const { c, lv } = a, W = F.w * 1.6, H = F.h * 1.6, b = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 4.2, a: 0 }, stuck = [], list = [], KIND = [['knopf', 1.4], ['perle', 1.7], ['bonbon', 2.3], ['stein', 3], ['ente', 4.1], ['auto', 5.4], ['baer', 7.2]], COL = ['#e2473a', '#1d5fbf', '#ffd23e', '#37b24d', '#8e6cff', '#ff8c1a', '#ff6fa5']; let shy = 0;
      const add = (k) => { for (let n = 0; n < 40; n++) { const [kind, r] = KIND[k], x = rnd(r + 2, W - r - 2), y = rnd(r + 2, H - r - 2); if (hypot(x - b.x, y - b.y) > b.r + r + 12 && list.every((o) => hypot(o.x - x, o.y - y) > o.r + r + 1)) return list.push({ kind, k, r, x, y, f: pick(COL), t: rnd(0, TAU), at: a.t }); } }; [16, 12, 10, 8, 6, 5, 4].forEach((n, k) => { for (let i = 0; i < n; i++) add(k); });
      const fits = (o) => o.r < b.r * [0.95, 0.85, 0.75, 0.7, 0.653][lv];
      return {
        auto() { let best = null; for (const o of list) if (fits(o)) { const d = hypot(o.x - b.x, o.y - b.y) - b.r; if (!best || d < best.d) best = { d, o }; } const o = best?.o || { x: W / 2, y: H / 2 }; let x = (o.x - b.x) * 0.06 - b.vx * 0.035, y = (o.y - b.y) * 0.06 - b.vy * 0.035; const w = list.find((k) => !fits(k) && hypot(k.x - b.x, k.y - b.y) < b.r + k.r + 3); if (w) { x += (-(w.y - b.y) / (b.r + w.r)) * 0.9; y += ((w.x - b.x) / (b.r + w.r)) * 0.9; } return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }; },
        step(q) {
          const l = lean(); b.vx += l.x * 85 * q; b.vy += l.y * 85 * q; const f = 1 - 1.3 * q; b.vx *= f; b.vy *= f; b.x += b.vx * q; b.y += b.vy * q; b.a += ((b.vx + b.vy) / b.r) * q * 0.6;
          if (b.x < b.r || b.x > W - b.r) { b.x = clamp(b.x, b.r, W - b.r); b.vx *= -0.4; } if (b.y < b.r || b.y > H - b.r) { b.y = clamp(b.y, b.r, H - b.r); b.vy *= -0.4; }
          for (let i = list.length; i--;) { const o = list[i], dx = b.x - o.x, dy = b.y - o.y, d = hypot(dx, dy) || 0.01, over = b.r + o.r * 0.7 - d; if (over <= 0) continue; if (fits(o)) { list.splice(i, 1); b.r = Math.cbrt(b.r ** 3 + o.r ** 3 * 0.55); stuck.push({ ...o, w: atan2(-dy, -dx) - b.a, e: rnd(0.45, 0.95) }); if (stuck.length > 40) stuck.shift(); a.ok(b.x - cam().x, b.y - cam().y); } else { const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x += nx * over; b.y += ny * over; if (v < 0) { b.vx -= 1.6 * v * nx; b.vy -= 1.6 * v * ny; if (a.t > shy) { shy = a.t + 900; a.tone(170); } } } } if (list.length < 50) add(floor(random() * 5));
        },
        draw() {
          const m = cam(); c.translate(-m.x, -m.y); c.fillStyle = '#8fc7b4'; c.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 16) if ((x + y) % 32 === 0) { c.fillStyle = '#86bfab'; c.fillRect(x, y, min(16, W - x), min(16, H - y)); } c.strokeStyle = '#5a8f7d'; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
          for (const o of list) { if (fits(o)) ring(c, o.x, o.y, o.r * 1.25, 0.4, 'rgba(255,255,255,.8)'); oval(c, o.x + 0.4, o.y + o.r * 0.6, o.r, o.r * 0.5, 'rgba(20,60,50,.25)'); toy(c, o.kind, o.x, o.y, o.r, o.f, 0); }
          ball(c, b.x, b.y, b.r, '#ff9fc6'); for (const o of stuck) { const w = o.w + b.a; toy(c, o.kind, b.x + cos(w) * b.r * o.e, b.y + sin(w) * b.r * o.e, min(o.r, b.r * 0.5), o.f, w); } circle(c, b.x - b.r * 0.32, b.y - b.r * 0.36, b.r * 0.2, 'rgba(255,255,255,.5)');
        },
      };
      function cam() { return { x: clamp(b.x - F.w / 2, 0, W - F.w), y: clamp(b.y - F.h / 2, 0, H - F.h) }; }
    } },
].map(tilted);

function toy(c, kind, x, y, r, f, turn) {
  c.save(); c.translate(x, y); c.rotate(turn);
  if (kind === 'knopf') { circle(c, 0, 0, r, f); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) circle(c, u * r * 0.3, v * r * 0.3, r * 0.14, '#1b1420'); }
  else if (kind === 'perle') { circle(c, 0, 0, r, f); circle(c, -r * 0.3, -r * 0.3, r * 0.3, '#fff'); }
  else if (kind === 'bonbon') { for (const k of [-1, 1]) poly(c, [[k * r * 0.5, 0], [k * r * 1.15, -r * 0.5], [k * r * 1.15, r * 0.5]], f); circle(c, 0, 0, r * 0.65, f); line(c, -r * 0.3, -r * 0.4, r * 0.3, r * 0.4, r * 0.2, '#fff'); }
  else if (kind === 'stein') { box(c, -r, -r * 0.65, r * 2, r * 1.3, r * 0.15, f); for (const k of [-0.5, 0.5]) for (const v of [-0.3, 0.3]) circle(c, k * r, v * r, r * 0.2, 'rgba(255,255,255,.45)'); }
  else if (kind === 'ente') { oval(c, 0, r * 0.25, r, r * 0.65, '#ffd23e'); circle(c, r * 0.45, -r * 0.4, r * 0.5, '#ffd23e'); poly(c, [[r * 0.85, -r * 0.55], [r * 1.4, -r * 0.3], [r * 0.85, -r * 0.15]], '#ff7a2c'); circle(c, r * 0.6, -r * 0.5, r * 0.11, '#1b1420'); }
  else if (kind === 'auto') { box(c, -r, -r * 0.5, r * 2, r, r * 0.3, f); box(c, -r * 0.4, -r * 0.38, r * 0.9, r * 0.76, r * 0.15, '#1b2440'); for (const u of [-0.6, 0.6]) for (const v of [-0.55, 0.55]) box(c, u * r - r * 0.2, v * r - r * 0.1, r * 0.4, r * 0.2, r * 0.05, '#1b1420'); }
  else { for (const k of [-1, 1]) circle(c, k * r * 0.62, -r * 0.62, r * 0.32, '#8a5a34'); oval(c, 0, r * 0.35, r * 0.72, r * 0.65, '#8a5a34'); circle(c, 0, -r * 0.25, r * 0.7, '#a87044'); oval(c, 0, -r * 0.02, r * 0.32, r * 0.24, '#e5c39a'); circle(c, 0, -r * 0.1, r * 0.1, '#1b1420'); for (const k of [-1, 1]) circle(c, k * r * 0.27, -r * 0.38, r * 0.08, '#1b1420'); }
  c.restore();
}
