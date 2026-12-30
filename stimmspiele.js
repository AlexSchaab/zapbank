// Zwei Spiele mit der Stimme. a.mic ist das Mikrofon oder null, dann geht alles mit dem Finger.
import { TAU, sin, min, max, abs, hypot, floor, random, circle, oval, box, poly, line, rnd, pick } from './draw.js';
import { drawEmil } from './games.js';

const clamp = (v, a, b) => max(a, min(b, v));
// Lautstärke-Anzeige am Rand
const meter = (a) => { if (!a.mic) return; const { c } = a, h = (a.h - a.top) * 0.5, y = a.top + (a.h - a.top) * 0.25; box(c, 2, y, 3, h, 1.5, 'rgba(255,255,255,.2)'); const k = h * a.mic.level; box(c, 2, y + h - k, 3, k, 1.5, a.mic.level > 0.85 ? '#ff5a4a' : '#ffd23e'); };

// Tonleiter zwischen dem tiefsten und dem höchsten Ton (Halbtöne über dem tiefen A). Bei großem Umfang nur jeder zweite Ton
const NAMES = ['A', '', 'H', 'C', '', 'D', '', 'E', 'F', '', 'G', ''];
export function ladderOf({ lo, hi }) { const l = []; for (let v = Math.ceil(lo); v <= hi; v++) { const name = NAMES[((v % 12) + 12) % 12]; if (name) l.push({ v, name }); } return l.length > 12 ? l.filter((_, i) => i % 2 === 0) : l; }

export const STIMME = [
  { id: 'rufkugel', name: 'Rufkugel', voice: 'words', unit: true, most: true, secs: [48, 42, 38, 34, 34], goal: [8, 12, 16, 20, 25],
    how: 'Ruf laut „links“ oder „rechts“, dann springt die Kugel eine Spur weiter. Weich allen Hindernissen aus!', touch: 'Tipp links oder rechts auf den Bildschirm, dann springt die Kugel eine Spur weiter.',
    make(a) {
      const { c } = a, L = a.lv, GAP = [3000, 2300, 1800, 1400, 1089][L], D = 5; let lane = 1, x = 1, z = 0, made = 0, free = 1, spin = 0, jolt = 0, shout = null; const rows = [];
      const step = (d) => { const n = clamp(lane + d, 0, 2); shout = { s: d < 0 ? 'Links!' : 'Rechts!', at: a.t }; if (n !== lane) lane = n; };
      if (a.mic) a.mic.onWord = (w) => { const s = a.mic.guess?.(w); if (s) step(s === 'links' ? -1 : 1); };
      const add = () => { // der freie Weg ist immer höchstens eine Spur entfernt
        const next = clamp(free + pick(L ? [-1, 0, 1, free ? -1 : 1] : [-1, 1, 0]), 0, 2), other = [0, 1, 2].filter((k) => k !== next), two = random() < [0, 0.45, 0.8, 1, 1][L];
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

  { id: 'schreiflug', name: 'Schreiflug', voice: 'level', unit: true, most: true, secs: [50, 44, 40, 38, 38], goal: [8, 11, 14, 17, 20],
    how: 'Mach einen Ton: Je lauter du bist, desto höher fliegt Emil. Wirst du leiser, sinkt er. Flieg durch alle Lücken!', touch: 'Leg den Finger auf den Bildschirm: Emil fliegt auf die Höhe deines Fingers. Flieg durch alle Lücken!',
    make(a) {
      const { c } = a, L = a.lv, H = a.h - a.top, HOLE = [58, 46, 38, 32, 27][L] / 100, EVERY = [3400, 2800, 2300, 1900, 1570][L], X = a.w * 0.26, V = (a.w * 0.42) / EVERY; let y = 0.85, want = 0.9, next = 1200, mid = 0.7, jolt = 0, roll = 0; const gates = [], puffs = [];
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

  { id: 'tonsprung', name: 'Tonsprung', voice: 'level', unit: true, most: true, secs: [70, 65, 60, 55, 55], goal: [6, 10, 14, 18, 21],
    how: 'Ein leiser Ton lässt Emil laufen, ein lauter lässt ihn springen. Je lauter und länger, desto weiter! Spring über Löcher und Kisten.', touch: 'Leg den Finger auf den Bildschirm: Unten läuft Emil, oben springt er. Je länger du oben bleibst, desto weiter springt er.',
    make(a) {
      const { c } = a, L = a.lv, G = a.top + (a.h - a.top) * 0.74, X = a.w * 0.28, RUN = [26, 30, 34, 38, 42][L], JUMP = 82, FALL = 190; let x = 0, y = 0, vy = 0, air = false, boost = 0, legs = 0, hurt = 0, end = 60, tap = 0, sunk = false, armed = true;
      // Strecke: Boden mit Löchern und Kisten, dazwischen immer Platz zum Laufen
      const things = [], holes = []; const grow = () => { const w = pick([[8, 11], [9, 15], [11, 21], [12, 27], [13, 31]][L].flatMap((v) => [v, v])) + rnd(0, 2); if (random() < 0.6) holes.push({ x: end, w }); else things.push({ x: end, h: rnd(5, [7, 8, 10, 11, 12][L]), w: rnd(6, 9), k: pick([0, 1]) }); end += w + rnd(1, 1.6) * [52, 46, 40, 36, 32][L]; };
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

  { id: 'singvogel', name: 'Singvogel', voice: 'pitch', unit: true, most: true, secs: [50, 50, 48, 46, 46], goal: [22, 34, 46, 56, 64],
    how: 'Sing die Tonleiter: Ein tiefer Ton bringt den Vogel nach unten, ein hoher nach oben. Sammle die Noten ein!', touch: 'Leg den Finger auf den Bildschirm: Der Vogel fliegt auf die Höhe deines Fingers. Sammle die Noten ein!',
    make(a) {
      const { c } = a, L = a.lv, H = a.h - a.top, X = a.w * 0.25, V = [17, 21, 26, 31, 36][L], R = a.mic?.range || { lo: 0, hi: 12 }; let y = 0.5, want = 0.5, sing = 0, wing = 0, next = a.w * 0.6, phase = random() * 6, made = 0, x = 0, dizzy = 0; const notes = [], clouds = [], fx = [];
      const steps = ladderOf(R).map((k) => ({ name: k.name, y: 1 - (k.v - R.lo) / (R.hi - R.lo) })), Y = (v) => a.top + 6 + v * (H - 16), finger = (p) => { want = clamp((p.y - a.top - 6) / (H - 16), 0, 1); sing = a.t; };
      return {
        at: () => y, down: finger, move: finger,
        step(dt) {
          const q = dt / 1000; x += V * q; wing += dt / (a.t - sing < 200 ? 55 : 130);
          if (a.mic) {
            const v = a.mic.tone(); if (v !== null) { sing = a.t; want = clamp(1 - (v - R.lo) / (R.hi - R.lo), 0, 1); } // Der eigene tiefste und höchste Ton aus der Einstellung sind unten und oben. Ohne Ton bleibt der Vogel auf seiner Höhe
          }
          y += clamp(want - y, -1.5 * q, 1.5 * q);
          while (next < x + a.w + 20) { const wave = 0.5 + [0.32, 0.36, 0.4, 0.42, 0.44][L] * sin(phase); notes.push({ x: next, y: wave, k: made % 4 }); if (L > 1 && made % 7 === 5) clouds.push({ x: next + 3, y: wave > 0.5 ? wave - 0.42 : wave + 0.42 }); phase += [0.42, 0.55, 0.7, 0.82, 0.94][L]; next += [16, 15, 14, 14, 14][L]; made++; }
          const reach = [0.15, 0.12, 0.1, 0.09, 0.081][L];
          for (const n of notes) if (!n.got && abs(n.x - x) < 5 && abs(n.y - y) < reach) { n.got = true; fx.push({ x: X, y: Y(n.y), at: a.t }); a.ok(X + 4, Y(n.y) - 6, true); }
          for (const k of clouds) if (!k.hit && abs(k.x - x) < 6 && abs(k.y - y) < 0.12) { k.hit = true; dizzy = a.t + 600; a.bad(X, Y(y) - 8, 'Blitz!'); }
          while (notes.length && notes[0].x < x - a.w * 0.4) notes.shift(); while (clouds.length && clouds[0].x < x - a.w * 0.4) clouds.shift();
        },
        draw() {
          const w = a.w, h = a.h, g = c.createLinearGradient(0, a.top, 0, h); g.addColorStop(0, '#35c2b0'); g.addColorStop(0.65, '#c6f0c0'); g.addColorStop(1, '#fff3c4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
          for (const k of steps) line(c, a.mic ? 9 : 0, Y(k.y), w, Y(k.y), 0.35, 'rgba(27,60,60,.28)');
          for (let i = 0; i < 9; i++) { const s = w / 5, p = ((i * s - x * 0.4) % (s * 9) + s * 9) % (s * 9) - s; box(c, p + s * 0.4, h - 16, 2, 16, 0, '#7a4a20'); circle(c, p + s * 0.4 + 1, h - 18, 8 + (i % 3) * 2, i % 2 ? '#e8739a' : '#f7a3bd'); }
          for (const n of notes) { if (n.got) continue; const p = X + n.x - x, v = Y(n.y) + sin(a.t / 250 + n.x) * 0.6, col = ['#d8322f', '#8e2c86', '#1d5fbf', '#e07a10'][n.k]; oval(c, p, v, 2.5, 1.9, col, -0.35); line(c, p + 2.1, v - 0.6, p + 2.1, v - 8, 0.8, col); line(c, p + 2.1, v - 8, p + 5, v - 6, 1.2, col); }
          for (const k of clouds) { const p = X + k.x - x, v = Y(k.y); oval(c, p, v, 7, 3.6, '#4c4a66'); oval(c, p - 3, v - 2.4, 4, 3, '#5d5b7c'); oval(c, p + 3, v - 2, 3.6, 2.8, '#5d5b7c'); if (floor(a.t / 200) % 3) poly(c, [[p - 1, v + 3], [p + 2, v + 3], [p + 0.5, v + 6], [p + 2.4, v + 6], [p - 1.6, v + 11], [p - 0.4, v + 7.4], [p - 2.2, v + 7.4]], '#ffd23e'); }
          for (const f of fx) { const k = (a.t - f.at) / 400; if (k > 1) continue; c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(f.x, f.y, 3 + k * 9, 0, TAU); c.stroke(); c.globalAlpha = 1; }
          const v = Y(y), up = sin(wing) * 3.5; c.save(); c.translate(X, v); c.rotate(clamp((want - y) * 1.6, -0.5, 0.5) + (a.t < dizzy ? sin(a.t / 40) * 0.4 : 0)); poly(c, [[-6, 0], [-12, -3], [-11, 2.5]], '#c9551f'); oval(c, 0, 0, 7, 5.6, '#ff8a3c'); oval(c, 1, 2, 4.8, 3.2, '#ffe2b8'); oval(c, -1.5, -1 - up * 0.35, 4, 2 + abs(up) * 0.6, '#d9642a', -0.3); circle(c, 3.6, -2, 1.7, '#fff'); circle(c, 4.1, -2, 0.85, '#1b1420');
          const open = a.t - sing < 200 ? 1.6 : 0.3; poly(c, [[6.2, -1.2], [10, -0.4 - open * 0.4], [6.4, 0]], '#ffd23e'); poly(c, [[6.2, 0.2], [9.4, 0.4 + open], [6, 1.4]], '#f0b020'); c.restore();
          if (a.mic) { const on = a.t - sing < 200, near = steps.reduce((p, k) => (abs(k.y - want) < abs(p.y - want) ? k : p)), size = min(5, (H - 16) / steps.length * 0.8); box(c, 0, a.top, 9, H, 0, 'rgba(27,20,32,.55)'); for (const k of steps) { if (on && k === near) box(c, 0.5, Y(k.y) - size * 0.6, 8, size * 1.2, 1.2, '#ffd23e'); a.text(k.name, 4.5, Y(k.y), size, on && k === near ? '#1b1420' : '#fff'); } }
        },
      };
    } },

  { id: 'pusteparty', name: 'Pusteparty', voice: 'level', unit: true, most: true, secs: [50, 48, 46, 44, 44], goal: [9, 13, 17, 21, 21],
    how: 'Emil hat Geburtstag! Puste die Kerzen aus, wenn der Pfeil auf sie zeigt. Kräftig pusten löscht auch die Nachbarn.', touch: 'Emil hat Geburtstag! Tippe, wenn der Pfeil auf eine brennende Kerze zeigt.',
    make(a) {
      const { c } = a, L = a.lv, N = [4, 5, 6, 7, 8][L], SWING = [2600, 2100, 1750, 1500, 1286][L]; let list = [], aim = 0, sway = 0, ready = true, puff = 0, power = 0, fresh = 0, cake = 0, joy = 0, breath = 0; const smoke = [];
      // Kerzen: normal, Zauberkerze (geht einmal wieder an), Wunderkerze (nicht auspusten!)
      const bake = () => { const kinds = Array(N).fill('normal'); if (L > 0) kinds[floor(random() * N)] = 'zauber'; if (L > 1) { let k; do k = floor(random() * N); while (kinds[k] !== 'normal'); kinds[k] = 'wunder'; } list = kinds.map((kind, i) => ({ kind, lit: true, back: 0, hue: ['#4aa3ff', '#e05cff', '#4be07a', '#ffa23e'][(i + cake) % 4] })); fresh = a.t; cake++; };
      bake(); const cx = (i) => a.w / 2 + ((i + 0.5) / N - 0.5) * min(a.w * 0.8, 110), base = () => a.top + (a.h - a.top) * 0.64;
      const blow = (s) => {
        if (a.t < breath) return; let hit = false;
        puff = a.t; power = s; const wide = s > 0.8 ? 1.25 : 0.62;
        list.forEach((k, i) => { if (!k.lit || abs(i - aim) > wide) return; const x = cx(i), y = base() - 26; hit = true; k.lit = false; for (let j = 0; j < 4; j++) smoke.push({ x, y, q: 1, v: rnd(-4, 4) }); if (k.kind === 'wunder') { a.bad(x, y - 6, 'Die nicht!'); k.back = a.t + 900; return; } a.ok(x, y - 6); if (k.kind === 'zauber' && !k.used) { k.used = true; k.back = a.t + 2600; } });
        breath = a.t + (hit ? 250 : [500, 800, 1000, 1200, 1400][L]); if (!hit && L > 0) a.say('Luft holen!'); // wer daneben pustet, muss erst Luft holen
      };
      return {
        state: () => ({ list, aim }),
        down() { blow(0.6); },
        step(dt) {
          sway += dt; aim = (N - 1) / 2 + Math.sin((sway / SWING) * Math.PI) * ((N - 1) / 2 + 0.25);
          // Ein Pusten zählt einmal: Kurz sammeln, wie kräftig es wird, dann muss es wieder leiser werden.
          if (a.mic) { const v = a.mic.level; if (ready && v > 0.32) { ready = false; blow(v); } else if (!ready && !puff) ready = v < 0.2; else if (!ready) { if (v > 0.8 && a.t - puff < 260 && power < 0.8) { breath = 0; blow(v); } if (v < 0.2 && a.t - puff > 200) ready = true; } }
          for (const k of list) if (k.back && a.t > k.back) { k.back = 0; k.lit = true; }
          for (let i = smoke.length; i--;) { const s = smoke[i]; s.q -= dt / 900; s.y -= dt / 70; s.x += s.v * dt / 1000; if (s.q <= 0) smoke.splice(i, 1); }
          if (!joy && list.every((k) => k.kind === 'wunder' || (!k.lit && !k.back))) joy = a.t + 900; if (joy && a.t > joy) { joy = 0; bake(); }
        },
        draw() {
          const w = a.w, h = a.h, b = base(), W = min(a.w * 0.9, 124), l = w / 2 - W / 2; const g = c.createRadialGradient(w / 2, b - 25, 5, w / 2, b, max(w, h) * 0.75), lit = list.filter((k) => k.lit).length / N; g.addColorStop(0, `rgb(${120 + 110 * lit},${60 + 70 * lit},${90 + 10 * lit})`); g.addColorStop(1, '#2a1240'); c.fillStyle = g; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 9; i++) { const p = (w / 8) * i, d = a.top - 2 + sin((i / 8) * Math.PI) * 3; poly(c, [[p - 4, d], [p + 4, d], [p, d + 6]], ['#e2473a', '#ffd23e', '#4aa3ff', '#4be07a'][i % 4]); }
          const drop = min(1, (a.t - fresh) / 350), off = cake > 1 ? (1 - drop) * -w : 0; c.save(); c.translate(off, 0);
          oval(c, w / 2, b + 27, W * 0.56, 5, '#d9d0de'); box(c, l, b + 4, W, 22, 4, '#f7a3bd'); box(c, l, b + 13, W, 4, 0, '#fff'); box(c, l, b - 2, W, 9, 4.5, '#fff6e0'); for (let i = 0; i < 11; i++) circle(c, l + 5 + (i * (W - 10)) / 10, b + 7 + (i % 2) * 2, 3.2, '#fff6e0'); for (let i = 0; i < 9; i++) circle(c, l + 9 + (i * (W - 18)) / 8, b + 21, 1.6, ['#e2473a', '#4aa3ff', '#ffd23e'][i % 3]);
          list.forEach((k, i) => {
            const x = cx(i), y = b - 20; if (k.kind === 'wunder') { line(c, x, b, x, y + 3, 0.9, '#9a93a8'); if (k.lit) for (let j = 0; j < 9; j++) { const w2 = j * 0.7 + a.t / 90, r = 3 + ((j * 7 + floor(a.t / 60)) % 5); line(c, x, y, x + Math.cos(w2) * r, y + sin(w2) * r, 0.5, j % 2 ? '#fff' : '#ffd23e'); } return; }
            box(c, x - 2, y, 4, 20, 1.2, k.hue); for (let j = 0; j < 3; j++) line(c, x - 1.8, y + 6 + j * 5, x + 1.8, y + 3.5 + j * 5, 1, 'rgba(255,255,255,.75)'); line(c, x, y, x, y - 2.4, 0.6, '#3b2a30');
            if (k.lit) { const f = sin(a.t / 70 + i * 2) * 0.7 + (a.t - puff < 250 ? (i - aim) * 1.5 : 0); c.globalAlpha = 0.25; circle(c, x + f * 0.4, y - 6, 7.5, '#ffd23e'); c.globalAlpha = 1; poly(c, [[x - 2.3, y - 4.4], [x + f, y - 12], [x + 2.3, y - 4.4]], '#ff8a2c'); circle(c, x, y - 4.4, 2.3, '#ff8a2c'); circle(c, x, y - 4, 1.2, '#fff3a8'); } else if (k.back && k.back - a.t < 1000 && floor(a.t / 90) % 2) circle(c, x, y - 2.6, 1, '#ffb03c');
          }); c.restore();
          drawEmil(c, w * 0.1, h - 2, 0.2, 0, false); poly(c, [[w * 0.1 - 1, h - 20], [w * 0.1 + 7, h - 20], [w * 0.1 + 3.4, h - 31]], '#e05cff');
          for (const s of smoke) { c.globalAlpha = s.q * 0.5; circle(c, s.x, s.y, 3.6 - s.q * 2, '#fff'); } c.globalAlpha = 1;
          const ax = a.w / 2 + ((aim + 0.5) / N - 0.5) * min(a.w * 0.8, 110), ay = b - 38; box(c, ax - 2.6, ay - 13.8, 5.2, 8, 1.5, '#1b1420'); poly(c, [[ax - 7, ay - 8], [ax + 7, ay - 8], [ax, ay + 1.6]], '#1b1420'); poly(c, [[ax - 5, ay - 7], [ax + 5, ay - 7], [ax, ay]], '#ffd23e'); box(c, ax - 1.6, ay - 13, 3.2, 7, 1, '#ffd23e');
          if (a.t - puff < 350) { const k = (a.t - puff) / 350; c.globalAlpha = 1 - k; for (const o of [-3, 0, 3]) line(c, ax + o * (1 + k), ay + 2 + k * 6, ax + o * (1 + k * 2), ay + 7 + k * 10, 0.9 + power, '#fff'); c.globalAlpha = 1; } meter(a);
        },
      };
    } },
];
