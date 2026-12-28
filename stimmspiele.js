// Zwei Spiele mit der Stimme. a.mic ist das Mikrofon oder null, dann geht alles mit dem Finger.
import { TAU, sin, min, max, abs, hypot, floor, random, circle, oval, box, poly, line, rnd, pick } from './draw.js';
import { drawEmil } from './games.js';

const clamp = (v, a, b) => max(a, min(b, v));
// Lautstärke-Anzeige am Rand
const meter = (a) => { if (!a.mic) return; const { c } = a, h = (a.h - a.top) * 0.5, y = a.top + (a.h - a.top) * 0.25; box(c, 2, y, 3, h, 1.5, 'rgba(255,255,255,.2)'); const k = h * a.mic.level; box(c, 2, y + h - k, 3, k, 1.5, a.mic.level > 0.85 ? '#ff5a4a' : '#ffd23e'); };

export const STIMME = [
  { id: 'rufkugel', name: 'Rufkugel', voice: 'words', unit: true, most: true, secs: [48, 42, 38, 34], goal: [8, 12, 16, 20],
    how: 'Ruf laut „links“ oder „rechts“, dann springt die Kugel eine Spur weiter. Weich allen Hindernissen aus!', touch: 'Tipp links oder rechts auf den Bildschirm, dann springt die Kugel eine Spur weiter.',
    make(a) {
      const { c } = a, L = a.lv, GAP = [3000, 2300, 1800, 1400][L], D = 5; let lane = 1, x = 1, z = 0, made = 0, free = 1, spin = 0, jolt = 0, shout = null; const rows = [];
      const step = (d) => { const n = clamp(lane + d, 0, 2); shout = { s: d < 0 ? 'Links!' : 'Rechts!', at: a.t }; if (n !== lane) lane = n; };
      if (a.mic) a.mic.onWord = (w) => { const s = a.mic.guess?.(w); if (s) step(s === 'links' ? -1 : 1); };
      const add = () => { // der freie Weg ist immer höchstens eine Spur entfernt
        const next = clamp(free + pick(L ? [-1, 0, 1, free ? -1 : 1] : [-1, 1, 0]), 0, 2), other = [0, 1, 2].filter((k) => k !== next), two = random() < [0, 0.45, 0.8, 1][L];
        rows.push({ z: (made + 2) * D, block: two ? other : [next !== free ? free : pick(other)], kind: pick([0, 1, 2]) }); free = next; made++;
      };
      const pos = (l, d) => { const q = 3 / (3 + max(-2.2, d)), H = a.h - a.top, bend = sin(z / 14 + d / 9) * 16 * (1 - q); return [a.w / 2 + (l - 1) * min(30, a.w * 0.27) * q + bend, a.top + H * 0.2 + H * 0.62 * q, q]; };
      return {
        down(p) { step(p.x < a.w / 2 ? -1 : 1); },
        step(dt) {
          z += (dt / GAP) * D; spin += dt / 90; x += clamp(lane - x, -dt / 150, dt / 150); while (made * D < z + 30) add();
          for (const r of rows) if (!r.done && z >= r.z - 0.15) { r.done = true; const [px, py] = pos(x, 0); if (r.block.some((k) => abs(k - x) < 0.6)) { jolt = a.t + 500; a.bad(px, py - 12, 'Rums!'); } else a.ok(px, py - 12, true); }
          while (rows.length && rows[0].z < z - 2) rows.shift();
        },
        draw() {
          const w = a.w, h = a.h, g = c.createLinearGradient(0, a.top, 0, h); g.addColorStop(0, '#141034'); g.addColorStop(0.35, '#4a1f6e'); g.addColorStop(1, '#120c26'); c.fillStyle = g; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 40; i++) circle(c, (i * 37.7) % w, a.top + ((i * 13.9) % ((h - a.top) * 0.25)), 0.3 + (i % 3) * 0.15, '#ffe9c9');
          for (let d = 26; d > -1.9; d -= 1) { const u = d - (z % 1), p = pos(-0.6, u), q = pos(2.6, u), r = pos(2.6, u - 1), s = pos(-0.6, u - 1), n = floor(u + z + 0.5); poly(c, [p, q, r, s], n % 2 ? '#3a2f63' : '#33295a'); line(c, p[0], p[1], s[0], s[1], 0.9 * p[2], a.neon); line(c, q[0], q[1], r[0], r[1], 0.9 * p[2], a.neon); if (n % 3 === 0) for (const l of [0.5, 1.5]) { const [x1, y1] = pos(l, u), [x2, y2] = pos(l, u - 0.6); line(c, x1, y1, x2, y2, 0.7 * p[2], 'rgba(255,255,255,.5)'); } }
          const ball = () => {
            const [bx, by] = pos(x, 0), wob = a.t < jolt ? sin(a.t / 25) * 1.5 : 0, r = 7.5; oval(c, bx, by + 1, r, 2, 'rgba(0,0,0,.4)'); const y = by - r + wob * 0.4; circle(c, bx + wob, y, r, a.neon); c.save(); c.beginPath(); c.arc(bx + wob, y, r, 0, TAU); c.clip();
            for (let i = -1; i < 3; i++) { const k = ((spin * 2.2 + i * 6) % 18) - 9; oval(c, bx + wob, y + k, r, 1.2, 'rgba(255,255,255,.75)'); } circle(c, bx - 2.5, y - 3, 2, 'rgba(255,255,255,.7)'); c.restore();
          };
          let shown = false;
          for (let i = rows.length; i--;) {
            const r = rows[i], d = r.z - z; if (d > 25) continue; if (d < 0 && !shown) { ball(); shown = true; }
            for (const k of r.block) { const [px, py, q] = pos(k, d), s = 9 * q; if (r.kind === 0) { box(c, px - s, py - s * 1.3, s * 2, s * 1.4, s * 0.15, '#c4473a'); for (const v of [0.35, 0.8]) c.fillStyle = '#fff', c.fillRect(px - s, py - s * 1.3 + s * v, s * 2, s * 0.18); } else if (r.kind === 1) { poly(c, [[px - s * 0.8, py], [px, py - s * 1.8], [px + s * 0.8, py]], '#ff9a3c'); poly(c, [[px - s * 0.5, py - s * 0.65], [px - s * 0.3, py - s * 1.1], [px + s * 0.3, py - s * 1.1], [px + s * 0.5, py - s * 0.65]], '#fff'); } else { circle(c, px, py - s * 0.8, s * 0.9, '#7f7691'); circle(c, px - s * 0.3, py - s * 1.1, s * 0.25, '#a69dba'); circle(c, px + s * 0.35, py - s * 0.6, s * 0.18, '#5e566e'); } }
          }
          if (!shown) ball();
          if (shout && a.t - shout.at < 600) { c.globalAlpha = 1 - (a.t - shout.at) / 600; a.text(shout.s, w * (shout.s === 'Links!' ? 0.24 : 0.76), a.top + 14, 9, '#ffd23e'); c.globalAlpha = 1; } meter(a);
        },
      };
    } },

  { id: 'schreiflug', name: 'Schreiflug', voice: 'level', unit: true, most: true, secs: [50, 44, 40, 38], goal: [8, 11, 14, 17],
    how: 'Mach einen Ton: Je lauter du bist, desto höher fliegt Emil. Wirst du leiser, sinkt er. Flieg durch alle Lücken!', touch: 'Leg den Finger auf den Bildschirm: Emil fliegt auf die Höhe deines Fingers. Flieg durch alle Lücken!',
    make(a) {
      const { c } = a, L = a.lv, H = a.h - a.top, HOLE = [58, 46, 38, 32][L] / 100, EVERY = [3400, 2800, 2300, 1900][L], X = a.w * 0.26, V = (a.w * 0.42) / EVERY; let y = 0.85, want = 0.9, next = 1200, mid = 0.7, jolt = 0, roll = 0; const gates = [], puffs = [];
      const Y = (v) => a.top + v * H, finger = (p) => { want = clamp((p.y - a.top) / H, 0.06, 0.92); };
      return {
        down: finger, move: finger,
        step(dt) {
          roll += dt; if (a.mic) want = 0.92 - a.mic.level * 0.86; const v = clamp(want - y, -0.0013 * dt, 0.0009 * dt); y += v; if (v < -0.0003 * dt && random() < 0.4) puffs.push({ x: X - 6, y: Y(y) + 6, q: 1 });
          if (a.t > next) { const lo = HOLE / 2 + 0.04, hi = 0.96 - HOLE / 2; mid = L ? clamp(mid + rnd(-0.42, 0.42), lo, hi) : mid > 0.5 ? 0.33 : 0.67; gates.push({ x: a.w + 10, m: mid, hue: pick(['#4be07a', '#ffa23e', '#e05cff', '#4aa3ff']) }); next = a.t + EVERY; }
          for (const g of gates) { g.x -= V * dt; if (!g.done && g.x < X) { g.done = true; if (abs(y - g.m) < HOLE / 2) a.ok(X, Y(y) - 10, true); else { jolt = a.t + 500; a.bad(X, Y(y) - 10, 'Bumm!'); } } } while (gates.length && gates[0].x < -15) gates.shift();
          for (let i = puffs.length; i--;) { const p = puffs[i]; p.q -= dt / 500; p.y += dt / 60; if (p.q <= 0) puffs.splice(i, 1); }
        },
        draw() {
          const w = a.w, h = a.h, g = c.createLinearGradient(0, a.top, 0, h); g.addColorStop(0, '#2a6fb8'); g.addColorStop(0.7, '#8fd0f0'); g.addColorStop(1, '#ffe2a8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 7; i++) { const x = ((i * 53 - roll * 0.006 * (1 + (i % 3))) % (w + 40) + w + 40) % (w + 40) - 20, k = a.top + H * (0.1 + ((i * 0.31) % 0.6)); c.globalAlpha = 0.6; oval(c, x, k, 11, 4, '#fff'); oval(c, x + 5, k - 3, 7, 4, '#fff'); c.globalAlpha = 1; }
          for (let i = 0; i < 9; i++) { const s = w / 6, x = ((i * s - roll * 0.012) % (s * 9) + s * 9) % (s * 9) - s; oval(c, x, h + 2, s * 0.8, 12 + (i % 3) * 5, i % 2 ? '#3f8a55' : '#4d9c62'); }
          for (const o of gates) { const top = Y(o.m - HOLE / 2), low = Y(o.m + HOLE / 2), col = o.done ? 'rgba(27,20,32,.45)' : '#3b2a50'; box(c, o.x - 5, a.top - 4, 10, top - a.top + 4, 3, col); box(c, o.x - 5, low, 10, h - low + 4, 3, col); box(c, o.x - 7, top - 5, 14, 5, 2, o.hue); box(c, o.x - 7, low, 14, 5, 2, o.hue); }
          for (const p of puffs) { c.globalAlpha = p.q * 0.7; circle(c, p.x, p.y, 3.5 - p.q * 1.5, '#fff'); } c.globalAlpha = 1;
          const e = Y(y), wob = a.t < jolt ? sin(a.t / 25) * 2 : sin(a.t / 300) * 0.6; // Emil am Ballon, der mit der Stimme wächst
          const size = 6 + (a.mic ? a.mic.level * 3 : 1.5); line(c, X + wob, e - 1, X + wob, e - 9, 0.5, '#5b3b22'); oval(c, X + wob, e - 9 - size, size, size * 1.15, '#e2473a'); oval(c, X + wob - size * 0.35, e - 10 - size * 1.3, size * 0.22, size * 0.35, 'rgba(255,255,255,.7)'); c.save(); c.translate(X + wob, e + 9); drawEmil(c, 0, 0, 0.105, a.t / 90, a.t < jolt); c.restore();
          if (a.mic && a.t < 3500) a.text('Laut = hoch, leise = tief', w / 2, a.top + 9, 7, '#1b1420'); meter(a);
        },
      };
    } },

  { id: 'tonsprung', name: 'Tonsprung', voice: 'level', unit: true, most: true, secs: [70, 65, 60, 55], goal: [6, 10, 14, 18],
    how: 'Ein leiser Ton lässt Emil laufen, ein lauter lässt ihn springen. Je lauter und länger, desto weiter! Spring über Löcher und Kisten.', touch: 'Leg den Finger auf den Bildschirm: Unten läuft Emil, oben springt er. Je länger du oben bleibst, desto weiter springt er.',
    make(a) {
      const { c } = a, L = a.lv, G = a.top + (a.h - a.top) * 0.74, X = a.w * 0.28, RUN = [26, 30, 34, 38][L], JUMP = 82, FALL = 190; let x = 0, y = 0, vy = 0, air = false, boost = 0, legs = 0, hurt = 0, end = 60, tap = 0, sunk = false, armed = true;
      // Strecke: Boden mit Löchern und Kisten, dazwischen immer Platz zum Laufen
      const things = [], holes = []; const grow = () => { const w = pick([[8, 11], [9, 15], [11, 21], [12, 27]][L].flatMap((v) => [v, v])) + rnd(0, 2); if (random() < 0.6) holes.push({ x: end, w }); else things.push({ x: end, h: rnd(5, [7, 8, 10, 11][L]), w: rnd(6, 9), k: pick([0, 1]) }); end += w + rnd(1, 1.6) * [52, 46, 40, 36][L]; };
      const level = () => (a.mic ? a.mic.level : tap), finger = (p) => { tap = p.y < a.top + (a.h - a.top) * 0.5 ? 0.9 : 0.3; }, hole = (px) => holes.find((o) => px > o.x && px < o.x + o.w);
      return {
        down: finger, move: finger, up() { tap = 0; }, state: () => ({ x, y, holes, things, air, set: (v) => { tap = v; } }),
        step(dt) {
          const q = dt / 1000, v = level(); while (end < x + a.w * 1.5 + 60) grow(); if (a.t < hurt) return;
          if (sunk) { sunk = false; y = 0; vy = 0; air = false; boost = 0; }
          if (v < 0.5) armed = true;
          if (!air && v > 0.55 && armed) { air = true; armed = false; vy = JUMP * 0.62; boost = 420; a.tone(520); }
          if (air) { if (v > 0.45 && boost > 0) { boost -= dt; vy += (150 + 110 * v) * q; } else boost = 0; vy -= FALL * q; y += vy * q; }
          const speed = air ? RUN * 1.25 : v > 0.06 ? RUN * (0.6 + 0.6 * min(1, v * 2)) : 0; x += speed * q; if (!air && speed) legs += dt / 60;
          if (y <= 0 && !hole(x)) { if (y > -4) { if (air) a.tone(200); y = 0; vy = 0; air = false; } }
          if (y <= 0 && hole(x)) { air = true; boost = 0; if (y < -26) { const o = hole(x); hurt = a.t + 900; sunk = true; x = o.x - 14; y = 0; a.bad(X, G - 25, 'Platsch!'); return; } if (y < -3) x = min(x, hole(x) ? hole(x).x + hole(x).w - 1 : x); }
          const t = things.find((o) => !o.hit && x + 3 > o.x && x - 3 < o.x + o.w); if (t && y < t.h - 1) { hurt = a.t + 700; sunk = true; x = t.x - 20; a.bad(X, G - 25, 'Autsch!'); return; }
          for (const o of [...holes, ...things]) if (!o.done && x > o.x + o.w + 3 && !air) { o.done = true; a.ok(X, G - 28, true); }
          for (const l of [holes, things]) while (l.length && l[0].x + l[0].w < x - a.w) l.shift();
        },
        draw() {
          const w = a.w, h = a.h, g = c.createLinearGradient(0, a.top, 0, G); g.addColorStop(0, '#7a3fc0'); g.addColorStop(0.6, '#ff9a6b'); g.addColorStop(1, '#ffe2a8'); c.fillStyle = g; c.fillRect(0, 0, w, h); circle(c, w * 0.78, a.top + 20, 9, '#fff3c4');
          const layer = (k, step, f) => { const o = (x * k) % step; for (let i = -1; i * step < w + step; i++) f(i * step - o, i + floor((x * k) / step)); };
          layer(0.15, 60, (p) => poly(c, [[p - 10, G], [p + 26, G - 38], [p + 62, G]], '#a35aa8')); layer(0.35, 34, (p, i) => { const k = 9 + ((i % 3) + 3) % 3 * 4; box(c, p, G - k * 2, 22, k * 2, 1, '#6d3b80'); for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) box(c, p + 3 + q * 6.5, G - k * 2 + 3 + r * 6, 3, 3.4, 0.4, (i + r * 2 + q) % 3 ? '#8d55a0' : '#ffd98a'); });
          box(c, 0, G, w, h - G, 0, '#8a5230'); box(c, 0, G, w, 5, 0, '#4fae57'); layer(1, 12, (p, i) => { oval(c, p + 3, G + 5, 4, 1.8, '#4fae57'); box(c, p + (i % 2) * 5, G + 12 + ((i % 3) + 3) % 3 * 5, 5, 2, 1, '#74431f'); });
          for (const o of holes) { const p = X + o.x - x; if (p > w || p + o.w < 0) continue; box(c, p, G - 0.5, o.w, h - G + 1, 0, '#1b1435'); for (let i = 0; i < 3; i++) { c.globalAlpha = 0.8 - i * 0.2; box(c, p, h - 9 + i * 3 + sin(a.t / 300 + i) * 0.6, o.w, 3.4, 0, '#3f7fd0'); } c.globalAlpha = 1; }
          for (const o of things) { const p = X + o.x - x; if (p > w || p + o.w < 0) continue; if (o.k) { box(c, p, G - o.h, o.w, o.h, 1, '#c98a45'); c.strokeStyle = '#7a4a20'; c.lineWidth = 0.9; c.strokeRect(p + 0.5, G - o.h + 0.5, o.w - 1, o.h - 1); line(c, p + 1, G - o.h + 1, p + o.w - 1, G - 1, 0.9, '#7a4a20'); } else { box(c, p, G - o.h, o.w, o.h, 1.5, '#5f8f3a'); for (let i = 0; i < 3; i++) poly(c, [[p + (i * o.w) / 3, G - o.h + 1], [p + ((i + 0.5) * o.w) / 3, G - o.h - 2.6], [p + ((i + 1) * o.w) / 3, G - o.h + 1]], '#d8e8a0'); } }
          const wob = a.t < hurt ? sin(a.t / 25) * 1.2 : 0; if (y >= 0) oval(c, X, G + 1, 5, 1.2, 'rgba(0,0,0,.25)'); c.save(); c.translate(X + wob, G - y + 1); if (air) c.rotate(-0.12); drawEmil(c, 0, 0, 0.13, legs, a.t < hurt); c.restore();
          if (a.mic) { const k = (a.h - a.top) * 0.5, m = a.top + (a.h - a.top) * 0.25; line(c, 1, m + k * 0.45, 7, m + k * 0.45, 0.8, '#fff'); } meter(a); if (a.t < 4000) a.text('Leise = laufen, laut = springen', w / 2, a.top + 9, 6.5, '#1b1420');
        },
      };
    } },
];
