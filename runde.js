// Spiele für alle am Tisch gleichzeitig, weitere in runde2.js. Jeder hat genau einen Knopf an seinem Platz: tippen oder halten.
// So reicht ein Finger pro Person, und niemand muss etwas drehen oder lesen.
// Maße in Hundertsteln der kurzen Bildschirmseite, dt in Millisekunden. Listen mit vier Werten gelten je Altersstufe.
import { COLORS } from './bank.js';
import { drawEmil } from './games.js';
import { RUFE, RUNDE2 } from './runde2.js';
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, pick, mix, NEON, sharpness, tooSoon } from './draw.js';

const { atan2, sign, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
const ring = (c, x, y, r, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.stroke(); };
const near = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; }; // Winkel auf -PI bis PI
const star = (c, x, y, r, f) => poly(c, Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.45 : r, a = (i * TAU) / 10 - PI / 2; return [x + cos(a) * q, y + sin(a) * q]; }), f);
const fill = (s, a, b) => { const g = s.c.createRadialGradient(s.x, s.y, 5, s.x, s.y, max(s.W, s.H) * 0.7); g.addColorStop(0, a); g.addColorStop(1, b); s.c.fillStyle = g; s.c.fillRect(0, 0, s.W, s.H); };
const at = (s, i, r) => [s.x + cos(s.ang[i]) * r, s.y + sin(s.ang[i]) * r];

// s: c, n, lv, ang (Winkel je Spieler, gleichmäßig verteilt), F (Spielfeld), x, y, R (Mitte und Radius), t, neon, score, alive, note, burst, tone
// s.out(i): ausgeschieden. s.end(): Schluss, es zählen die Punkte. bot(i): Soll Emil gerade drücken?
export { RUFE };
export const RUNDE = [
  { id: 'bombe', name: 'Heiße Bombe', secs: 90, how: 'Hast du die Bombe, tippe schnell! Dann fliegt sie weiter. Wer sie beim Knall hat, verliert ein Herz.',
    make(s) {
      const { c } = s, lives = [0, 0, 3, 2, 1, 1, 1][s.n], calm = Array(s.n).fill(0), think = Array(s.n).fill(0); let who = -1, from = null, fly = 0, fuse = 0, boom = 0, first = true;
      s.score.fill(lives); s.hearts = lives;
      const send = (to) => { from = who < 0 ? [s.x, s.y] : at(s, who, s.R * 0.62); who = to; fly = s.t; think[to] = s.t + 280 + [900, 650, 430, 300, 209][s.lv[to]] * rnd(0.6, 1.4); s.tone(500); };
      const start = () => { fuse = s.t + rnd(5000, first ? 9000 : 12000); first = false; who = -1; send(pick(s.living())); };
      start();
      return {
        down(i) { if (boom || s.t < calm[i]) return; if (i === who) { if (s.t - fly > 230) send(pick(s.living().filter((k) => k !== i))); } else if (s.lv[i] > 0) { calm[i] = s.t + 700; s.note(i, 'Zu früh!'); } },
        bot: (i) => i === who && s.t > think[i],
        step() {
          if (boom) { if (s.t > boom) { boom = 0; if (s.living().length > 1) start(); } return; }
          if (s.t > fuse && s.t - fly > 260) { const [x, y] = at(s, who, s.R * 0.62); s.burst(x, y, '#ffb03c', 60, 80); s.burst(x, y, '#fff', 20, 50); s.tone(90); s.score[who]--; s.note(who, 'Bumm!'); boom = s.t + 1300; if (!s.score[who]) s.out(who); }
        },
        draw() {
          fill(s, '#5b2d6e', '#1d1030'); for (let k = 0; k < 24; k++) { const a = (k * TAU) / 24; poly(c, [[s.x, s.y], [s.x + cos(a) * 120, s.y + sin(a) * 120], [s.x + cos(a + TAU / 48) * 120, s.y + sin(a + TAU / 48) * 120]], 'rgba(255,255,255,.04)'); }
          for (let i = 0; i < s.n; i++) { const [x, y] = at(s, i, s.R * 0.62), on = i === who && !boom; c.globalAlpha = s.alive[i] ? 1 : 0.25; if (on) circle(c, x, y, 13 + sin(s.t / 60), 'rgba(255,210,62,.35)'); circle(c, x, y, 10.5, s.neon[i]); circle(c, x, y, 8.4, '#2a1840'); for (let h = 0; h < s.score[i]; h++) heart(c, x + (h - (s.score[i] - 1) / 2) * 5, y, 2, '#ff5a6a'); c.globalAlpha = 1; }
          if (boom) return; const k = clamp((s.t - fly) / 230, 0, 1), to = at(s, who, s.R * 0.62), x = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * k, hot = clamp(1 - (fuse - s.t) / 9000, 0, 1), r = 6 + sin(k * PI) * 3 + sin(s.t / (120 - hot * 80)) * hot * 0.9;
          circle(c, x, y, r, '#15101c'); circle(c, x - r * 0.35, y - r * 0.35, r * 0.25, 'rgba(255,255,255,.6)'); box(c, x - 1.6, y - r - 1.6, 3.2, 2.6, 0.6, '#5a5066'); line(c, x, y - r - 1.4, x + 3, y - r - 4.4, 0.9, '#c9a46a'); star(c, x + 3.2, y - r - 5, 2 + (floor(s.t / 60) % 3) * 0.6, '#ffd23e');
        },
      };
    } },

  { id: 'scheiben', name: 'Rempelscheiben', secs: 60, how: 'Dein Pfeil dreht sich. Tippe, und deine Scheibe schießt los. Schubs die anderen vom Eis! Wer zweimal ins Wasser fällt, ist raus.',
    make(s) {
      const { c } = s, r = 6.2, R0 = s.R * 0.98, lag = Array(s.n).fill(0), d = s.ang.map((a) => ({ x: s.x + cos(a) * R0 * 0.62, y: s.y + sin(a) * R0 * 0.62, vx: 0, vy: 0, a: a + PI + rnd(-1.5, 1.5), w: random() < 0.5 ? 1 : -1, on: true, back: 0 }));
      s.hearts = 2; s.score.fill(2);
      const rim = () => R0 * (1 - 0.55 * clamp((s.t - 6000) / 34000, 0, 1));
      return {
        down(i) { const p = d[i]; if (!p.on || s.t < lag[i]) return; lag[i] = s.t + [420, 480, 560, 600, 640][s.lv[i]]; const v = [46, 45, 44, 43, 42][s.lv[i]]; p.vx += cos(p.a) * v; p.vy += sin(p.a) * v; p.w *= -1; s.tone(340 + i * 60); },
        bot(i) { const p = d[i]; if (!p.on || s.t < lag[i] + [900, 500, 200, 60, 18][s.lv[i]] || random() < 0.8) return false; const far = hypot(p.x - s.x, p.y - s.y), home = atan2(s.y - p.y, s.x - p.x); if (far > rim() * 0.62) return abs(near(p.a - home)) < 0.5; const foe = d.filter((q) => q.on && q !== p).sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0]; return foe && abs(near(p.a - atan2(foe.y - p.y, foe.x - p.x))) < 0.22; },
        step(dt) {
          const q = dt / 1000, f = 0.985 ** (dt / 16); d.forEach((p, i) => { if (!p.on) { if (p.back && s.t > p.back) { p.back = 0; const z = rim() * 0.45, g = s.ang[i]; Object.assign(p, { x: s.x + cos(g) * z, y: s.y + sin(g) * z, vx: 0, vy: 0, on: true }); } return; } p.a += p.w * [1.9, 2.3, 2.7, 3, 3.3][s.lv[i]] * q; p.vx *= f; p.vy *= f; p.x += p.vx * q; p.y += p.vy * q; });
          for (let i = 0; i < s.n; i++) for (let k = i + 1; k < s.n; k++) { const a = d[i], b = d[k]; if (!a.on || !b.on) continue; const dx = b.x - a.x, dy = b.y - a.y, g = hypot(dx, dy) || 1, o = 2 * r - g; if (o <= 0) continue; const nx = dx / g, ny = dy / g; a.x -= (nx * o) / 2; a.y -= (ny * o) / 2; b.x += (nx * o) / 2; b.y += (ny * o) / 2; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 0) { const j = v * 1.05; a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny; if (v > 12) { s.burst(a.x + nx * r, a.y + ny * r, '#fff', 10, 30); s.tone(200 + v * 3); } } }
          const gone = d.map((p, i) => i).filter((i) => d[i].on && hypot(d[i].x - s.x, d[i].y - s.y) > rim() + 1.5); gone.forEach((i) => { d[i].on = false; s.burst(d[i].x, d[i].y, s.neon[i], 40, 60); s.note(i, 'Platsch!'); s.tone(120); if (--s.score[i]) d[i].back = s.t + 1300; }); const dead = gone.filter((i) => !s.score[i]); if (dead.length) s.out(...dead);
        },
        draw() {
          fill(s, '#2f8fc4', '#0f3f6d'); for (let k = 0; k < 14; k++) oval(c, (k * 41 + s.t / 200) % s.W, (k * 29) % s.H, 6, 1, 'rgba(255,255,255,.13)');
          const z = rim(); circle(c, s.x + 1, s.y + 2, z + 1.5, 'rgba(0,0,0,.25)'); circle(c, s.x, s.y, z + 1.5, '#bfe6f7'); circle(c, s.x, s.y, z, '#eefaff'); ring(c, s.x, s.y, z * 0.55, 0.6, '#bfe6f7'); if (s.t > 7000) ring(c, s.x, s.y, z, 1, floor(s.t / 250) % 2 ? '#ff8a8a' : '#bfe6f7');
          d.forEach((p, i) => { if (!p.on) return; oval(c, p.x + 0.8, p.y + 1.2, r, r, 'rgba(15,63,109,.3)'); const x = cos(p.a), y = sin(p.a); poly(c, [[p.x + x * (r + 6.5), p.y + y * (r + 6.5)], [p.x + x * (r + 1) - y * 3.2, p.y + y * (r + 1) + x * 3.2], [p.x + x * (r + 1) + y * 3.2, p.y + y * (r + 1) - x * 3.2]], s.t < lag[i] ? '#9fb4c0' : '#1b1420'); circle(c, p.x, p.y, r, COLORS[s.ps[i].color].bg); circle(c, p.x, p.y, r * 0.7, s.neon[i]); circle(c, p.x - 1.6, p.y - 1.8, 1.4, 'rgba(255,255,255,.7)'); });
        },
      };
    } },

  { id: 'eule', name: 'Eulenschleicher', secs: 75, show: (v) => `${v} %`, how: 'Halte deinen Knopf, dann schleichst du zur Eule. Öffnet sie die Augen, lass sofort los! Wer zuerst am Schatz ist, gewinnt.',
    make(s) {
      const { c } = s, go = Array(s.n).fill(0), held = Array(s.n).fill(false), hit = Array(s.n).fill(-9999), wits = Array(s.n).fill(0); let mode = 'schlaf', next = 2200, since = 0;
      const flip = (m, ms) => { mode = m; since = s.t; next = s.t + ms; };
      return {
        down(i) { held[i] = true; }, up(i) { held[i] = false; },
        bot(i) { if (mode === 'schlaf') return s.t - since > wits[i]; if (mode === 'blinzeln') return s.t - since < wits[i]; return s.t - since < wits[i] - 520; },
        step(dt) {
          if (s.t > next) { if (mode === 'schlaf') { flip('blinzeln', 520); s.tone(300); } else if (mode === 'blinzeln') { flip('wach', rnd(900, 1700)); s.tone(700); } else { flip('schlaf', rnd(1100, 3600)); } if (mode !== 'wach') wits.forEach((_, i) => { wits[i] = rnd(150, [900, 680, 560, 480, 411][s.lv[i]]); }); }
          for (let i = 0; i < s.n; i++) {
            if (!held[i] || s.t - hit[i] < 900) continue;
            if (mode === 'wach' && s.t - since > [650, 420, 260, 170, 111][s.lv[i]]) { hit[i] = s.t; go[i] = max(0, go[i] - [0.08, 0.14, 0.2, 0.25, 0.3][s.lv[i]]); s.note(i, 'Erwischt!'); s.tone(150); continue; }
            go[i] += (dt / 1000) * [0.104, 0.102, 0.1, 0.1, 0.1][s.lv[i]]; if (go[i] >= 1) { go[i] = 1; s.burst(s.x, s.y, '#ffd23e', 50, 60); s.score.forEach((_, k) => { s.score[k] = floor(go[k] * 100); }); return s.end(); }
          }
          s.score.forEach((_, k) => { s.score[k] = floor(go[k] * 100); });
        },
        draw() {
          const up = mode === 'wach'; fill(s, up ? '#6b3a2a' : '#2f5b45', up ? '#241018' : '#0d1f24'); for (let k = 0; k < 30; k++) { const x = (k * 47.3) % s.W, y = (k * 31.7) % s.H; if (hypot(x - s.x, y - s.y) > 18) { circle(c, x, y, 2.6, 'rgba(0,0,0,.18)'); circle(c, x - 0.6, y - 0.7, 2.2, up ? '#5b3b2c' : '#2b6a48'); } }
          const base = 13; for (let i = 0; i < s.n; i++) { const [px, py] = s.pads[i].edge, a = atan2(py - s.y, px - s.x), far = hypot(px - s.x, py - s.y) - 5, X = (k) => [s.x + cos(a) * (base + (far - base) * (1 - k)), s.y + sin(a) * (base + (far - base) * (1 - k))]; for (let k = 0; k <= 8; k++) circle(c, ...X(k / 8), 1, k / 8 <= go[i] ? s.neon[i] : 'rgba(255,255,255,.25)');
            const [x, y] = X(go[i]), shake = s.t - hit[i] < 900 ? sin(s.t / 25) : 0, walk = held[i] && !shake ? sin(s.t / 70) * 0.8 : 0; oval(c, x + shake, y + 1, 5.4, 4.6, 'rgba(0,0,0,.3)'); circle(c, x + shake, y + walk, 5, s.neon[i]); const e = a + PI; for (const q of [-0.5, 0.5]) { circle(c, x + shake + cos(e + q) * 2.8, y + walk + sin(e + q) * 2.8, 1.5, '#fff'); circle(c, x + shake + cos(e + q) * 3.3, y + walk + sin(e + q) * 3.3, 0.8, '#1b1420'); } }
          circle(c, s.x, s.y, 12, up ? '#ffd23e' : '#3a2a22'); circle(c, s.x, s.y, 10.5, '#7a4b2a'); poly(c, [[s.x - 9, s.y - 5], [s.x - 8, s.y - 13], [s.x - 2, s.y - 9]], '#7a4b2a'); poly(c, [[s.x + 9, s.y - 5], [s.x + 8, s.y - 13], [s.x + 2, s.y - 9]], '#7a4b2a'); oval(c, s.x, s.y + 4, 6, 5, '#d9a066');
          for (const q of [-1, 1]) { circle(c, s.x + q * 4, s.y - 3, 3.7, up ? '#fff' : '#a87342'); if (up) circle(c, s.x + q * 4, s.y - 3, 1.9, '#1b1420'); else if (mode === 'blinzeln') { box(c, s.x + q * 4 - 2.8, s.y - 3.6, 5.6, 1.7, 0.8, '#fff'); } else line(c, s.x + q * 4 - 2.4, s.y - 2.6, s.x + q * 4 + 2.4, s.y - 2.6, 0.7, '#3a2a22'); } poly(c, [[s.x - 1.5, s.y - 1], [s.x + 1.5, s.y - 1], [s.x, s.y + 2.4]], '#ffb03c');
        },
      };
    } },

  { id: 'blitz', name: 'Blitzfinger', secs: 60, how: 'Tippe so schnell du kannst, aber nur beim goldenen Stern. Wer zuerst 4 Sterne hat, gewinnt.',
    make(s) {
      const { c } = s, taps = new Map(), plan = Array(s.n).fill(0), LEAD = [480, 300, 120, 0, 0]; let kind = -1, from = 0, next = 1200, shut = 0, flash = null, last = [];
      const signs = [(r) => star(c, 0, 0, r, '#ffd23e'), (r) => star(c, 0, 0, r, '#7fb2ff'), (r) => { circle(c, 0, 0, r * 0.85, '#ffd23e'); circle(c, r * 0.4, -r * 0.2, r * 0.7, '#2b1b52'); }, (r) => { circle(c, 0, r * 0.1, r * 0.75, '#e2473a'); oval(c, r * 0.2, -r * 0.75, r * 0.28, r * 0.13, '#4be07a', -0.6); }, (r) => heart(c, 0, 0, r * 0.8, '#ff6fa5'), (r) => { circle(c, 0, 0, r * 0.6, '#ffd23e'); for (let k = 0; k < 8; k++) line(c, cos(k * TAU / 8) * r * 0.75, sin(k * TAU / 8) * r * 0.75, cos(k * TAU / 8) * r, sin(k * TAU / 8) * r, r * 0.12, '#ffd23e'); }];
      const judge = () => { // Jüngere bekommen beim Vergleich einen kleinen Vorsprung
        const best = [...taps].sort((a, b) => a[1] - b[1])[0]; if (!best) return; const i = best[0]; s.score[i]++; s.note(i, '+1'); s.tone(880); flash = { i, at: s.t }; s.burst(s.x, s.y, s.neon[i], 40, 60); kind = -1; next = s.t + rnd(900, 1700); taps.clear(); shut = 0; if (s.score[i] >= 4) s.end();
      };
      return {
        down(i) { if (kind === 0) { if (!taps.has(i)) taps.set(i, s.t - from - LEAD[s.lv[i]]); shut ||= s.t + 200; } else if (kind > 0 && s.t - from > 60) { if (s.lv[i] > 0 && s.score[i]) s.score[i]--; s.note(i, 'Falsch!'); s.tone(150); } },
        bot: (i) => kind === 0 && s.t - from > plan[i],
        step() {
          if (shut && s.t > shut) return judge(); if (shut || s.t < next) return;
          if (kind < 0) { const same = last.length > 2 && last.every(Boolean); kind = same || random() < 0.4 ? 0 : 1 + floor(random() * 5); last = [...last.slice(-2), kind]; from = s.t; next = s.t + (kind ? rnd(650, 1000) : 2600); s.tone(kind ? 330 : 520); plan.forEach((_, i) => { plan[i] = rnd(0.75, 1.35) * [950, 720, 520, 400, 308][s.lv[i]]; }); } else { kind = -1; next = s.t + rnd(500, 1500); }
        },
        draw() {
          fill(s, '#43307a', '#150d2b'); if (flash && s.t - flash.at < 500) { c.globalAlpha = 0.5 * (1 - (s.t - flash.at) / 500); c.fillStyle = s.neon[flash.i]; c.fillRect(0, 0, s.W, s.H); c.globalAlpha = 1; }
          const r = s.R * 0.62; circle(c, s.x, s.y, r * 1.35, 'rgba(255,255,255,.08)'); circle(c, s.x, s.y, r * 1.2, '#2b1b52'); ring(c, s.x, s.y, r * 1.2, 1.2, '#ffd23e'); if (kind >= 0) { const k = clamp((s.t - from) / 90, 0.4, 1); c.save(); c.translate(s.x, s.y); signs[kind](r * 0.9 * k); c.restore(); } else for (let k = 0; k < 3; k++) circle(c, s.x + (k - 1) * 6, s.y + sin(s.t / 160 + k) * 1.5, 1.6, 'rgba(255,255,255,.5)');
          for (let i = 0; i < s.n; i++) for (let k = 0; k < 4; k++) { const a = s.ang[i] + (k - 1.5) * 0.17; star(c, s.x + cos(a) * r * 1.55, s.y + sin(a) * r * 1.55, 2.5, k < s.score[i] ? s.neon[i] : 'rgba(255,255,255,.16)'); }
        },
      };
    } },

  { id: 'ballon', name: 'Ballonpumper', secs: 75, how: 'Halte deinen Knopf, dann wächst dein Ballon. Lass los, bevor er platzt! Der größte Ballon bekommt die meisten Punkte. Fünf Runden.',
    make(s) {
      const { c } = s; let b, round = 0, from = 0, pause = 0; const cue = [0.34, 0.24, 0.16, 0.11, 0.076];
      const start = () => { round++; from = s.t; pause = 0; b = s.ang.map((_, i) => ({ r: 0.18, top: rnd(0.55, 1), st: 'bereit', nerve: rnd(-0.03, cue[s.lv[i]] * 1.1) })); }; start();
      return {
        down(i) { if (b[i].st === 'bereit' && !pause) b[i].st = 'pumpt'; }, up(i) { if (b[i].st === 'pumpt') { b[i].st = 'fest'; s.tone(600); } },
        bot: (i) => !pause && (b[i].st === 'bereit' ? s.t - from > 400 : b[i].st === 'pumpt' && b[i].r < b[i].top - b[i].nerve),
        step(dt) {
          if (pause) { if (s.t > pause) { if (round >= 5) return s.end(); start(); } return; }
          b.forEach((k, i) => { if (k.st !== 'pumpt') return; k.r += (dt / 1000) * 0.21; if (k.r >= k.top) { k.st = 'weg'; const [x, y] = at(s, i, s.R * 0.6); s.burst(x, y, s.neon[i], 40, 70); s.note(i, 'Peng!'); s.tone(110); } });
          if (s.t - from > 5000) b.forEach((k) => { if (k.st === 'bereit') k.st = 'fest'; });
          if (b.every((k) => k.st === 'fest' || k.st === 'weg')) { const order = b.map((k, i) => i).filter((i) => b[i].st === 'fest' && b[i].r > 0.19).sort((p, q) => b[q].r - b[p].r); order.forEach((i, k) => { const n = max(0, s.n - 1 - k); if (n) { s.score[i] += n; s.note(i, `+${n}`); } }); if (order.length) s.tone(880); pause = s.t + 1600; }
        },
        draw() {
          fill(s, '#ffd9ec', '#e98bb8'); for (let k = 0; k < 40; k++) circle(c, (k * 53.7) % s.W, (k * 37.1) % s.H, 1 + (k % 3) * 0.5, ['#ffd23e', '#4aa3ff', '#fff', '#4be07a'][k % 4]);
          for (let k = 0; k < 5; k++) circle(c, s.x + (k - 2) * 4.5, s.y, 1.5, k < round ? '#8e2c86' : 'rgba(142,44,134,.25)');
          b.forEach((k, i) => { const [x, y] = at(s, i, s.R * 0.6); if (k.st === 'weg') { for (let q = 0; q < 5; q++) line(c, x, y, x + cos(q * 1.3) * 4, y + sin(q * 1.3) * 4, 1.2, s.neon[i]); return; } const hot = clamp((k.r - k.top + cue[s.lv[i]]) / cue[s.lv[i]], 0, 1), r = k.r * s.R * 0.44 + 2, w = k.st === 'pumpt' && hot ? sin(s.t / 22) * hot * 1.6 : 0; line(c, x, y + r, x + sin(s.t / 300 + i) * 2, y + r + 7, 0.6, '#7a4b60'); oval(c, x + w, y, r * 0.93, r, COLORS[s.ps[i].color].bg); c.globalAlpha = hot; oval(c, x + w, y, r * 0.93, r, '#ff2d2d'); c.globalAlpha = 1; oval(c, x + w - r * 0.35, y - r * 0.4, r * 0.18, r * 0.26, 'rgba(255,255,255,.7)', 0.5); if (k.st === 'fest') { circle(c, x, y, 3.2, '#fff'); line(c, x - 1.4, y, x - 0.3, y + 1.2, 0.8, '#1f7a3a'); line(c, x - 0.3, y + 1.2, x + 1.7, y - 1.4, 0.8, '#1f7a3a'); } });
        },
      };
    } },

  { id: 'kurven', name: 'Lichtkurven', secs: 75, how: 'Du fährst von selbst geradeaus. Halte den Knopf, um eine Kurve zu fahren. Berühre keine fremde Spur und nicht den Rand!',
    make(s) {
      const { c } = s, { F } = s, h = s.ang.map((a) => ({ x: s.x + cos(a) * min(F.w, F.h) * 0.36, y: s.y + sin(a) * min(F.w, F.h) * 0.36, a: a + PI / 2 + rnd(-0.6, 0.6), on: true, trail: [], push: false, mind: 0, act: false }));
      const cut = () => clamp((s.t - 18000) / 30000, 0, 1) * min(F.w, F.h) * 0.36, len = () => 34 + min(90, s.t / 330);
      const bad = (x, y, i, gap = 2.1) => { const k = cut(); if (x < F.x + k + 1.2 || x > F.x + F.w - k - 1.2 || y < F.y + k + 1.2 || y > F.y + F.h - k - 1.2) return 'rand'; return h.some((o, q) => q !== i && o.trail.some(([p, r]) => abs(p - x) < gap && abs(r - y) < gap)) ? 'spur' : ''; };
      return {
        down(i) { h[i].push = true; }, up(i) { h[i].push = false; },
        bot(i) { const p = h[i]; if (!p.on) return false; if (s.t > p.mind) { const far = (turn) => { let x = p.x, y = p.y, a = p.a, n = 0; for (; n < 16; n++) { if (turn && n < turn) a += 0.24; x += cos(a) * 2; y += sin(a) * 2; if (bad(x, y, i, 3)) break; } return n; }; const a = far(0), b = max(far(6), far(12)); p.act = a < 14 && b >= a; p.mind = s.t + [220, 140, 80, 50, 31][s.lv[i]] * rnd(0.5, 2); } return p.act; },
        step(dt) {
          const q = dt / 1000, gone = [];
          h.forEach((p, i) => { if (!p.on) return; const v = [15, 17, 19, 21, 23][min(...s.lv)] + s.t / 9000; if (p.push) p.a += [2.7, 2.6, 2.5, 2.4, 2.3][s.lv[i]] * q; p.x += cos(p.a) * v * q; p.y += sin(p.a) * v * q; const l = p.trail[p.trail.length - 1]; if (!l || hypot(l[0] - p.x, l[1] - p.y) > 1) p.trail.push([p.x, p.y]); while (p.trail.length > len()) p.trail.shift(); });
          h.forEach((p, i) => { if (!p.on) return; const why = bad(p.x, p.y, i); if (!why) return; if (why === 'rand' && s.lv[i] === 0) { const k = cut() + 1.4; p.x = clamp(p.x, F.x + k, F.x + F.w - k); p.y = clamp(p.y, F.y + k, F.y + F.h - k); p.a = atan2(s.y - p.y, s.x - p.x); return; } gone.push(i); }); // Die Jüngsten prallen am Rand ab
          gone.forEach((i) => { h[i].on = false; s.burst(h[i].x, h[i].y, s.neon[i], 40, 50); s.note(i, 'Raus!'); s.tone(130); h[i].trail = []; }); if (gone.length) s.out(...gone);
        },
        draw() {
          c.fillStyle = '#0b0a24'; c.fillRect(0, 0, s.W, s.H); const k = cut(); c.strokeStyle = 'rgba(110,140,255,.14)'; c.lineWidth = 0.3; c.beginPath(); for (let x = F.x; x < F.x + F.w; x += 6) { c.moveTo(x, F.y); c.lineTo(x, F.y + F.h); } for (let y = F.y; y < F.y + F.h; y += 6) { c.moveTo(F.x, y); c.lineTo(F.x + F.w, y); } c.stroke();
          c.strokeStyle = k ? '#ff6a6a' : '#7fa0ff'; c.lineWidth = 1; c.strokeRect(F.x + k, F.y + k, F.w - 2 * k, F.h - 2 * k);
          h.forEach((p, i) => { if (!p.on) return; for (const [w, al] of [[3.6, 0.28], [1.7, 1]]) { c.globalAlpha = al; c.strokeStyle = s.neon[i]; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.trail.forEach(([x, y], q) => (q ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(p.x, p.y); c.stroke(); } c.globalAlpha = 1; circle(c, p.x, p.y, 2.2, '#fff'); poly(c, [[p.x + cos(p.a) * 5, p.y + sin(p.a) * 5], [p.x + cos(p.a + 1.6) * 2, p.y + sin(p.a + 1.6) * 2], [p.x + cos(p.a - 1.6) * 2, p.y + sin(p.a - 1.6) * 2]], '#fff'); });
        },
      };
    } },

  { id: 'seil', name: 'Springseil', secs: 70, how: 'Der Balken dreht sich im Kreis. Tippe, um darüber zu springen. Bei jedem Stolpern verlierst du ein Herz.',
    make(s) {
      const { c } = s, AIR = [820, 700, 600, 520, 451], jump = Array(s.n).fill(-9999), hurt = Array(s.n).fill(-9999), slip = Array(s.n).fill(0); let a = s.ang[0] + TAU / s.n / 2, dir = random() < 0.5 ? 1 : -1, turn = 7000, warn = 0;
      s.score.forEach((_, i) => { s.score[i] = [5, 4, 3, 3, 3][s.lv[i]]; }); s.hearts = [...s.score]; const speed = () => 1.5 + min(4.2, s.t / 8000), high = (i) => { const k = (s.t - jump[i]) / AIR[s.lv[i]]; return k > 0 && k < 1 ? sin(k * PI) : 0; };
      return {
        down(i) { if (s.t - jump[i] > AIR[s.lv[i]] + 120) { jump[i] = s.t; slip[i] = rnd(-1, 1) * [0.42, 0.34, 0.26, 0.2, 0.154][s.lv[i]]; s.tone(420 + i * 50); } },
        bot(i) { const to = near((s.ang[i] - a) * dir); return to > 0 && (to / speed()) * 1000 < AIR[s.lv[i]] * (0.5 + slip[i] * (1 + s.t / 45000)); },
        step(dt) {
          if (s.t > turn) { if (!warn) { warn = s.t + 700; s.tone(250); } else if (s.t > warn) { dir *= -1; warn = 0; turn = s.t + rnd(3500, 7000); } }
          const d = dir * speed() * (warn ? 0.35 : 1) * (dt / 1000), old = a; a += d; const gone = [];
          for (let i = 0; i < s.n; i++) { if (!s.alive[i]) continue; const p = near(s.ang[i] - old) * dir; if (p > 0 && p <= abs(d) && high(i) < 0.22 && s.t - hurt[i] > 700) { hurt[i] = s.t; s.score[i]--; s.note(i, 'Autsch!'); s.tone(150); if (!s.score[i]) gone.push(i); } }
          if (gone.length) s.out(...gone);
        },
        draw() {
          fill(s, '#ffcf7a', '#e07a3a'); circle(c, s.x, s.y, s.R * 0.97, '#c9622a'); circle(c, s.x, s.y, s.R * 0.93, '#f7dfae'); for (let k = 0; k < 24; k++) { const q = (k * TAU) / 24; circle(c, s.x + cos(q) * s.R * 0.95, s.y + sin(q) * s.R * 0.95, 0.9, floor(s.t / 200 + k) % 2 ? '#fff' : '#ffd23e'); } ring(c, s.x, s.y, s.R * 0.68, 0.7, '#e9c78a');
          const bx = cos(a), by = sin(a), l = s.R * 0.9; line(c, s.x + 0.8, s.y + 1.4, s.x + bx * l + 0.8, s.y + by * l + 1.4, 3.6, 'rgba(90,40,10,.25)'); line(c, s.x, s.y, s.x + bx * l, s.y + by * l, 3.4, warn && floor(s.t / 90) % 2 ? '#ffd23e' : '#d8322f'); for (let k = 1; k < 5; k++) circle(c, s.x + bx * l * k / 5, s.y + by * l * k / 5, 1, '#fff');
          circle(c, s.x, s.y, 5, '#1b1420'); circle(c, s.x, s.y, 3, '#ffd23e');
          for (let i = 0; i < s.n; i++) { if (!s.alive[i]) continue; const [x, y] = at(s, i, s.R * 0.68), z = high(i), bl = s.t - hurt[i] < 700 && floor(s.t / 80) % 2; oval(c, x, y, 5 - z * 1.4, 4.4 - z * 1.2, 'rgba(90,40,10,.3)'); if (bl) continue; const Y = y - z * 9, r = 5 + z * 1.2; circle(c, x, Y, r, COLORS[s.ps[i].color].bg); circle(c, x, Y, r * 0.75, s.neon[i]); circle(c, x - 1.6, Y - 0.8, 1.2, '#fff'); circle(c, x + 1.6, Y - 0.8, 1.2, '#fff'); circle(c, x - 1.6, Y - 0.8, 0.6, '#1b1420'); circle(c, x + 1.6, Y - 0.8, 0.6, '#1b1420'); }
        },
      };
    } },

  { id: 'karussell', name: 'Goldkarussell', secs: 40, how: 'Münzen und Edelsteine fahren an dir vorbei. Tippe, wenn etwas direkt vor dir ist. Finger weg von den Bomben!',
    make(s) {
      const { c } = s, N = 11, REACH = [0.3, 0.25, 0.21, 0.18, 0.154], grab = Array(s.n).fill(-9999), eye = s.lv.map(() => 0), r = () => s.R * 0.62; let a = 0, dir = 1, turn = 9000; const kind = () => { const q = random(); return q < 0.24 ? 'bombe' : q < 0.4 ? 'stein' : 'gold'; }, slot = Array.from({ length: N }, () => ({ k: kind(), at: 0 }));
      const front = (i) => { let best = null; slot.forEach((o, q) => { if (o.at > s.t) return; const d = abs(near(a + (q * TAU) / N - s.ang[i])); if (!best || d < best.d) best = { o, d, q }; }); return best; };
      return {
        down(i) {
          if (s.t - grab[i] < 420) return; grab[i] = s.t; const f = front(i); if (!f || f.d > REACH[s.lv[i]]) { s.tone(220); return; } const n = { gold: s.lv[i] < 2 ? 2 : 1, stein: s.lv[i] < 1 ? 4 : 3, bombe: s.lv[i] ? -2 : 0 }[f.o.k], [x, y] = at(s, i, r());
          s.score[i] = max(0, s.score[i] + n); s.note(i, n > 0 ? `+${n}` : n ? `−${-n}` : 'Puh!'); s.burst(x, y, { gold: '#ffd23e', stein: '#5ff0ff', bombe: '#ff6a3a' }[f.o.k], 16, 40); s.tone(n > 0 ? 700 + n * 80 : 130); f.o.at = s.t + 1500; f.o.k = kind(); },
        bot(i) { if (s.t < eye[i]) return false; const f = front(i), ok = f && f.d < REACH[s.lv[i]] * 0.8; if (ok) eye[i] = s.t + [1300, 900, 600, 430, 308][s.lv[i]] * rnd(0.7, 1.4); return ok && (f.o.k !== 'bombe' || random() < [0.3, 0.2, 0.1, 0.04, 0.016][s.lv[i]]); },
        step(dt) { a += dir * (0.65 + s.t / 45000) * (dt / 1000); if (s.t > turn) { dir *= -1; turn = s.t + rnd(4000, 8000); s.tone(300); } },
        draw() {
          fill(s, '#1f6f6a', '#0c2f3a'); circle(c, s.x, s.y, s.R * 0.88, '#0a2630'); ring(c, s.x, s.y, r(), 13, '#8a5a34'); ring(c, s.x, s.y, r(), 10.5, '#b57a47'); for (let k = 0; k < 40; k++) { const q = a + (k * TAU) / 40; line(c, s.x + cos(q) * (r() - 5), s.y + sin(q) * (r() - 5), s.x + cos(q) * (r() + 5), s.y + sin(q) * (r() + 5), 0.4, '#8a5a34'); }
          drawEmil(c, s.x - 1, s.y + 10, 0.17, s.t / 300, true);
          for (let i = 0; i < s.n; i++) { const k = clamp(1 - (s.t - grab[i]) / 260, 0, 1), w = REACH[s.lv[i]], g = s.ang[i]; c.strokeStyle = s.neon[i]; c.lineWidth = 1.6 + k * 2.4; c.beginPath(); c.arc(s.x, s.y, r() + 7.6 - k * 5, g - w, g + w); c.stroke(); }
          slot.forEach((o, q) => { if (o.at > s.t) return; const g = a + (q * TAU) / N, x = s.x + cos(g) * r(), y = s.y + sin(g) * r(), z = min(1, (s.t - o.at) / 250 + 0.2); if (o.k === 'gold') { circle(c, x, y, 3.8 * z, '#c98a10'); circle(c, x, y, 3.2 * z, '#ffd23e'); star(c, x, y, 2 * z, '#fff3b0'); } else if (o.k === 'stein') { poly(c, [[x, y + 4.6 * z], [x - 4.4 * z, y - 1 * z], [x - 2.4 * z, y - 3.8 * z], [x + 2.4 * z, y - 3.8 * z], [x + 4.4 * z, y - 1 * z]], '#2fd3ea'); poly(c, [[x, y + 4.6 * z], [x - 1.6 * z, y - 1 * z], [x + 1.6 * z, y - 1 * z]], '#c8fbff'); } else { circle(c, x, y + 0.6, 3.7 * z, '#15101c'); line(c, x + 1.5, y - 2.4, x + 3, y - 4.6, 0.7, '#c9a46a'); circle(c, x + 3.1, y - 4.8, 1, floor(s.t / 90) % 2 ? '#ff6a3a' : '#ffd23e'); } });
        },
      };
    } },

  { id: 'rennbahn', name: 'Rennbahn', secs: 75, show: (v) => `Runde ${min(5, floor(v) + 1)}`, how: 'Halte den Knopf, um Gas zu geben. Leuchtet dein Tacho rot, bist du zu schnell für die Kurve: loslassen, sonst fliegst du raus! Fünf Runden.',
    make(s) {
      const { c } = s, { F } = s, tall = F.h > F.w, A = tall ? F.h : F.w, B = tall ? F.w : F.h, lane = s.n > 4 ? 2.9 : 3.7, tiny = lane / 3.7, rim = max(9, (s.n * lane + 3) / 2 + 1.4), r = min(B / 2 - rim, A / 2 - 20), half = A / 2 - r - rim, bend = PI * r, L = 4 * half + 2 * bend, LAPS = 5;
      const car = s.ang.map((_, i) => ({ d: 0, v: 0, gas: false, off: 0, k: (i - (s.n - 1) / 2) * lane, err: 0, slip: 0, warn: 0, beep: 0 })), SAFE = [33.5, 34, 34, 34, 34], TOP = [39, 46, 52, 58, 64];
      // Strecke um die Mitte: gerade, Bogen, gerade, Bogen. Ergibt Ort, Richtung und ob es eine Kurve ist
      const spot = (d, k) => { d = ((d % L) + L) % L; let x, y, a, curve = false; const q = r + k; if (d < 2 * half) { x = -half + d; y = -q; a = 0; } else if (d < 2 * half + bend) { const g = (d - 2 * half) / r - PI / 2; x = half + cos(g) * q; y = sin(g) * q; a = g + PI / 2; curve = true; } else if (d < 4 * half + bend) { x = half - (d - 2 * half - bend); y = q; a = PI; } else { const g = (d - 4 * half - bend) / r + PI / 2; x = -half + cos(g) * q; y = sin(g) * q; a = g + PI / 2; curve = true; } return tall ? { x: s.x - y, y: s.y + x, a: a + PI / 2, curve } : { x: s.x + x, y: s.y + y, a, curve }; };
      // Wie weit es bis zur nächsten Kurve ist, und ob der Bremsweg noch reicht: 0 alles gut, 1 gleich vom Gas, 2 zu schnell
      const ahead = (d) => { d = ((d % L) + L) % (L / 2); return d < 2 * half ? 2 * half - d : 0; }, danger = (p, l) => { const need = max(0, p.v ** 2 - SAFE[l] ** 2) / 96, way = ahead(p.d); return !need ? 0 : way < need + p.v * 0.12 ? 2 : way < need + p.v * 0.55 ? 1 : 0; }, HUE = ['#4be07a', '#ffd23e', '#ff3b30'];
      // Die Tachos stehen innen in einer Reihe, jeder zu seinem Platz gedreht
      const inner = r - (s.n * lane + 3) / 2 - 2.5, room = 2 * (half + inner), size = min(inner * 0.8, room / s.n / 2.3), row = s.pads.map((p, i) => i).sort((a, b) => (tall ? s.pads[a].y - s.pads[b].y || s.pads[a].x - s.pads[b].x : s.pads[a].x - s.pads[b].x || s.pads[a].y - s.pads[b].y));
      const dial = (i) => {
        const p = car[i], l = s.lv[i], k = (row.indexOf(i) - (s.n - 1) / 2) * (room / s.n), A0 = PI * 0.8, A1 = PI * 2.2, to = (v) => A0 + (A1 - A0) * min(1, v / TOP[l]), blink = p.warn === 2 && floor(s.t / 90) % 2, bow = (a, b, f, w) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(0, 0, size * 0.74, a, b); c.stroke(); };
        c.save(); c.translate(s.x + (tall ? 0 : k), s.y + (tall ? k : 0)); c.rotate((s.pads[i].side * TAU) / 4); circle(c, 0, 0, size, s.neon[i]); circle(c, 0, 0, size * 0.9, p.warn === 2 ? (blink ? '#ff3b30' : '#7a1210') : '#1b1420'); bow(A0, to(SAFE[l]), '#4be07a', size * 0.17); bow(to(SAFE[l]), A1, blink ? '#fff' : '#ff3b30', size * 0.17);
        const g = to(p.v); c.strokeStyle = '#fff'; c.lineWidth = size * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(g) * size * 0.62, sin(g) * size * 0.62); c.stroke(); circle(c, 0, 0, size * 0.13, '#fff'); if (p.warn) { poly(c, [[0, size * 0.24], [-size * 0.3, size * 0.76], [size * 0.3, size * 0.76]], '#ffd23e'); box(c, -size * 0.04, size * 0.42, size * 0.08, size * 0.17, 0.1, '#1b1420'); circle(c, 0, size * 0.67, size * 0.045, '#1b1420'); } c.restore();
      };
      const road = (w, f, dash) => { c.save(); c.translate(s.x, s.y); if (tall) c.rotate(PI / 2); c.strokeStyle = f; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.roundRect(-half - r, -r, 2 * (half + r), 2 * r, r); c.stroke(); c.restore(); };
      return {
        down(i) { car[i].gas = true; }, up(i) { car[i].gas = false; },
        bot(i) { const p = car[i], l = s.lv[i], room = (p.v ** 2 - (SAFE[l] * 0.93) ** 2) / 96 + 1 + p.err; return !(spot(p.d, 0).curve ? p.v > SAFE[l] * (0.94 - p.err * 0.02) : spot(p.d + max(0, room), 0).curve && p.v > SAFE[l] * 0.92); },
        step(dt) {
          const q = dt / 1000; let win = false;
          car.forEach((p, i) => {
            if (p.off) { if (s.t < p.off) return; p.off = 0; p.v = p.slip = 0; } const l = s.lv[i], was = floor(p.d / L); p.v = clamp(p.v + (p.gas ? 24 : -48) * q, 0, TOP[l]); p.d += p.v * q; const now = spot(p.d, p.k); s.score[i] = floor(min(LAPS, p.d / L) * 100) / 100;
            if (floor(p.d / L) > was) { p.err = rnd(-1, 1.5) * [2, 1.5, 1, 0.6, 0.36][l]; if (p.d < LAPS * L) { s.note(i, `Runde ${floor(p.d / L) + 1}`); s.tone(600); } }
            // Zu schnell in der Kurve rutscht das Auto erst. Erst wenn es ganz außen ist, fliegt es raus
            const fast = p.v / SAFE[l] - 1; p.slip = now.curve && fast > 0 ? p.slip + (0.5 + fast * 4) * q : max(0, p.slip - 2 * q); p.warn = danger(p, l); if (p.warn && s.t > p.beep) { p.beep = s.t + (p.warn === 2 ? 110 : 240); s.tone(p.warn === 2 ? 1150 + i * 70 : 760 + i * 50); }
            if (p.slip >= 1) { p.warn = p.v = 0; p.off = s.t + [700, 1000, 1200, 1400, 1600][l]; s.burst(now.x, now.y, '#fff', 26, 45); s.note(i, 'Rausgeflogen!'); s.tone(120); } if (p.d >= LAPS * L) win = true;
          });
          if (win) s.end();
        },
        warn: (i) => car[i].warn,
        draw() {
          fill(s, '#58a860', '#2c6b43'); for (let k = 0; k < 26; k++) oval(c, (k * 61.3) % s.W, (k * 43.9) % s.H, 3, 1.4, 'rgba(255,255,255,.07)'); const w = s.n * lane + 3; road(w + 2.6, '#fff'); road(w + 2.6, '#d8322f', [4, 4]); road(w, '#3b3745'); for (let i = 0; i < s.n; i++) { c.globalAlpha = 0.45; c.save(); c.translate(s.x, s.y); if (tall) c.rotate(PI / 2); c.strokeStyle = s.neon[i]; c.lineWidth = 0.5; const q = r + car[i].k; c.beginPath(); c.roundRect(-half - q, -q, 2 * (half + q), 2 * q, q); c.stroke(); c.restore(); c.globalAlpha = 1; }
          // Die nächste Kurve leuchtet auf der eigenen Spur, sobald man dafür zu schnell ist
          car.forEach((p, i) => { if (!p.warn || p.off) return; const from = floor(p.d / (L / 2)) * (L / 2) + 2 * half; c.strokeStyle = HUE[p.warn]; c.lineWidth = 2.4; c.globalAlpha = p.warn === 2 && floor(s.t / 90) % 2 ? 1 : 0.6; c.beginPath(); for (let g = 0; g <= 24; g++) { const o = spot(from + (bend * min(23.99, g)) / 24, p.k); c[g ? 'lineTo' : 'moveTo'](o.x, o.y); } c.stroke(); c.globalAlpha = 1; });
          for (let i = 0; i < s.n; i++) dial(i);
          const z = spot(0, 0); c.save(); c.translate(z.x, z.y); c.rotate(z.a); for (let k = 0; k < w; k += 1.6) for (const q of [0, 1]) { c.fillStyle = (floor(k / 1.6) + q) % 2 ? '#fff' : '#1b1420'; c.fillRect(q * 1.6 - 1.6, k - w / 2, 1.6, min(1.6, w - k)); } c.restore();
          car.forEach((p, i) => { const o = spot(p.d, p.k + p.slip * 5), spin = p.off ? (p.off - s.t) / 90 : p.slip ? 0.15 + p.slip * 0.5 + sin(s.t / 35) * 0.12 : 0; if (p.slip && !p.off) for (let k = 0; k < 4; k++) circle(c, o.x - cos(o.a) * (4 + k * 2) + rnd(-1, 1), o.y - sin(o.a) * (4 + k * 2) + rnd(-1, 1), 1 + k * 0.5, 'rgba(255,255,255,.4)'); if (p.warn && !p.off) ring(c, o.x, o.y, 6.2 + sin(s.t / 60) * 0.5, 1.2, HUE[p.warn]); c.save(); c.translate(o.x, o.y); c.rotate(o.a + spin); c.scale(tiny, tiny); if (p.gas && !p.off) poly(c, [[-4.4, -1], [-7 - random() * 1.5, 0], [-4.4, 1]], '#ffb03c'); box(c, -4.4, -2, 8.8, 4, 1.4, '#fff'); box(c, -4, -1.65, 8, 3.3, 1.2, COLORS[s.ps[i].color].bg); box(c, -0.6, -1.3, 2.4, 2.6, 0.6, '#1b2440'); box(c, -3.8, -1.6, 1.1, 3.2, 0.3, s.neon[i]); c.restore(); });
        },
      };
    } },

  { id: 'farbe', name: 'Farbrausch', secs: 40, how: 'Deine Rolle malt den Boden an. Tippe, um nach rechts abzubiegen. Am Ende gewinnt die größte Farbfläche.',
    make(s) {
      const { c } = s, { F } = s, Z = 3.2, nx = floor(F.w / Z), ny = floor(F.h / Z), ox = F.x + (F.w - nx * Z) / 2, oy = F.y + (F.h - ny * Z) / 2, cell = new Int8Array(nx * ny).fill(-1), WIDE = [3.9, 3.6, 3.3, 3.1, 2.91]; let gift = null, next = 5000;
      const p = s.ang.map((a) => ({ x: s.x + cos(a) * F.w * 0.36, y: s.y + sin(a) * F.h * 0.36, d: ((Math.round(a / (PI / 2)) + 3) % 4 + 4) % 4, mind: 0, act: 0 })), D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const paint = (x, y, r, i) => { for (let gy = max(0, floor((y - r - oy) / Z)); gy <= min(ny - 1, floor((y + r - oy) / Z)); gy++) for (let gx = max(0, floor((x - r - ox) / Z)); gx <= min(nx - 1, floor((x + r - ox) / Z)); gx++) if (hypot(ox + (gx + 0.5) * Z - x, oy + (gy + 0.5) * Z - y) < r) cell[gy * nx + gx] = i; };
      const count = () => { s.score.fill(0); for (const v of cell) if (v >= 0) s.score[v]++; };
      return {
        down(i) { p[i].d = (p[i].d + 1) % 4; s.tone(360 + i * 40); },
        bot(i) { const k = p[i]; if (s.t < k.mind) return false; k.mind = s.t + [900, 600, 380, 260, 178][s.lv[i]] * rnd(0.6, 1.4); const look = (d) => { let n = 0; for (let q = 2; q < 9; q++) { const gx = floor((k.x + D[d][0] * q * Z - ox) / Z), gy = floor((k.y + D[d][1] * q * Z - oy) / Z); if (gx < 0 || gy < 0 || gx >= nx || gy >= ny) n -= 0.4; else if (cell[gy * nx + gx] !== i) n++; } return n; }; return look((k.d + 1) % 4) > look(k.d) + 0.5; },
        step(dt) {
          const v = (24 * dt) / 1000; p.forEach((k, i) => { let x = k.x + D[k.d][0] * v, y = k.y + D[k.d][1] * v; const e = 2.4; if (x < ox + e || x > ox + nx * Z - e || y < oy + e || y > oy + ny * Z - e) { k.d = (k.d + 1) % 4; x = clamp(x, ox + e, ox + nx * Z - e); y = clamp(y, oy + e, oy + ny * Z - e); } k.x = x; k.y = y; paint(x, y, WIDE[s.lv[i]], i); if (gift && hypot(gift.x - x, gift.y - y) < 6) { paint(gift.x, gift.y, 14, i); s.burst(gift.x, gift.y, s.neon[i], 50, 80); s.note(i, 'Platsch!'); s.tone(800); gift = null; next = s.t + 4500; } });
          if (!gift && s.t > next) gift = { x: rnd(ox + 12, ox + nx * Z - 12), y: rnd(oy + 12, oy + ny * Z - 12) }; count();
        },
        draw() {
          c.fillStyle = '#3a3346'; c.fillRect(0, 0, s.W, s.H); box(c, ox - 1, oy - 1, nx * Z + 2, ny * Z + 2, 2, '#f6f1ea'); c.fillStyle = 'rgba(0,0,0,.05)'; for (let g = 0; g < nx * ny; g++) if ((g % nx + floor(g / nx)) % 2) c.fillRect(ox + (g % nx) * Z, oy + floor(g / nx) * Z, Z, Z);
          for (let i = 0; i < s.n; i++) { c.fillStyle = s.neon[i]; c.beginPath(); for (let g = 0; g < cell.length; g++) if (cell[g] === i) c.rect(ox + (g % nx) * Z - 0.05, oy + floor(g / nx) * Z - 0.05, Z + 0.1, Z + 0.1); c.fill(); }
          if (gift) { const z = 4 + sin(s.t / 120) * 0.5; circle(c, gift.x, gift.y, z + 1, '#1b1420'); s.neon.forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.moveTo(gift.x, gift.y); c.arc(gift.x, gift.y, z, (i * TAU) / s.n, ((i + 1) * TAU) / s.n); c.fill(); }); star(c, gift.x, gift.y, 2, '#fff'); }
          p.forEach((k, i) => { const [dx, dy] = D[k.d]; c.save(); c.translate(k.x, k.y); c.rotate(atan2(dy, dx)); box(c, -4.8, -4.8, 9.6, 9.6, 3, 'rgba(0,0,0,.2)'); box(c, 0.6, -4.4, 3.4, 8.8, 1.4, '#fff'); box(c, 1.1, -4, 2.4, 8, 1, COLORS[s.ps[i].color].bg); circle(c, -1.6, 0, 3, '#1b1420'); circle(c, -1.6, 0, 2.3, COLORS[s.ps[i].color].bg); poly(c, [[8.4, 0], [5.4, -2], [5.4, 2]], '#1b1420'); c.restore(); });
        },
      };
    } },
  ...RUNDE2,
];
function heart(c, x, y, r, f) { circle(c, x - r * 0.5, y - r * 0.25, r * 0.58, f); circle(c, x + r * 0.5, y - r * 0.25, r * 0.58, f); poly(c, [[x - r * 1.03, y], [x + r * 1.03, y], [x, y + r * 1.1]], f); }

// Plätze am Bildschirmrand. seats: [{ side: 0 unten, 1 links, 2 oben, 3 rechts, at: 0 bis 1 }], Ergebnis in Hundertsteln der kurzen Seite
export const DEEP = 17;
export function padsFor(seats, W, H) {
  const pads = seats.map((p, i) => {
    const L = p.side % 2 ? H : W, same = seats.map((q, k) => ({ ...q, k })).filter((q) => q.side === p.side).sort((a, b) => a.at - b.at || a.k - b.k), nth = same.findIndex((q) => q.k === i), room = (p.side % 2 ? H - 2 * DEEP - 4 : W - 4) / same.length;
    const w = min(44, room - 2), m = same.length > 1 ? L / 2 + (nth - (same.length - 1) / 2) * room : clamp(p.at * L, w / 2 + (p.side % 2 ? DEEP + 2 : 2), L - w / 2 - (p.side % 2 ? DEEP + 2 : 2));
    const [x, y] = [[m, H - DEEP / 2], [DEEP / 2, m], [m, DEEP / 2], [W - DEEP / 2, m]][p.side]; return { side: p.side, x, y, w, edge: [[m, H - DEEP], [DEEP, m], [m, DEEP], [W - DEEP, m]][p.side] };
  });
  return pads;
}
export const seatsFor = (n) => (n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : n === 4 ? [0, 1, 2, 3] : n === 5 ? [0, 0, 1, 2, 3] : [0, 0, 1, 2, 2, 3]).map((side) => ({ side, at: 0.5 }));

// players: 2 bis 6, seats in derselben Reihenfolge, bots: Nummern, die Emil spielt
// Ergebnis: { places } mit dem Platz je Spieler ab 1. Gleicher Platz heißt Gleichstand.
export function playAll(root, game, players, { seats = seatsFor(players.length), tone = () => {}, bots = [], mic = null, probe = false, stop: halt = {} } = {}) {
  return new Promise((resolve) => {
    const cv = document.createElement('canvas'); cv.className = 'stage'; root.append(cv); const c = cv.getContext('2d'), n = players.length;
    const s = { c, n, ps: players, lv: players.map((p) => (p.age >= 900 ? 4 : p.age <= 5 ? 0 : p.age <= 8 ? 1 : p.age <= 13 ? 2 : 3)), neon: players.map((p) => NEON[p.color]), score: Array(n).fill(0), alive: Array(n).fill(true), t: 0, tone, hearts: 0, bots, mic, probe }, part = probe ? 0.5 : 1; // Proberunde: halb so lang
    const left = Array(n).fill(0), notes = Array(n).fill(null), down = Array(n).fill(0), botDown = Array(n).fill(false), held = new Map(), bits = []; let clock = -3000, over = null, places = null, last = 0, beat = 4, raf, g;
    const fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight, q = sharpness(w, h), u = min(w, h) / 100; s.q = q; s.u = u; cv.width = w * q; cv.height = h * q; if (g) return; // Die Fläche bleibt während des Spiels, wie sie ist
      s.W = w / u; s.H = h / u; s.pads = padsFor(seats, s.W, s.H); const has = (k) => (s.pads.some((p) => p.side === k) ? DEEP + 2 : 2.5), x = has(1), y = has(2); s.F = { x, y, w: s.W - x - has(3), h: s.H - y - has(0) };
      s.x = s.F.x + s.F.w / 2; s.y = s.F.y + s.F.h / 2; s.R = min(s.F.w, s.F.h) / 2; const real = s.pads.map((p) => atan2(p.y - s.y, p.x - s.x)), order = real.map((a, i) => i).sort((a, b) => real[a] - real[b]), shift = atan2(order.reduce((v, i, k) => v + sin(real[i] - (k * TAU) / n), 0), order.reduce((v, i, k) => v + cos(real[i] - (k * TAU) / n), 0)); s.ang = []; order.forEach((i, k) => { s.ang[i] = shift + (k * TAU) / n; });
    };
    s.living = () => players.map((_, i) => i).filter((i) => s.alive[i]); s.note = (i, text) => { notes[i] = { text, at: s.t }; };
    s.burst = (x, y, f, m = 14, v = 45) => { for (let i = 0; i < m && bits.length < 400; i++) { const a = rnd(0, TAU), k = rnd(0.2, 1) * v; bits.push({ x, y, vx: cos(a) * k, vy: sin(a) * k, f, q: 1 }); } };
    s.end = () => { if (over !== null) return; over = clock; const value = players.map((_, i) => (s.alive[i] ? 1e9 + s.score[i] : left[i])); places = value.map((v) => 1 + value.filter((o) => o > v).length); tone(880); };
    s.out = (...who) => { for (const i of who) { s.alive[i] = false; left[i] = clock + 1; } if (s.living().length < 2) s.end(); };
    fit(); g = game.make(s);
    const live = () => clock >= 0 && over === null, press = (i, on) => { if (s.alive[i] && live()) g[on ? 'down' : 'up']?.(i); };
    const which = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / s.u, y = (e.clientY - r.top) / s.u; return s.pads.findIndex((p) => abs(x - p.x) < (p.side % 2 ? DEEP / 2 + 5 : p.w / 2 + 3) && abs(y - p.y) < (p.side % 2 ? p.w / 2 + 3 : DEEP / 2 + 5)); };
    const start = (e) => { e.preventDefault(); const i = which(e); if (i < 0 || bots.includes(i)) return; held.set(e.pointerId, i); if (!down[i]++) press(i, true); };
    const stop = (e) => { const i = held.get(e.pointerId); if (i === undefined) return; held.delete(e.pointerId); if (!--down[i]) press(i, false); };
    cv.addEventListener('pointerdown', start); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, stop); addEventListener('resize', fit);
    const step = (d) => { s.t = clock; for (const i of bots) { const want = s.alive[i] && !!g.bot(i); if (want !== botDown[i]) { botDown[i] = want; down[i] = +want; press(i, want); } } if (over === null) g.step(d); };
    const leave = () => { cancelAnimationFrame(raf); for (const k of ['pointerup', 'pointercancel']) removeEventListener(k, stop); removeEventListener('resize', fit); cv.remove(); };
    const frame = (now) => {
      if (tooSoon(now, last)) { raf = requestAnimationFrame(frame); return; }
      if (halt.gone) { leave(); return resolve(null); }
      let dt = halt.paused ? 0 : min(50, last ? now - last : 16); last = now;
      if (clock < 0) { clock += dt; const k = Math.ceil(-clock / 1000); if (k < beat) { beat = k; tone(440); } if (clock >= 0) down.forEach((v, i) => { if (v) press(i, true); }); }
      else for (; dt > 0; dt -= 17) { const d = min(17, dt); clock += d; if (over === null) step(d); if (over === null && clock > game.secs * 1000 * part) s.end(); for (let i = bits.length; i--;) { const b = bits[i]; b.x += (b.vx * d) / 1000; b.y += (b.vy * d) / 1000; b.q -= d / 700; if (b.q <= 0) bits.splice(i, 1); } }
      draw(); if (over !== null && clock - over > 2600) { leave(); return resolve({ places, score: [...s.score] }); }
      raf = requestAnimationFrame(frame);
    };
    const text = (t, x, y, size, f, room) => { c.font = `800 ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y, room); };
    const draw = () => {
      c.setTransform(s.q * s.u, 0, 0, s.q * s.u, 0, 0); c.save(); g.draw(); c.restore(); for (const b of bits) { c.globalAlpha = b.q; circle(c, b.x, b.y, 0.5 + b.q, b.f); } c.globalAlpha = 1;
      if (clock < 0) { circle(c, s.x, s.y, 13, 'rgba(27,20,32,.78)'); text(String(Math.ceil(-clock / 1000)), s.x, s.y + 0.8, 17, '#fff'); if (probe) { box(c, s.x - 21, s.y + 15, 42, 9, 4.5, '#ffd23e'); text('Proberunde', s.x, s.y + 19.8, 6, '#1b1420'); } } else if (over === null) { const k = 1 - clock / (game.secs * 1000 * part), f = { x: 0, y: 0, w: s.W, h: s.H }; if (k < 0.25) { c.strokeStyle = '#ffd23e'; c.lineWidth = 1.4; c.strokeRect(f.x + 0.5, f.y + 0.5, f.w - 1, f.h - 1); } }
      s.pads.forEach((p, i) => {
        const col = COLORS[players[i].color], call = over === null && clock >= 0 && g.now?.() === i, on = down[i] > 0 || (call && floor(clock / 350) % 2 === 0), w = p.w, e = over !== null, best = e && places[i] === 1; c.save(); c.translate(p.x, p.y); c.rotate((p.side * TAU) / 4); c.globalAlpha = s.alive[i] || e ? 1 : 0.45;
        box(c, -w / 2, -DEEP / 2, w, DEEP + 6, 5, '#1b1420'); box(c, -w / 2 + 0.9, -DEEP / 2 + 0.9 + (on ? 0.8 : 0), w - 1.8, DEEP + 6, 4.2, best ? '#ffd23e' : col.bg); if (on) box(c, -w / 2 + 0.9, -DEEP / 2 + 1.7, w - 1.8, DEEP + 6, 4.2, 'rgba(255,255,255,.35)');
        const warn = over === null && clock >= 0 ? g.warn?.(i) : 0; if (warn) box(c, -w / 2 + 0.9, -DEEP / 2 + 0.9, w - 1.8, DEEP + 6, 4.2, warn > 1 ? '#ff3b30' : '#ffd23e');
        const ink = warn ? (warn > 1 ? '#fff' : '#1b1420') : best ? '#1b1420' : col.ink, note = notes[i] && s.t - notes[i].at < 900 && !e ? notes[i].text : '';
        if (e) { const all = places.every((v) => v === 1); text(probe ? (all ? 'Probe vorbei!' : best ? 'Vorne!' : `${places[i]}. Platz`) : all ? 'Gleichstand' : best ? 'Gewonnen!' : `${places[i]}. Platz`, 0, 0.6, 7, ink, w - 4); }
        else if (call) text('Du bist dran!', 0, 0.6, 6, ink, w - 4);
        else if (warn) text(warn > 1 ? 'Loslassen!' : 'Achtung, Kurve!', 0, 0.6, 6, ink, w - 4);
        else if (note) text(note, 0, 0.6, 6.4, col.ink !== '#ffffff' ? ink : '#ffd23e', w - 4);
        else { text(players[i].name, 0, -2.6, 5.2, ink, w - 6); const hearts = s.hearts?.[i] ?? s.hearts; if (hearts) for (let h = 0; h < hearts; h++) heart(c, (h - (hearts - 1) / 2) * 5.4, 4, 2, h < s.score[i] ? '#fff' : 'rgba(0,0,0,.3)'); else text(!s.alive[i] ? 'raus' : game.show?.(s.score[i]) ?? String(s.score[i]), 0, 4, 4.8, ink, w - 6); }
        c.globalAlpha = 1; c.restore();
      });
    };
    raf = requestAnimationFrame(frame);
  });
}
