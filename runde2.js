// Zehn weitere Spiele für alle am Tisch und zwei mit der Stimme. Aufbau wie in runde.js: ein Knopf pro Person.
import { COLORS } from './bank.js';
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, pick, mix } from './draw.js';

const { atan2, sign, PI, sqrt, round } = Math, clamp = (v, a, b) => max(a, min(b, v));
const ring = (c, x, y, r, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.stroke(); };
const arc = (c, x, y, r, a, b, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(x, y, max(0, r), a, b); c.stroke(); };
const near = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
const wash = (s, a, b) => { const g = s.c.createRadialGradient(s.x, s.y, 5, s.x, s.y, max(s.W, s.H) * 0.7); g.addColorStop(0, a); g.addColorStop(1, b); s.c.fillStyle = g; s.c.fillRect(0, 0, s.W, s.H); };
const at = (s, i, r) => [s.x + cos(s.ang[i]) * r, s.y + sin(s.ang[i]) * r];
const star = (c, x, y, r, f) => poly(c, Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.45 : r, a = (i * TAU) / 10 - PI / 2; return [x + cos(a) * q, y + sin(a) * q]; }), f);
const word = (s, t, x, y, size, f = '#fff', turn = 0) => { const { c } = s; c.save(); c.translate(x, y); c.rotate(turn); c.font = `800 ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
// Eine Zahl in der Mitte, für jeden Platz in seiner Richtung
const forAll = (s, t, r, size, f) => s.pads.forEach((p, i) => { if (s.pads.findIndex((q) => q.side === p.side) < i) return; const same = s.pads.filter((q) => q.side === p.side), [x, y] = same.length > 1 ? [s.x + [0, -r, 0, r][p.side], s.y + [r, 0, -r, 0][p.side]] : at(s, i, r); word(s, t, x, y, size, f, (p.side * TAU) / 4); });
const face = (c, x, y, r, f, dir = 0) => { circle(c, x, y, r, f); for (const q of [-0.5, 0.5]) { circle(c, x + cos(dir + q) * r * 0.55, y + sin(dir + q) * r * 0.55, r * 0.3, '#fff'); circle(c, x + cos(dir + q) * r * 0.65, y + sin(dir + q) * r * 0.65, r * 0.16, '#1b1420'); } };
const lives = (s, list = [5, 4, 3, 3, 3]) => { s.score.forEach((_, i) => { s.score[i] = list[Math.min(s.lv[i], list.length - 1)] - (s.n > 4 ? 1 : 0); }); s.hearts = [...s.score]; };

export const RUNDE2 = [
  { id: 'tau', name: 'Tauziehen', secs: 35, show: (v) => `${max(0, v)} %`, how: 'Tippe so schnell du kannst! Jedes Tippen zieht den goldenen Ring ein Stück zu dir. Wer ihn zuerst bei sich hat, gewinnt.',
    make(s) {
      const { c } = s, last = Array(s.n).fill(-999), next = Array(s.n).fill(0), jerk = Array(s.n).fill(0), GOAL = s.R * 0.74; let x = 0, y = 0, vx = 0, vy = 0;
      return {
        down(i) { if (s.t - last[i] < 85) return; last[i] = s.t; jerk[i] = 1; const v = [4.6, 3.7, 3, 2.7, 2.43][s.lv[i]] * (1 + s.t / 25000); vx += cos(s.ang[i]) * v; vy += sin(s.ang[i]) * v; s.tone(260 + i * 40); },
        bot(i) { if (s.t < next[i]) return false; next[i] = s.t + [250, 200, 165, 145, 127][s.lv[i]] * rnd(0.75, 1.35); return true; },
        step(dt) {
          const q = dt / 1000, f = 0.93 ** (dt / 16); vx *= f; vy *= f; x += vx * q; y += vy * q; const d = hypot(x, y); if (d > GOAL) { x *= GOAL / d; y *= GOAL / d; }
          s.ang.forEach((a, i) => { jerk[i] *= 0.9; s.score[i] = round(((x * cos(a) + y * sin(a)) / GOAL) * 100); }); const w = s.score.findIndex((v) => v >= 94); if (w >= 0) { s.burst(s.x + x, s.y + y, s.neon[w], 50, 60); s.end(); }
        },
        draw() {
          wash(s, '#e9c98b', '#b7803f'); for (let k = 0; k < 40; k++) oval(c, (k * 47.7) % s.W, (k * 33.1) % s.H, 2, 0.7, 'rgba(120,70,20,.16)'); ring(c, s.x, s.y, 6, 0.6, 'rgba(90,50,15,.35)');
          s.ang.forEach((a, i) => { const [px, py] = at(s, i, s.R * 0.98), rx = s.x + x, ry = s.y + y, g = atan2(py - ry, px - rx); arc(c, ...at(s, i, GOAL), 7.5, 0, TAU, 1.2, s.neon[i]); line(c, rx, ry, px, py, 2.4, '#7a4a20'); const l = hypot(px - rx, py - ry); for (let k = (s.t / 90) % 4; k < l; k += 4) line(c, rx + cos(g) * k - sin(g), ry + sin(g) * k + cos(g), rx + cos(g) * (k + 1.4) + sin(g), ry + sin(g) * (k + 1.4) - cos(g), 0.6, '#d9a866'); face(c, px + cos(a) * jerk[i] * 2, py + sin(a) * jerk[i] * 2, 4.6 + jerk[i] * 0.7, s.neon[i], a + PI); });
          ring(c, s.x + x + 0.5, s.y + y + 0.9, 4.6, 2.4, 'rgba(60,30,5,.35)'); ring(c, s.x + x, s.y + y, 4.6, 2.4, '#c98a10'); ring(c, s.x + x, s.y + y, 4.6, 1.3, '#ffd23e');
        },
      };
    } },

  { id: 'angler', name: 'Goldangler', secs: 45, how: 'Dein Haken schwingt hin und her. Tippe, und er schießt los. Hol Gold und Diamanten, alte Stiefel halten dich nur auf.',
    make(s) {
      const { c, F } = s, SWING = [1.1, 1.35, 1.6, 1.8, 2], wits = Array(s.n).fill(0), WORTH = { gold: 1, brocken: 3, stein: 4, stiefel: 0 }, SIZE = { gold: 3, brocken: 5, stein: 2.8, stiefel: 3.6 }, HAUL = { gold: 62, brocken: 24, stein: 58, stiefel: 20 };
      const base = s.pads.map((p) => { const [x, y] = p.edge; return { x: x + [0, 3, 0, -3][p.side], y: y + [-3, 0, 3, 0][p.side], a: atan2(s.y - y, s.x - x) }; }), rod = base.map(() => ({ l: 0, go: 0, ph: rnd(0, TAU), got: null, a: 0 })), items = [];
      const add = () => { const k = pick(['gold', 'gold', 'gold', 'brocken', 'stein', 'stiefel', 'stiefel']); for (let n = 0; n < 30; n++) { const x = rnd(F.x + 9, F.x + F.w - 9), y = rnd(F.y + 9, F.y + F.h - 9); if (hypot(x - s.x, y - s.y) < s.R * 1.05 && items.every((o) => hypot(o.x - x, o.y - y) > 10) && base.every((b) => hypot(b.x - x, b.y - y) > 14)) return items.push({ k, x, y, at: s.t, r: rnd(0, 6) }); } }; for (let n = 0; n < 9; n++) add();
      const tip = (i) => [base[i].x + cos(rod[i].a) * (5 + rod[i].l), base[i].y + sin(rod[i].a) * (5 + rod[i].l)];
      return {
        down(i) { if (!rod[i].go) { rod[i].go = 1; s.tone(420); } },
        bot(i) { if (rod[i].go || s.t < wits[i]) return false; const b = base[i], hit = items.filter((o) => { const d = hypot(o.x - b.x, o.y - b.y); return abs(near(atan2(o.y - b.y, o.x - b.x) - rod[i].a)) * d < SIZE[o.k] * 0.7; }).sort((p, q) => hypot(p.x - b.x, p.y - b.y) - hypot(q.x - b.x, q.y - b.y))[0]; const ok = hit && (hit.k !== 'stiefel' || random() < 0.02); if (ok) wits[i] = s.t + [1900, 1100, 600, 350, 204][s.lv[i]]; return ok; },
        step(dt) {
          const q = dt / 1000; rod.forEach((p, i) => {
            if (!p.go) { p.ph += SWING[s.lv[i]] * q; p.a = base[i].a + sin(p.ph) * 0.95; return; }
            if (p.go === 1) { p.l += 68 * q; const [x, y] = tip(i), o = items.find((k) => hypot(k.x - x, k.y - y) < SIZE[k.k] + [2.8, 2, 1.4, 1.1, 0.86][s.lv[i]]); if (o) { items.splice(items.indexOf(o), 1); p.got = o.k; p.go = 2; s.tone(o.k === 'stiefel' ? 160 : 620); } else if (x < F.x || y < F.y || x > F.x + F.w || y > F.y + F.h) p.go = 2; return; }
            p.l -= (p.got ? HAUL[p.got] : 95) * q; if (p.l > 0) return; p.l = p.go = 0; if (p.got) { const n = WORTH[p.got] * (s.lv[i] === 0 ? 2 : 1); s.score[i] += n; s.note(i, n ? `+${n}` : 'Stiefel!'); if (n) { s.tone(880); s.burst(base[i].x, base[i].y, '#ffd23e', 14, 35); } } p.got = null;
          }); while (items.length < 9) { const n = items.length; add(); if (items.length === n) break; }
        },
        draw() {
          wash(s, '#8a5a3a', '#3b2217'); for (let k = 0; k < 50; k++) circle(c, (k * 59.3) % s.W, (k * 41.7) % s.H, 1 + (k % 4) * 0.6, k % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,220,170,.08)');
          items.forEach((o) => { const z = min(1, (s.t - o.at) / 300 + 0.1); c.save(); c.translate(o.x, o.y); c.scale(z, z); thing(c, o.k, SIZE[o.k], s.t, o.r); c.restore(); });
          rod.forEach((p, i) => { const b = base[i], [x, y] = tip(i); line(c, b.x, b.y, x, y, 0.7, '#e8dcc8'); if (p.got) { c.save(); c.translate(x + cos(p.a) * 2.5, y + sin(p.a) * 2.5); thing(c, p.got, SIZE[p.got], s.t, 0); c.restore(); } for (const q of [-0.9, 0.9]) line(c, x, y, x + cos(p.a + q) * 2.8, y + sin(p.a + q) * 2.8, 1, '#dfe5ee'); face(c, b.x, b.y, 4, s.neon[i], b.a); });
        },
      };
    } },

  { id: 'jaeger', name: 'Sternenjäger', secs: 75, how: 'Dein Raumschiff fliegt und schießt von allein. Halte den Knopf, um dich zu drehen. Triff die anderen und weich aus!',
    make(s) {
      const { c, F } = s, ship = s.ang.map((a) => ({ x: s.x + cos(a) * s.R * 0.75, y: s.y + sin(a) * s.R * 0.75, a: a + PI / 2, turn: false, safe: 1500, gun: rnd(600, 1300) })), shots = []; lives(s, [6, 5, 4, 4]);
      const wrap = (p) => { p.x = F.x + ((p.x - F.x + F.w) % F.w); p.y = F.y + ((p.y - F.y + F.h) % F.h); }, way = (p, o) => { let dx = o.x - p.x, dy = o.y - p.y; if (abs(dx) > F.w / 2) dx -= sign(dx) * F.w; if (abs(dy) > F.h / 2) dy -= sign(dy) * F.h; return [dx, dy]; };
      const foe = (i) => { let best = null; ship.forEach((o, k) => { if (k === i || !s.alive[k]) return; const [dx, dy] = way(ship[i], o), d = hypot(dx, dy); if (!best || d < best.d) best = { d, off: near(atan2(dy, dx) - ship[i].a) }; }); return best; };
      return {
        down(i) { ship[i].turn = true; }, up(i) { ship[i].turn = false; },
        bot(i) { const f = foe(i); return !!f && abs(f.off) > [0.7, 0.45, 0.28, 0.18, 0.116][s.lv[i]]; },
        step(dt) {
          const q = dt / 1000, gone = []; ship.forEach((p, i) => { if (!s.alive[i]) return; if (p.turn) p.a += 2.7 * q; const v = 15 + s.t / 12000; p.x += cos(p.a) * v * q; p.y += sin(p.a) * v * q; wrap(p); if (s.t > p.gun) { p.gun = s.t + 850; const f = foe(i), aim = [0.55, 0.35, 0.18, 0.08, 0.036][s.lv[i]], a = p.a + (f ? clamp(f.off, -aim, aim) * (abs(f.off) < aim * 2 ? 1 : 0) : 0); shots.push({ x: p.x + cos(a) * 4, y: p.y + sin(a) * 4, a, i, end: s.t + 850 }); s.tone(700 + i * 60); } });
          for (let k = shots.length; k--;) { const b = shots[k]; b.x += cos(b.a) * 52 * q; b.y += sin(b.a) * 52 * q; wrap(b); const h = ship.findIndex((p, i) => i !== b.i && s.alive[i] && s.t > p.safe && hypot(...way(p, b)) < 3.6); if (h >= 0) { s.score[h]--; ship[h].safe = s.t + 1500; s.note(h, 'Treffer!'); s.burst(ship[h].x, ship[h].y, s.neon[h], 26, 50); s.tone(130); if (!s.score[h]) gone.push(h); } if (h >= 0 || s.t > b.end) shots.splice(k, 1); } if (gone.length) s.out(...gone);
        },
        draw() {
          wash(s, '#1a1b4b', '#07071c'); for (let k = 0; k < 70; k++) circle(c, (k * 37.7) % s.W, (k * 23.9) % s.H, 0.25 + (k % 3) * 0.17, k % 5 ? 'rgba(255,255,255,.6)' : '#ffd98a'); c.strokeStyle = 'rgba(140,160,255,.3)'; c.lineWidth = 0.4; c.setLineDash([1.5, 1.5]); c.strokeRect(F.x, F.y, F.w, F.h); c.setLineDash([]);
          for (const b of shots) { line(c, b.x - cos(b.a) * 2.4, b.y - sin(b.a) * 2.4, b.x, b.y, 1.3, s.neon[b.i]); circle(c, b.x, b.y, 0.8, '#fff'); }
          ship.forEach((p, i) => { if (!s.alive[i]) return; if (s.t < p.safe && floor(s.t / 90) % 2) return; c.save(); c.translate(p.x, p.y); c.rotate(p.a); poly(c, [[-3, -1.2], [-6 - random() * 1.6, 0], [-3, 1.2]], '#ffb03c'); poly(c, [[5.4, 0], [-3.4, -4], [-1.6, 0], [-3.4, 4]], s.neon[i]); poly(c, [[3.4, 0], [-1.6, -1.7], [-1.6, 1.7]], '#fff'); circle(c, 0.6, 0, 1.1, COLORS[s.ps[i].color].bg); c.restore(); if (s.t < p.safe) ring(c, p.x, p.y, 6, 0.4, 'rgba(255,255,255,.5)'); });
        },
      };
    } },

  { id: 'planet', name: 'Planetenflieger', secs: 70, how: 'Der Planet zieht dich an. Tippe, um nach oben zu flattern, und flieg durch die Lücken in den Mauern!',
    make(s) {
      const { c } = s, P = s.R * 0.27, O = s.R * 0.98, p = s.ang.map(() => ({ r: s.R * 0.66, v: 0, safe: 2200, flap: -999 })), wall = [0, 1].map((k) => ({ a: s.ang[0] + TAU / s.n / 2 + k * PI, gap: s.R * rnd(0.5, 0.78) })), HALF = s.R * 0.2; let spin = 0; lives(s);
      const speed = () => 0.55 + min(0.85, s.t / 50000), hurt = (i, gone) => { const k = p[i]; if (s.t < k.safe) return; s.score[i]--; k.safe = s.t + 1500; s.note(i, 'Autsch!'); s.tone(140); s.burst(...at(s, i, k.r), s.neon[i], 20, 40); if (!s.score[i]) gone.push(i); };
      return {
        down(i) { p[i].v = 19; p[i].flap = s.t; s.tone(480 + i * 40); },
        bot(i) { const k = p[i], w = wall.map((o) => ({ o, d: ((s.ang[i] - o.a) % TAU + TAU) % TAU })).sort((a, b) => a.d - b.d)[0]; const goal = w.d < 1.7 ? w.o.gap : s.R * 0.62; return k.v < -2 && k.r < goal - [0.5, 1.2, 1.8, 2, 2.2][s.lv[i]] + sin(s.t / 700 + i * 2) * [4.5, 3, 2, 1.6, 1.28][s.lv[i]]; },
        step(dt) {
          const q = dt / 1000, d = speed() * q, gone = []; spin += d; wall.forEach((o) => { const old = o.a; o.a += d; if (floor((o.a - s.ang[0] - 0.3) / TAU) > floor((old - s.ang[0] - 0.3) / TAU)) o.next = true; if (o.next && s.ang.every((a) => abs(near(a - o.a)) > 0.45)) { o.next = false; o.gap = s.R * rnd(0.46, 0.8); } });
          p.forEach((k, i) => { if (!s.alive[i]) return; k.v -= 46 * q; k.r += k.v * q; if (k.r < P + 3) { k.r = P + 3; k.v = 17; if (s.lv[i]) hurt(i, gone); } if (k.r > O - 3) { k.r = O - 3; k.v = min(0, k.v); } for (const o of wall) if (abs(near(s.ang[i] - o.a)) * k.r < 3.4 && abs(k.r - o.gap) > HALF - [0.2, 1, 1.8, 2.2, 2.6][s.lv[i]]) hurt(i, gone); }); if (gone.length) s.out(...gone);
        },
        draw() {
          wash(s, '#27466f', '#0a1230'); for (let k = 0; k < 60; k++) circle(c, (k * 43.7) % s.W, (k * 29.9) % s.H, 0.25 + (k % 3) * 0.15, 'rgba(255,255,255,.6)'); circle(c, s.x, s.y, O, 'rgba(140,200,255,.13)'); ring(c, s.x, s.y, O, 0.5, 'rgba(180,220,255,.5)');
          for (const o of wall) { const x = cos(o.a), y = sin(o.a); for (const [a, b] of [[P - 1, o.gap - HALF], [o.gap + HALF, O]]) if (b > a) { line(c, s.x + x * a, s.y + y * a, s.x + x * b, s.y + y * b, 3.6, '#2f8f4a'); line(c, s.x + x * a, s.y + y * a, s.x + x * b, s.y + y * b, 2, '#5ed07a'); } for (const e of [o.gap - HALF, o.gap + HALF]) line(c, s.x + x * e - y * 2.6, s.y + y * e + x * 2.6, s.x + x * e + y * 2.6, s.y + y * e - x * 2.6, 1.6, '#8bea9c'); }
          circle(c, s.x, s.y, P, '#c9622a'); c.save(); c.translate(s.x, s.y); c.rotate(spin); circle(c, P * 0.4, P * 0.2, P * 0.25, '#a84c1c'); circle(c, -P * 0.35, -P * 0.4, P * 0.18, '#a84c1c'); circle(c, -P * 0.3, P * 0.5, P * 0.13, '#e58a4c'); c.restore(); ring(c, s.x, s.y, P, 0.7, '#ffb27a');
          p.forEach((k, i) => { if (!s.alive[i] || (s.t < k.safe && s.t > 2300 && floor(s.t / 90) % 2)) return; const [x, y] = at(s, i, k.r), up = s.t - k.flap < 170 ? 1 : 0; c.save(); c.translate(x, y); c.rotate(s.ang[i] + PI / 2); oval(c, 0, 0, 4, 3.4, s.neon[i]); oval(c, 0.8, up ? 2 : -1.6, 2.6, 1.4, '#fff', up ? 0.4 : -0.4); circle(c, -2, -1.2, 1.2, '#fff'); circle(c, -2.4, -1.2, 0.6, '#1b1420'); poly(c, [[-3.6, -0.4], [-6, 0.4], [-3.5, 1]], '#ffd23e'); c.restore(); });
        },
      };
    } },

  { id: 'enten', name: 'Enten zählen', secs: 75, how: 'Zähl die gelben Enten, aber nicht die Frösche! Danach tippst du so oft, wie du Enten gesehen hast. Vier Runden.',
    make(s) {
      const { c, F } = s, OFF = [1, 1, 0, 0, 0], plan = Array(s.n).fill(0), next = Array(s.n).fill(0); let round_ = 0, mode = '', until = 0, from = 0, n = 0, list = [], taps = [];
      const swim = () => { round_++; mode = 'zeigen'; from = s.t; until = s.t + 5600; n = floor(rnd(3, 5 + round_ * 1.6)); taps = Array(s.n).fill(0); const kinds = mix([...Array(n).fill(1), ...Array(floor(rnd(1, 2 + round_))).fill(0)]); list = kinds.map((duck, k) => { const dir = random() < 0.5 ? 1 : -1; return { duck, dir, start: s.t + rnd(100, 1700), v: rnd(34, 46), y: F.y + 7 + ((k + 0.5) / kinds.length) * (F.h - 14) }; }); }; swim();
      return {
        down(i) { if (mode === 'tippen' && taps[i] < 30) { taps[i]++; s.note(i, String(taps[i])); s.tone(380 + taps[i] * 30); } },
        bot(i) { if (mode !== 'tippen' || taps[i] >= plan[i] || s.t < next[i]) return false; next[i] = s.t + [380, 290, 220, 190, 164][s.lv[i]]; return true; },
        step() {
          if (s.t < until) return;
          if (mode === 'zeigen') { mode = 'tippen'; from = s.t; until = s.t + 5200; s.tone(660); plan.forEach((_, i) => { plan[i] = max(1, n + (random() < [0.75, 0.55, 0.35, 0.25, 0.179][s.lv[i]] ? pick([-2, -1, 1, 1, 2]) : 0)); }); }
          else if (mode === 'tippen') { mode = 'zeige'; from = s.t; until = s.t + 2300; taps.forEach((k, i) => { const d = max(0, abs(k - n) - (k ? OFF[s.lv[i]] : 0)), p = k ? max(0, 3 - d) : 0; s.score[i] += p; s.note(i, p === 3 ? 'Super! +3' : `+${p}`); }); s.tone(880); }
          else if (round_ >= 4) s.end(); else swim();
        },
        draw() {
          wash(s, '#58c4e8', '#1d76a8'); for (let k = 0; k < 26; k++) oval(c, (k * 41.3 + s.t / 260) % s.W, (k * 27.7) % s.H, 5, 0.8, 'rgba(255,255,255,.18)'); for (let k = 0; k < 9; k++) oval(c, (k * 61) % s.W, (k * 47) % s.H, 4, 2.6, 'rgba(60,160,90,.35)', k);
          if (mode === 'zeigen') list.forEach((o) => { const d = ((s.t - o.start) / 1000) * o.v, x = o.dir > 0 ? F.x - 8 + d : F.x + F.w + 8 - d; if (d < 0 || x < F.x - 8 || x > F.x + F.w + 8) return; const y = o.y + sin(s.t / 160 + o.y) * 0.8; c.save(); c.translate(x, y); c.scale(o.dir, 1); duckling(c, o.duck); c.restore(); });
          else { const k = clamp((until - s.t) / (until - from), 0, 1); circle(c, s.x, s.y, 13, 'rgba(10,50,80,.6)'); if (mode === 'tippen') { arc(c, s.x, s.y, 13, -PI / 2, -PI / 2 + k * TAU, 1.8, '#ffd23e'); duckling(c, true, s.x, s.y + 1, 1.7); forAll(s, 'Wie viele?', s.R * 0.72, 4.6, '#fff'); } else { word(s, String(n), s.x, s.y + 0.8, 17, '#ffd23e', 0); for (let q = 0; q < n; q++) { const a = (q * TAU) / n; duckling(c, true, s.x + cos(a) * s.R * 0.72, s.y + sin(a) * s.R * 0.72, 0.7); } } }
        },
      };
    } },

  { id: 'zeit', name: 'Zeitgefühl', secs: 75, how: 'Der Zeiger läuft einmal rund und verschwindet hinter Wolken. Tippe genau dann, wenn er wieder ganz oben ist. Vier Runden.',
    make(s) {
      const { c } = s, SOFT = [0.45, 0.65, 0.85, 1, 1.15], plan = []; let round_ = 0, T = 0, from = 0, hit = [], show = 0;
      const start = () => { round_++; T = rnd(3200, 6800); from = s.t + 700; show = 0; hit = Array(s.n).fill(null); s.lv.forEach((l, i) => { plan[i] = T * (1 + rnd(-1, 1) * [0.24, 0.17, 0.11, 0.08, 0.058][l]); }); }; start();
      const spot = (t) => -PI / 2 + (t / T) * TAU;
      return {
        down(i) { if (!show && hit[i] === null && s.t > from + 500) { hit[i] = s.t - from; s.note(i, 'Getippt!'); s.tone(500 + i * 60); } },
        bot: (i) => !show && hit[i] === null && s.t - from > plan[i],
        step() {
          if (show) { if (s.t > show) { if (round_ >= 4) s.end(); else start(); } return; }
          if (s.t - from > T + 1800 || hit.every((h) => h !== null)) { if (s.t - from < T) return; show = s.t + 2500; const miss = hit.map((h, i) => (h === null ? 1e9 : abs(h - T) * SOFT[s.lv[i]])); miss.forEach((m, i) => { const n = m < 1e9 ? miss.filter((o) => o > m).length : 0; s.score[i] += n; s.note(i, m === 1e9 ? 'Zu spät!' : `${hit[i] < T ? '−' : '+'}${(abs(hit[i] - T) / 1000).toFixed(1).replace('.', ',')} s`); }); s.tone(880); }
        },
        draw() {
          wash(s, '#8fc7f0', '#3f6fb0'); const r = s.R * 0.66, t = s.t - from; circle(c, s.x + 0.8, s.y + 1.4, r + 3, 'rgba(20,40,80,.3)'); circle(c, s.x, s.y, r + 3, '#c98a10'); circle(c, s.x, s.y, r + 1.4, '#ffd23e'); circle(c, s.x, s.y, r, '#fffaf0'); for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12; line(c, s.x + cos(a) * r * 0.86, s.y + sin(a) * r * 0.86, s.x + cos(a) * r * 0.95, s.y + sin(a) * r * 0.95, k === 9 ? 2 : 0.8, k === 9 ? '#d8322f' : '#4b3a55'); }
          const a = spot(clamp(t, 0, show ? T : 1e9)); line(c, s.x, s.y, s.x + cos(a) * r * 0.78, s.y + sin(a) * r * 0.78, 2, '#d8322f'); circle(c, s.x, s.y, 2.2, '#1b1420'); poly(c, [[s.x, s.y - r + 2], [s.x - 3, s.y - r - 5], [s.x + 3, s.y - r - 5]], '#d8322f');
          const veil = show ? 0 : clamp((t / T - 0.32) / 0.1, 0, 1); if (veil) { c.globalAlpha = veil; for (let k = 0; k < 9; k++) { const g = (k * TAU) / 8, q = k < 8 ? r * 0.6 : 0; circle(c, s.x + cos(g) * q + sin(s.t / 900 + k) * 1.2, s.y + sin(g) * q, r * 0.44, k % 2 ? '#fff' : '#eef5fc'); } c.globalAlpha = 1; poly(c, [[s.x, s.y - r + 2], [s.x - 3, s.y - r - 5], [s.x + 3, s.y - r - 5]], '#d8322f'); }
          if (show) hit.forEach((h, i) => { if (h === null) return; const g = spot(h); circle(c, s.x + cos(g) * r * 0.9, s.y + sin(g) * r * 0.9, 3, '#1b1420'); circle(c, s.x + cos(g) * r * 0.9, s.y + sin(g) * r * 0.9, 2.3, s.neon[i]); });
        },
      };
    } },

  { id: 'eis', name: 'Eisstockschießen', secs: 60, how: 'Halte den Knopf, um Kraft zu sammeln, und lass los. Dein Stein rutscht zur Mitte. Du hast sechs Steine, und du darfst die anderen wegstoßen!',
    make(s) {
      const { c } = s, r = 3.3, A = 24, ZONE = [s.R * 0.17, s.R * 0.34, s.R * 0.52], start = s.pads.map((p) => { const [x, y] = p.edge; return { x: x + [0, 4.5, 0, -4.5][p.side], y: y + [-4.5, 0, 4.5, 0][p.side] }; }), me = start.map((p, i) => ({ left: 6, hold: 0, ready: 0, a: atan2(s.y - p.y, s.x - p.x), ph: rnd(0, TAU), want: rnd(0.5, 0.75) })), st = []; let calm = 0;
      const power = (i) => { const k = ((s.t - me[i].hold) / [1500, 1250, 1050, 950, 860][s.lv[i]]) % 2; return k > 1 ? 2 - k : k; }, aim = (i) => me[i].a + sin(s.t / 520 + me[i].ph) * [0.05, 0.09, 0.13, 0.16, 0.19][s.lv[i]], count = () => { s.score.fill(0); for (const k of st) { const d = hypot(k.x - s.x, k.y - s.y), n = 3 - ZONE.findIndex((z) => d < z + r * 0.5); s.score[k.i] += n > 3 ? 0 : n; } };
      const free = (i) => me[i].left && s.t > me[i].ready;
      return {
        down(i) { if (free(i)) me[i].hold = s.t; },
        up(i) { const k = me[i]; if (!k.hold) return; const p = power(i), b = start[i], a = aim(i), far = hypot(s.x - b.x, s.y - b.y), v = sqrt(2 * A * far) * (0.62 + p * 0.62); st.push({ x: b.x, y: b.y, vx: cos(a) * v, vy: sin(a) * v, i }); k.hold = 0; k.left--; k.ready = s.t + 1700; k.want = 0.6 + rnd(-1, 1) * [0.22, 0.17, 0.12, 0.09, 0.068][s.lv[i]]; s.tone(300); },
        bot(i) { return me[i].hold ? power(i) < me[i].want : free(i) && s.t > me[i].ready + 500; },
        step(dt) {
          const q = dt / 1000; let move = false; for (const k of st) { const v = hypot(k.vx, k.vy); if (!v) continue; move = true; const w = max(0, v - A * q); k.vx *= w / v; k.vy *= w / v; k.x += k.vx * q; k.y += k.vy * q; }
          for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) { const a = st[i], b = st[j], dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 1, o = 2 * r - d; if (o <= 0) continue; const nx = dx / d, ny = dy / d; a.x -= (nx * o) / 2; a.y -= (ny * o) / 2; b.x += (nx * o) / 2; b.y += (ny * o) / 2; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 0) { a.vx -= v * nx * 0.95; a.vy -= v * ny * 0.95; b.vx += v * nx * 0.95; b.vy += v * ny * 0.95; if (v > 6) { s.tone(700); s.burst(a.x + nx * r, a.y + ny * r, '#fff', 8, 25); } } }
          for (let i = st.length; i--;) if (st[i].x < s.F.x - 6 || st[i].x > s.F.x + s.F.w + 6 || st[i].y < s.F.y - 6 || st[i].y > s.F.y + s.F.h + 6) st.splice(i, 1); count(); if (me.every((k) => !k.left) && !move) { calm += dt; if (calm > 700) s.end(); } else calm = 0;
        },
        draw() {
          wash(s, '#f2fbff', '#a9d5ea'); for (let k = 0; k < 16; k++) line(c, (k * 53) % s.W, (k * 37) % s.H, ((k * 53) % s.W) + 8, ((k * 37) % s.H) + 3, 0.3, 'rgba(120,180,210,.45)'); circle(c, s.x, s.y, ZONE[2], '#4aa3ff'); circle(c, s.x, s.y, ZONE[1], '#fff'); circle(c, s.x, s.y, ZONE[0], '#e2473a'); circle(c, s.x, s.y, 0.8, '#fff');
          const stone = (x, y, i) => { oval(c, x + 0.6, y + 0.9, r, r, 'rgba(30,70,100,.3)'); circle(c, x, y, r, '#6a7480'); circle(c, x, y, r * 0.78, s.neon[i]); box(c, x - 0.7, y - 1.9, 1.4, 3.8, 0.7, '#1b1420'); }; for (const k of st) stone(k.x, k.y, k.i);
          me.forEach((k, i) => { const b = start[i]; for (let q = 0; q < k.left - (free(i) ? 1 : 0); q++) { const g = k.a + PI / 2; circle(c, b.x + cos(g) * (9 + q * 3.4) , b.y + sin(g) * (9 + q * 3.4), 1.4, s.neon[i]); } if (!free(i)) return; const a = aim(i), p = k.hold ? power(i) : 0; for (let q = 1; q < 6; q++) circle(c, b.x + cos(a) * (3 + q * 3), b.y + sin(a) * (3 + q * 3), 0.7, 'rgba(27,20,32,.35)'); if (k.hold) { line(c, b.x, b.y, b.x + cos(a) * 20, b.y + sin(a) * 20, 3, 'rgba(27,20,32,.25)'); line(c, b.x, b.y, b.x + cos(a) * 20 * p, b.y + sin(a) * 20 * p, 3, p > 0.85 ? '#e2473a' : p > 0.42 ? '#37b24d' : '#ffd23e'); } stone(b.x, b.y, i); });
        },
      };
    } },

  { id: 'strasse', name: 'Froschwanderung', secs: 75, how: 'Tippe, um ein Stück weiterzuhüpfen. Pass auf die Autos auf! Wer zuerst fünfmal in der Mitte ankommt, gewinnt.',
    make(s) {
      const { c } = s, LANE = [0.84, 0.67, 0.5, 0.33].map((k) => k * s.R), W = s.R * 0.17, lanes = LANE.map((r, k) => { const num = [5, 4, 3, 2][k]; return { r, dir: k % 2 ? 1 : -1, v: rnd(9, 13) + k * 1.5, cars: Array.from({ length: num }, (_, q) => ({ a: (q * TAU) / num + rnd(-0.18, 0.18), l: rnd(4.2, 6.5), f: pick(['#e2473a', '#ffd23e', '#8e6cff', '#fff', '#37b24d']) })) }; }), p = s.ang.map(() => ({ k: 0, at: -999, from: 0, hit: -999, wait: 0 }));
      const rad = (k) => (k ? (k > 4 ? 0 : LANE[k - 1]) : s.R * 1.02), clash = (i, k, ahead = 0, extra = 0) => { if (k < 1 || k > 4) return false; const o = lanes[k - 1], w = (o.dir * o.v * ahead) / o.r; return o.cars.some((q) => abs(near(q.a + w - s.ang[i])) * o.r < q.l / 2 + [1.1, 1.7, 2.1, 2.3, 2.5][s.lv[i]] + extra); };
      return {
        down(i) { const o = p[i]; if (s.t - o.at < 170 || s.t - o.hit < 700 || o.k > 4) return; o.from = rad(o.k); o.k++; o.at = s.t; s.tone(380 + o.k * 70); },
        bot(i) { const o = p[i]; if (o.k > 4 || s.t < o.wait) return false; const soon = [0.1, 0.3, 0.5].some((q) => clash(i, o.k + 1, q, 0.6)), flee = clash(i, o.k, 0.3, 0.6); if (soon && !flee) return false; o.wait = s.t + [650, 480, 380, 300, 237][s.lv[i]] * rnd(0.7, 1.3); return !soon || random() < 0.5; },
        step(dt) {
          lanes.forEach((o) => { for (const q of o.cars) q.a += ((o.dir * o.v * (1 + s.t / 90000)) / o.r) * (dt / 1000); });
          p.forEach((o, i) => { if (o.k > 4 && s.t - o.at > 420) { s.score[i]++; s.note(i, s.score[i] >= 5 ? 'Geschafft!' : '+1'); s.burst(s.x, s.y, s.neon[i], 26, 45); s.tone(880); o.k = 0; o.at = -999; } else if (o.k && s.t - o.at > 150 && clash(i, o.k)) { o.hit = s.t; s.note(i, 'Hupps!'); s.tone(130); s.burst(...at(s, i, rad(o.k)), '#fff', 16, 35); o.k = s.lv[i] > 1 ? 0 : o.k - 1; o.at = -999; } }); if (s.score.some((v) => v >= 5)) s.end();
        },
        draw() {
          wash(s, '#7cc46a', '#3c8a45'); for (let k = 0; k < 40; k++) circle(c, (k * 57.1) % s.W, (k * 35.3) % s.H, 0.7, k % 3 ? 'rgba(255,255,255,.4)' : '#ffd23e'); circle(c, s.x, s.y, LANE[0] + W / 2, '#4b4754'); for (const o of lanes) { ring(c, s.x, s.y, o.r + W / 2, 0.5, '#fff'); c.setLineDash([2, 2.4]); ring(c, s.x, s.y, o.r - W / 2, 0.4, 'rgba(255,255,255,.7)'); c.setLineDash([]); }
          circle(c, s.x, s.y, LANE[3] - W / 2, '#3aa0d8'); circle(c, s.x, s.y, 3.6, '#37b24d'); circle(c, s.x + 1, s.y - 1, 1.2, '#ff9fc6');
          for (const o of lanes) for (const q of o.cars) { c.save(); c.translate(s.x + cos(q.a) * o.r, s.y + sin(q.a) * o.r); c.rotate(q.a + (PI / 2) * o.dir); const l = q.l, h = W * 0.62; box(c, -l / 2 + 0.3, -h / 2 + 0.5, l, h, 1, 'rgba(0,0,0,.3)'); box(c, -l / 2, -h / 2, l, h, 1, q.f); box(c, l * 0.05, -h * 0.36, l * 0.22, h * 0.72, 0.4, '#1b2440'); for (const e of [-1, 1]) circle(c, l / 2 - 0.3, e * h * 0.32, 0.5, '#fff6b0'); c.restore(); }
          p.forEach((o, i) => { const k = clamp((s.t - o.at) / 160, 0, 1), r = o.at < 0 ? rad(o.k) : o.from + (rad(o.k) - o.from) * k, [x, y] = at(s, i, r), z = 3 + sin(k * PI) * 1.4, a = s.ang[i] + PI; if (s.t - o.hit < 700 && floor(s.t / 80) % 2) return; for (const q of [-1, 1]) oval(c, x - cos(a) * z * 0.6 - sin(a) * q * z * 0.8, y - sin(a) * z * 0.6 + cos(a) * q * z * 0.8, z * 0.55, z * 0.3, s.neon[i], a + q * 0.5); face(c, x, y, z, s.neon[i], a); });
        },
      };
    } },

  { id: 'tor', name: 'Torwächter', secs: 75, how: 'Dein Schläger fährt von allein hin und her. Tippe, damit er umdreht, und lass keinen Ball in dein Tor!',
    make(s) {
      const { c } = s, R = s.R * 0.97, half = PI / s.n, WIDE = [0.4, 0.34, 0.3, 0.27, 0.243].map((v) => v * min(1.5, 4 / s.n)), pad = s.ang.map(() => ({ a: 0, d: random() < 0.5 ? 1 : -1, w: 0 })), balls = []; lives(s, [6, 5, 4, 4]); const EACH = s.n > 4 ? 7000 : 14000; let more = EACH;
      const serve = (b = {}) => { const a = rnd(0, TAU); return Object.assign(b, { x: s.x, y: s.y, a, v: 24 + s.t / 6000, wait: s.t + 900 }); }; balls.push(serve());
      const owner = (a) => { let best = 0; s.ang.forEach((g, i) => { if (abs(near(a - g)) < abs(near(a - s.ang[best]))) best = i; }); return best; };
      return {
        down(i) { pad[i].d *= -1; s.tone(360); },
        bot(i) { const k = pad[i]; if (s.t < k.w) return false; let goal = 0, soon = 1e9; for (const b of balls) { const dx = b.x - s.x, dy = b.y - s.y, vx = cos(b.a), vy = sin(b.a), m = dx * vx + dy * vy, t = -m + sqrt(max(0, m * m - (dx * dx + dy * dy) + (R - 2) ** 2)), a = atan2(dy + vy * t, dx + vx * t); if (owner(a) === i && t < soon) { soon = t; goal = near(a - s.ang[i]); } } const turn = soon < 1e9 && (goal - k.a) * k.d < -[0.3, 0.2, 0.12, 0.08, 0.053][s.lv[i]]; if (turn) k.w = s.t + [520, 330, 210, 150, 107][s.lv[i]] * rnd(0.6, 1.5); return turn; },
        step(dt) {
          const q = dt / 1000, gone = []; pad.forEach((k, i) => { const m = half - WIDE[s.lv[i]] * 0.8; k.a += k.d * [1.1, 1.3, 1.5, 1.6, 1.7][s.lv[i]] * q; if (abs(k.a) > m) { k.a = sign(k.a) * m; k.d = -sign(k.a); } }); if (s.t > more && balls.length < (s.n > 4 ? 3 : 2)) { more = s.t + EACH; balls.push(serve()); s.tone(500); }
          for (const b of balls) { if (s.t < b.wait) continue; b.x += cos(b.a) * b.v * q; b.y += sin(b.a) * b.v * q; const dx = b.x - s.x, dy = b.y - s.y; if (hypot(dx, dy) < R - 2.4) continue; const g = atan2(dy, dx), i = owner(g), off = near(g - s.ang[i]) - pad[i].a, wall = !s.alive[i]; if (cos(b.a - g) <= 0) continue;
            if (wall || abs(off) < WIDE[s.lv[i]] + 0.06) { b.a = g + PI - near(b.a - g) * 0.6 + (wall ? rnd(-0.3, 0.3) : (off / WIDE[s.lv[i]]) * 0.55); b.v = min(58, b.v * 1.05); b.x = s.x + cos(g) * (R - 2.6); b.y = s.y + sin(g) * (R - 2.6); s.tone(wall ? 260 : 540); if (!wall) s.burst(b.x, b.y, s.neon[i], 8, 25); }
            else { s.score[i]--; s.note(i, 'Tor!'); s.tone(130); s.burst(b.x, b.y, s.neon[i], 30, 50); if (!s.score[i] && !gone.includes(i)) gone.push(i); serve(b); } } if (gone.length) s.out(...gone);
        },
        draw() {
          wash(s, '#2c8f5a', '#12452f'); for (let k = 0; k < 8; k += 2) ring(c, s.x, s.y, s.R * (0.12 + k * 0.12), s.R * 0.11, 'rgba(255,255,255,.05)'); ring(c, s.x, s.y, s.R * 0.25, 0.5, 'rgba(255,255,255,.6)'); circle(c, s.x, s.y, 1, '#fff');
          s.ang.forEach((g, i) => { const on = s.alive[i]; arc(c, s.x, s.y, R + 1.2, g - half + 0.02, g + half - 0.02, 1.4, on ? s.neon[i] : '#dfe6e2'); if (!on) return; const a = g + pad[i].a, w = WIDE[s.lv[i]]; c.lineCap = 'round'; arc(c, s.x, s.y, R - 0.6, a - w, a + w, 3.2, '#1b1420'); arc(c, s.x, s.y, R - 0.6, a - w, a + w, 2.2, s.neon[i]); c.lineCap = 'butt'; const e = a + pad[i].d * (w + 0.06); circle(c, s.x + cos(e) * (R - 0.6), s.y + sin(e) * (R - 0.6), 0.8, '#fff'); });
          for (const b of balls) { const z = s.t < b.wait ? 2.4 + sin(s.t / 60) * 0.5 : 2.4; circle(c, b.x + 0.5, b.y + 0.8, z, 'rgba(0,0,0,.3)'); circle(c, b.x, b.y, z, '#fff'); circle(c, b.x, b.y, z * 0.4, '#1b1420'); if (s.t < b.wait) line(c, b.x, b.y, b.x + cos(b.a) * 7, b.y + sin(b.a) * 7, 0.7, 'rgba(255,255,255,.7)'); }
        },
      };
    } },

  { id: 'stuhl', name: 'Reise nach Jerusalem', secs: 110, how: 'Alle laufen im Kreis um die Stühle. Stoppt die Musik, tippe schnell! Es fehlt immer ein Stuhl. Tippst du zu früh, stolperst du.',
    make(s) {
      const { c } = s, LEAD = [450, 280, 110, 0, 0], SONG = [392, 440, 494, 523, 494, 440, 392, 330, 349, 392, 440, 392, 349, 330, 294, 330]; let mode = 'musik', until = rnd(3000, 6500), from = 0, beat = 0, note = 0, a = 0, order = [], shut = 0, trip = Array(s.n).fill(0), plan = [], loser = -1; const n0 = [0, 0, 3, 2, 1, 1, 1][s.n]; s.score.fill(n0); s.hearts = n0;
      const chairs = () => s.living().length - 1, seatAt = (k, m) => [s.x + cos((k * TAU) / max(1, m) + 0.4) * (m > 1 ? 7 : 0), s.y + sin((k * TAU) / max(1, m) + 0.4) * (m > 1 ? 7 : 0)], pos = (i) => { const l = s.living(), k = l.indexOf(i); return a + (k * TAU) / l.length; };
      const judge = () => { const l = s.living(), sat = order.sort((p, q) => p.t - q.t).slice(0, chairs()).map((o) => o.i); order = sat; loser = pick(l.filter((i) => !sat.includes(i))); mode = 'ende'; until = s.t + 1700; s.score[loser]--; s.note(loser, 'Kein Stuhl!'); s.tone(140); };
      return {
        down(i) { if (mode === 'musik') { if (s.lv[i]) { trip[i] = 380; s.note(i, 'Gestolpert!'); s.tone(170); } return; } if (mode !== 'stopp' || order.some((o) => o.i === i)) return; order.push({ i, t: s.t - from + trip[i] - LEAD[s.lv[i]] }); s.note(i, 'Sitzt!'); if (order.length >= chairs()) shut ||= s.t + 260; },
        bot: (i) => mode === 'stopp' && s.t - from > plan[i] && !order.some((o) => o.i === i),
        step(dt) {
          if (mode === 'musik') { a += (dt / 1000) * 1.3; if (s.t > beat) { beat = s.t + 230; s.tone(SONG[note++ % SONG.length]); } if (s.t > until) { mode = 'stopp'; from = s.t; order = []; shut = 0; plan = s.lv.map((l) => rnd(0.75, 1.35) * [900, 680, 500, 400, 320][l]); } }
          else if (mode === 'stopp') { if ((shut && s.t > shut) || s.t - from > 3500) judge(); }
          else if (s.t > until) { const i = loser; mode = 'musik'; until = s.t + rnd(2400, 7000); trip.fill(0); if (!s.score[i]) s.out(i); }
        },
        draw() {
          wash(s, '#8a3f7a', '#33153f'); circle(c, s.x, s.y, s.R * 0.95, 'rgba(0,0,0,.15)'); for (let k = 0; k < 16; k++) { const g = (k * TAU) / 16, on = mode === 'musik' && (k + note) % 2; circle(c, s.x + cos(g) * s.R * 0.92, s.y + sin(g) * s.R * 0.92, 1.3, on ? ['#ffd23e', '#4aa3ff', '#ff6fa5', '#4be07a'][k % 4] : 'rgba(255,255,255,.25)'); } ring(c, s.x, s.y, s.R * 0.62, 6.5, 'rgba(255,255,255,.07)');
          const m = max(1, chairs()); for (let k = 0; k < m; k++) { const [x, y] = seatAt(k, m); box(c, x - 3.8, y - 3.6, 7.6, 7.6, 1.4, '#7a4a20'); box(c, x - 3, y - 2.8, 6, 6, 1, '#d9a866'); box(c, x - 3.8, y - 5.2, 7.6, 2.4, 1, '#5a3414'); }
          for (const i of s.living()) { const g = pos(i), sat = mode !== 'musik' ? (mode === 'ende' ? order.indexOf(i) : -1) : -1, hop = mode === 'musik' ? abs(sin(s.t / 110 + i)) * 1.2 : 0; let x = s.x + cos(g) * s.R * 0.62, y = s.y + sin(g) * s.R * 0.62 - hop; if (sat >= 0) [x, y] = seatAt(sat, m); oval(c, x, y + 4 + hop, 3.6, 1.4, 'rgba(0,0,0,.25)'); face(c, x, y, 4.3, s.neon[i], sat >= 0 ? PI / 2 : g + PI / 2); if (mode === 'ende' && i === loser) forAllTear(c, x, y, s.t); }
          if (mode === 'stopp') for (let i = 0; i < s.n; i++) word(s, 'STOPP!', ...at(s, i, s.R * 0.8), 6, '#ffd23e', (s.pads[i].side * TAU) / 4);
        },
      };
    } },
];

// ---- Mit der Stimme, reihum: Ein Mikrofon hört alle, darum ist immer nur einer dran ----
// Der eigene Knopf startet die Runde. s.mic: { level 0 bis 1, pitch() }, Emil hat eine ausgedachte Stimme.
function takeTurns(s, rounds, limit, { begin, hear, done }) {
  if (s.probe) { rounds = 1; limit /= 2; }
  const queue = Array.from({ length: rounds * s.n }, (_, k) => k % s.n), o = { i: queue.shift(), mode: 'warten', at: 0 };
  const next = () => { if (!queue.length) return s.end(); o.i = queue.shift(); o.mode = 'warten'; o.at = s.t; };
  Object.assign(o, {
    press(i) { if (i !== o.i || o.mode !== 'warten' || s.t - o.at < 300) return; o.mode = 'hören'; o.at = s.t; begin(i); },
    step(dt) { if (o.mode === 'warten') { if (s.t - o.at > 20000) { o.mode = 'fertig'; o.at = s.t; s.note(o.i, 'Verpasst'); } } else if (o.mode === 'hören') { if (hear(o.i, dt, s.t - o.at) || s.t - o.at > limit) { o.mode = 'fertig'; o.at = s.t; done(o.i); } } else if (s.t - o.at > 1700) next(); },
  }); return o;
}
const isBot = (s, i) => s.bots.includes(i);
const mouth = (s, k, i) => { const { c } = s; circle(c, s.x + 0.6, s.y + 1, 11, 'rgba(0,0,0,.25)'); circle(c, s.x, s.y, 11, s.neon[i]); for (const q of [-1, 1]) { circle(c, s.x + q * 4, s.y - 3.4, 2.4, '#fff'); circle(c, s.x + q * 4, s.y - 3.4, 1.2, '#1b1420'); } oval(c, s.x, s.y + 4, 2.6 + k * 2, 0.7 + k * 4.4, '#5a1024'); if (k > 0.25) oval(c, s.x, s.y + 4 + k * 2.6, 1.6 + k, k * 1.6, '#ff7a8a'); };
export const RUFE = [
  { id: 'dauerton', name: 'Dauerton', secs: 400, voice: true, show: (v) => `${(v / 10).toFixed(1).replace('.', ',')} s`, how: 'Reihum: Drück deinen Knopf, hol tief Luft und mach einen Ton, so lange du kannst. Der längste Ton gewinnt. Kinder bekommen Bonuszeit.',
    make(s) {
      const { c } = s, BONUS = [1.6, 1.35, 1.1, 1, 0.909], best = Array(s.n).fill(0); let run = 0, quiet = 0, loud = 0, plan = 0;
      const o = takeTurns(s, s.n === 2 ? 2 : 1, 32000, {
        begin(i) { run = quiet = loud = 0; plan = rnd(4000, 9500) / BONUS[s.lv[i]]; },
        hear(i, dt, t) { const v = isBot(s, i) ? (t > 700 && run < plan ? 0.55 + sin(t / 90) * 0.12 : 0) : s.mic?.level ?? 0; loud += (v - loud) * 0.3; if (v > 0.22) { run += quiet + dt; quiet = 0; } else if (run) { quiet += dt; if (quiet > 380) return true; } else if (t > 6000) return true; return run > 25000; },
        done(i) { loud = 0; const v = round((run / 100) * BONUS[s.lv[i]]); best[i] = max(best[i], v); s.score[i] = best[i]; s.note(i, `${(v / 10).toFixed(1).replace('.', ',')} s`); s.tone(run > 1000 ? 880 : 200); if (run > 1000) s.burst(s.x, s.y, s.neon[i], 40, 60); },
      });
      return {
        down: o.press, bot: (i) => i === o.i && o.mode === 'warten' && s.t - o.at > 900, step: o.step, now: () => (o.mode === 'warten' ? o.i : -1),
        draw() {
          wash(s, '#5a3fa0', '#1b1140'); const on = o.mode === 'hören'; for (let k = 0; k < 4; k++) if (on && loud > 0.15) { const q = ((s.t / 900 + k / 4) % 1); c.globalAlpha = (1 - q) * 0.5; ring(c, s.x, s.y, 11 + q * s.R, 1 + loud * 2, s.neon[o.i]); c.globalAlpha = 1; }
          for (let i = 0; i < s.n; i++) { const r = s.R * (0.5 + i * 0.125), v = i === o.i && on ? max(best[i], (run / 100) * BONUS[s.lv[i]]) : best[i]; ring(c, s.x, s.y, r, 2.6, 'rgba(255,255,255,.1)'); if (v) { c.lineCap = 'round'; arc(c, s.x, s.y, r, -PI / 2, -PI / 2 + min(0.999, v / 200) * TAU, 2.6, s.neon[i]); c.lineCap = 'butt'; } }
          mouth(s, on ? clamp(loud * 1.3, 0, 1) : 0, o.i);
        },
      };
    } },

  { id: 'sirene', name: 'Sirene', secs: 400, voice: true, show: (v) => `${v} Töne`, how: 'Reihum: Drück deinen Knopf und heul wie eine Sirene, vom tiefsten bis zum höchsten Ton. Du hast fünf Sekunden. Der größte Abstand gewinnt.',
    make(s) {
      const { c } = s, BONUS = [1.35, 1.2, 1.08, 1, 0.926], best = Array(s.n).fill(0), LOW = 12 * Math.log2(65 / 110), SPAN = 45; let lo = 0, hi = 0, tone = null, heard = 0, last = null, same = 0, loud = 0, plan = [0, 0], poll = 0; const ang = (v) => -PI * 1.25 + clamp((v - LOW) / SPAN, 0, 1) * PI * 1.5;
      const o = takeTurns(s, s.n === 2 ? 2 : 1, 11000, {
        begin(i) { tone = last = null; heard = same = loud = 0; const m = rnd(4, 12), w = rnd(5, [10, 12, 14, 16, 18][s.lv[i]]) / 2; plan = [m - w, m + w]; },
        hear(i, dt, t) {
          if (heard && s.t - heard > 5000) return true; if (t > 6000 && !heard) return true; if (s.t < poll) return false; poll = s.t + 45;
          const bot = isBot(s, i), f = bot ? 1 : s.mic?.pitch() || 0; loud += ((bot ? 0.6 : s.mic?.level ?? 0) - loud) * 0.35; if (!f) { same = 0; last = null; return false; }
          const v = bot ? plan[0] + (plan[1] - plan[0]) * (0.5 - 0.5 * cos(t / 700)) : 12 * Math.log2(f / 110); // Ein Ton zählt erst, wenn er zum vorigen passt. Sonst täuschen Sprünge um eine Oktave
          same = last !== null && abs(v - last) < 3.5 ? same + 1 : 0; last = v; if (same < 2) return false; if (tone === null) { lo = hi = v; heard = s.t; } tone = v; lo = min(lo, v); hi = max(hi, v); return false;
        },
        done(i) { loud = 0; const v = heard ? round((hi - lo) * BONUS[s.lv[i]]) : 0; best[i] = max(best[i], v); s.score[i] = best[i]; s.note(i, heard ? `${v} Töne` : 'Nichts gehört'); s.tone(v ? 880 : 200); if (v > 8) s.burst(s.x, s.y, s.neon[i], 40, 60); },
      });
      return {
        down: o.press, bot: (i) => i === o.i && o.mode === 'warten' && s.t - o.at > 900, step: o.step, now: () => (o.mode === 'warten' ? o.i : -1),
        draw() {
          const on = o.mode === 'hören', lit = on && tone !== null; wash(s, lit && floor(s.t / 250) % 2 ? '#2f5fc0' : '#7a2438', '#1a0f24'); const r = s.R * 0.72; c.lineCap = 'round'; arc(c, s.x, s.y, r, ang(LOW), ang(LOW + SPAN), 9, 'rgba(255,255,255,.14)'); for (let k = 0; k <= SPAN; k += 3) { const a = ang(LOW + k); line(c, s.x + cos(a) * (r + 6.4), s.y + sin(a) * (r + 6.4), s.x + cos(a) * (r + 8), s.y + sin(a) * (r + 8), 0.6, 'rgba(255,255,255,.5)'); }
          if (heard && o.mode !== 'warten') { arc(c, s.x, s.y, r, ang(lo), ang(hi) + 0.01, 8, s.neon[o.i]); if (on) { const a = ang(tone); circle(c, s.x + cos(a) * r, s.y + sin(a) * r, 5.4, '#fff'); circle(c, s.x + cos(a) * r, s.y + sin(a) * r, 3.8, s.neon[o.i]); const k = clamp(1 - (s.t - heard) / 5000, 0, 1); arc(c, s.x, s.y, 14, -PI / 2, -PI / 2 + k * TAU, 1.6, '#ffd23e'); } } c.lineCap = 'butt';
          mouth(s, on ? clamp(loud * 1.2, 0, 1) : 0, o.i);
        },
      };
    } },
];

function forAllTear(c, x, y, t) { for (const q of [-1, 1]) circle(c, x + q * 2, y + 1 + ((t / 90) % 4), 0.7, '#8fd8ff'); }
function duckling(c, duck, x = 0, y = 0, z = 1) { c.save(); c.translate(x, y); c.scale(z, z); if (duck) { oval(c, 0, 1, 4.6, 3, '#ffd23e'); poly(c, [[-3.4, 0.4], [-6.2, -1.8], [-3.6, 2]], '#ffd23e'); oval(c, -0.6, 1, 2.3, 1.4, '#e9a91a'); circle(c, 3.2, -2.2, 2.4, '#ffd23e'); poly(c, [[5.2, -2.8], [8, -1.8], [5.2, -1]], '#ff7a2c'); circle(c, 3.9, -2.8, 0.55, '#1b1420'); } else { oval(c, 0, 0.8, 4.2, 3, '#37a04d'); for (const q of [-1, 1]) { circle(c, 1.6 * q + 1, -2, 1.5, '#37a04d'); circle(c, 1.6 * q + 1, -2.2, 0.95, '#fff'); circle(c, 1.6 * q + 1.2, -2.2, 0.5, '#1b1420'); } line(c, -1, 1.6, 3, 1.4, 0.5, '#1f6a30'); } c.restore(); }
function thing(c, k, z, t, r) {
  if (k === 'stein') { poly(c, [[0, z], [-z, -z * 0.2], [-z * 0.5, -z * 0.8], [z * 0.5, -z * 0.8], [z, -z * 0.2]], '#2fd3ea'); poly(c, [[0, z], [-z * 0.35, -z * 0.2], [z * 0.35, -z * 0.2]], '#c8fbff'); if (floor(t / 300 + r) % 4 === 0) star(c, z * 0.6, -z * 0.7, 1.2, '#fff'); }
  else if (k === 'stiefel') { box(c, -z * 0.5, -z, z * 0.9, z * 1.6, 0.6, '#5b4a3f'); box(c, -z * 0.5, z * 0.1, z * 1.6, z * 0.8, 0.9, '#5b4a3f'); box(c, -z * 0.6, z * 0.75, z * 1.75, z * 0.3, 0.3, '#2c221c'); }
  else { poly(c, Array.from({ length: 7 }, (_, i) => { const a = (i * TAU) / 7 + r, q = z * (i % 2 ? 0.88 : 1.05); return [cos(a) * q, sin(a) * q]; }), '#c98a10'); poly(c, Array.from({ length: 7 }, (_, i) => { const a = (i * TAU) / 7 + r, q = z * (i % 2 ? 0.7 : 0.84); return [cos(a) * q, sin(a) * q]; }), '#ffd23e'); circle(c, -z * 0.25, -z * 0.3, z * 0.2, '#fff6c0'); }
}
