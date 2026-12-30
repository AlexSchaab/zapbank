// Moderne Spiele, Teil 2: acht weitere. Maße in Hundertsteln der kurzen Seite, dt in Millisekunden, vier Werte je Liste sind die vier Stufen.
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, int, pick, mix } from './draw.js';
import { drawEmil } from './games.js';
import { clamp, ease, shade, sky, glow, ball, juice } from './modern.js';
import { STEP, world, wall } from './physik.js';

const { PI, sign, sqrt, exp, atan2 } = Math, HUES = ['#ff5f6d', '#28c7fa', '#ffd23e', '#39d98a', '#b06bff', '#ff9f43', '#ff8fc7'];
const star = (c, x, y, r, f, n = 5, rot = -PI / 2, q = 0.45) => poly(c, Array.from({ length: n * 2 }, (_, i) => [x + (i % 2 ? r * q : r) * cos(rot + (i * PI) / n), y + (i % 2 ? r * q : r) * sin(rot + (i * PI) / n)]), f);
export const wrap = (v) => ((v % TAU) + TAU) % TAU, near = (d) => wrap(d + PI) - PI;

// ---- Formenwandler ----
const mould = (c, k, x, y, r) => { c.beginPath(); if (k === 0) c.arc(x, y, r, 0, TAU); else if (k === 1) c.roundRect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.18); else if (k === 2) { c.moveTo(x, y - r * 1.1); c.lineTo(x + r * 1.05, y + r * 0.85); c.lineTo(x - r * 1.05, y + r * 0.85); c.closePath(); } else for (let i = 0; i < 10; i++) { const w = -PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.55 : r * 1.15; i ? c.lineTo(x + q * cos(w), y + q * sin(w)) : c.moveTo(x + q * cos(w), y + q * sin(w)); } };
const formen = { id: 'formen', name: 'Formenwandler', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [20, 27, 32, 32, 44],
  how: 'Die Wände kommen näher! Tippe unten auf die Form, die durch das nächste Loch passt.',
  make(a) {
    const { c } = a, L = a.lv, N = [2, 3, 3, 4, 4][L], fx = juice(c), gates = []; let z = 0, v = [7.5, 8.5, 10, 10.5, 13][L], next = 16, k = 0, pop = 0, slow = 0, last = 0;
    const H = () => a.h - 22, P = (d) => { const q = 6 / (6 + max(-5, d)); return { q, x: a.w / 2, y: a.top + (H() - a.top) * (0.24 + 0.6 * q) }; }, set = (i) => { if (i !== k) { k = i; pop = 1; a.tone(500 + i * 90); } };
    return {
      state: () => ({ gates, z, k, N, set }), down(p) { if (p.y > a.h - 26) set(clamp(floor((p.x / a.w) * N), 0, N - 1)); },
      step(dt) {
        const q = dt / 1000; fx.step(dt); pop *= exp(-q * 8); slow = max(0, slow - q); v += q * [0.06, 0.1, 0.13, 0.12, 0.2][L]; z += v * (slow ? 0.45 : 1) * q; while (next < z + 60) { let n; do n = int(0, N - 1); while (n === last && random() < 0.7); last = n; gates.push({ z: next, n, f: pick(HUES) }); next += [13, 12, 11.5, 12, 10.5][L]; }
        if (gates[0].z < z) { const g = gates.shift(), { x, y } = P(0); if (g.n === k) { a.ok(x, y - 26, true); a.tone(620 + (a.score % 10) * 40); fx.ring(x, y - 9, g.f, 26); fx.burst(x, y - 9, [g.f, '#fff'], 10, 55); } else { a.bad(x, y - 26, 'Klong!'); slow = 0.8; fx.shake(3); fx.burst(x, y - 9, [g.f, shade(g.f, 0.6)], 26, 70, 90); } }
      },
      draw() {
        sky(a, '#1a1147', '#6a2fa0', '#ff8a7a'); fx.push(); const far = P(60), l = P(-3); poly(c, [[far.x - 40 * far.q, far.y], [far.x + 40 * far.q, far.y], [l.x + 40 * l.q, l.y], [l.x - 40 * l.q, l.y]], '#2a1f5e');
        for (let i = 0; i < 16; i++) { const d = i * 4 - (z % 4) - 3, p = P(d), o = P(d + 2); if ((floor(z / 4) + i) % 2) poly(c, [[p.x - 40 * p.q, p.y], [p.x + 40 * p.q, p.y], [o.x + 40 * o.q, o.y], [o.x - 40 * o.q, o.y]], '#352873'); for (const s of [-1, 1]) line(c, p.x + s * 40 * p.q, p.y, o.x + s * 40 * o.q, o.y, 1.6 * p.q, '#ff5fd2'); }
        const wallAt = (g) => { const d = g.z - z, p = P(d), W = 62 * p.q, T = 40 * p.q, y = p.y - 9 * p.q - 2 * p.q; c.globalAlpha = clamp((60 - d) / 12, 0, 1); c.save(); c.translate(0, -1.6 * p.q); c.beginPath(); c.rect(p.x - W / 2, p.y - T, W, T); c.fillStyle = shade(g.f, 0.55); c.fill(); c.restore(); c.fillStyle = g.f; c.beginPath(); c.roundRect(p.x - W / 2, p.y - T, W, T, 2 * p.q); c.fill(); mould(c, g.n, p.x, y - 4 * p.q, 10.4 * p.q); c.fillStyle = '#231a55'; c.fill(); c.lineWidth = 1.2 * p.q; c.strokeStyle = '#fff'; c.stroke(); c.globalAlpha = 1; };
        for (let i = gates.length; i--;) if (gates[i].z - z < 60) wallAt(gates[i]); const p = P(0), y = p.y - 13 + sin(a.t / 130); oval(c, p.x, p.y, 9, 2, 'rgba(0,0,0,.4)'); c.save(); c.translate(p.x, y); c.scale(1 + pop * 0.35, 1 - pop * 0.25); mould(c, k, 0.8, 1.2, 9); c.fillStyle = shade(a.neon, 0.6); c.fill(); mould(c, k, 0, 0, 9); c.fillStyle = a.neon; c.fill(); for (const s of [-1, 1]) { circle(c, s * 3, 0, 1.9, '#fff'); circle(c, s * 3, -0.5, 1, '#1b1420'); } c.restore(); fx.draw();
        for (let i = 0; i < N; i++) { const w = a.w / N, x = (i + 0.5) * w; box(c, i * w + 1.2, a.h - 21, w - 2.4, 19.6, 4, i === k ? '#fff' : 'rgba(255,255,255,.22)'); mould(c, i, x, a.h - 11, 6.4); c.fillStyle = i === k ? '#6a2fa0' : '#fff'; c.fill(); }
      },
    };
  } };

// ---- Schwarzes Loch ----
const loch = { id: 'loch', name: 'Nimmersatt', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [40, 48, 56, 56, 32],
  how: 'Zieh das schwarze Loch durch die Stadt. Es verschluckt alles, was hineinpasst, und wird immer größer. Bomben schmecken nicht! Ohne Futter schrumpft es, und größere rote Löcher fressen dich an.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c), stuff = [], falls = []; let r = 5.4, x = a.w / 2, y = (a.h + a.top) / 2, to = [x, y], grab = null, eaten = 0, wave = 0, safe = 0; const foe = L > 2 ? { x: 0, y: 0, r: 0, back: L > 3 ? 4000 : 8000 } : null;
    const KIND = [{ s: 1.7, n: 1, k: 'huette' }, { s: 2.6, n: 1, k: 'baum' }, { s: 3.7, n: 1, k: 'auto' }, { s: 5.6, n: 2, k: 'haus' }, { s: 8, n: 3, k: 'turm' }], K = 0.62, put = (o) => { for (let i = 0; i < 40; i++) { o.x = rnd(o.s + 2, a.w - o.s - 2); o.y = rnd(a.top + o.s + 6, a.h - o.s - 2); if (hypot(o.x - x, o.y - y) > r + o.s + 6 && stuff.every((q) => hypot(q.x - o.x, q.y - o.y) > q.s + o.s + 1.2)) { o.in = 0; stuff.push(o); return; } } };
    const fill = () => { wave++; const m = (a.w * (a.h - a.top)) / 10000, FLEE = [0, 0, 0, 6, 10][L], list = [[0, 12], [1, 8], [2, 5], [3, 3], [4, 1]]; for (const [i, n] of list) for (let j = 0; j < n * m; j++) put({ ...KIND[i], f: pick(HUES), ...(i === 2 && L > 1 ? { vx: rnd(4, 5 + L * 2) * pick([-1, 1]), vy: 0 } : {}), flee: i === 2 ? FLEE : 0 }); for (let j = 0; j < [0, 2, 3, 4, 5][L] * m; j++) put({ s: 2.6, k: 'bombe', vx: rnd(-1, 1) * L * 2, vy: rnd(-1, 1) * L * 2 }); };
    const go = (p) => { if (grab?.id !== p.id) return; to = [clamp(to[0] + (p.x - grab.x) * 1.35, 3, a.w - 3), clamp(to[1] + (p.y - grab.y) * 1.35, a.top + 3, a.h - 3)]; grab.x = p.x; grab.y = p.y; };
    return {
      state: () => ({ stuff, r, x, y, foe, aim: (u, v) => { to = [u, v]; } }), down(p) { grab ??= { id: p.id, x: p.x, y: p.y }; }, move: go, up(p) { if (grab?.id === p.id) grab = null; },
      step(dt) {
        if (!wave) fill(); const q = dt / 1000, d = hypot(to[0] - x, to[1] - y), v = min(d * 9, [52, 52, 52, 48, 44][L]); fx.step(dt); if (L > 1) r = max(4.4, r - q * r * [0, 0, 0.01, 0.02, 0.032][L]);
        // Das rote Loch frisst mit. Ist es größer, jagt es dich, ist es kleiner, kannst du es schlucken.
        if (foe && a.t > foe.back) { if (!foe.r) { foe.r = [0, 0, 0, 4.4, 5.4][L]; foe.x = x < a.w / 2 ? a.w - 8 : 8; foe.y = y < (a.h + a.top) / 2 ? a.h - 8 : a.top + 10; }
          const bigger = foe.r > r * 1.08, D = hypot(foe.x - x, foe.y - y); let tx = x, ty = y; if (!bigger || a.t < safe || D > [0, 0, 0, 20, 34][L]) { let b = 1e9; for (const o of stuff) if (o.k !== 'bombe' && o.s < foe.r * 0.94) { const e = hypot(o.x - foe.x, o.y - foe.y) - o.s * 2; if (e < b) { b = e; tx = o.x; ty = o.y; } } }
          const e = hypot(tx - foe.x, ty - foe.y) || 1, w = [0, 0, 0, 16, 21][L] * q; foe.x += ((tx - foe.x) / e) * min(w, e); foe.y += ((ty - foe.y) / e) * min(w, e);
          for (let i = stuff.length; i--;) { const o = stuff[i]; if (o.k !== 'bombe' && o.s < foe.r * 0.94 && hypot(o.x - foe.x, o.y - foe.y) < foe.r - o.s * 0.35) { stuff.splice(i, 1); foe.r = min([0, 0, 0, 9, 11][L], foe.r + 0.02 + o.s * 0.02); fx.burst(o.x, o.y, ['#ff5f6d', '#fff'], 5, 25); } }
          if (D < max(r, foe.r) * 0.8 && a.t > safe) { if (r > foe.r * 1.08) { a.add(5, foe.x, foe.y - 6); r = min(17, r + 1.2); fx.ring(x, y, '#ffd23e', 26); a.tone(880); foe.r = 0; foe.back = a.t + 5000; } else if (bigger) { a.add(-[0, 0, 0, 3, 4][L], x, y - 6); r = max(5, r * 0.78); safe = a.t + 2200; fx.shake(3); fx.burst(x, y, ['#ff5f6d', '#1a0f33'], 24, 70); a.tone(130); } } }
        if (d > 0.1) { x += ((to[0] - x) / d) * v * q; y += ((to[1] - y) / d) * v * q; } if (!grab) to = [x + (to[0] - x) * 0.9, y + (to[1] - y) * 0.9];
        for (let i = stuff.length; i--;) { const o = stuff[i], e = hypot(o.x - x, (o.y - y) / 1); o.in = min(1, o.in + q * 3); if (o.flee && e < r + 16) { o.x += ((o.x - x) / (e || 1)) * o.flee * q; o.y += ((o.y - y) / (e || 1)) * o.flee * q; o.x = clamp(o.x, 4, a.w - 4); o.y = clamp(o.y, a.top + 6, a.h - 4); } if (o.k === 'bombe' && L > 3 && e < 34) { o.x += ((x - o.x) / (e || 1)) * 3 * q; o.y += ((y - o.y) / (e || 1)) * 3 * q; } if (o.vx) { o.x += o.vx * q; o.y += o.vy * q; if (o.x < 4 || o.x > a.w - 4) o.vx *= -1; if (o.y < a.top + 6 || o.y > a.h - 4) o.vy *= -1; } if (o.s < r * 0.94 && e < r - o.s * 0.35) { stuff.splice(i, 1); falls.push({ ...o, q: 0 }); if (o.k === 'bombe') { a.bad(o.x, o.y - 6, 'Bumm!'); r = max(5.4, r * 0.86); fx.shake(3); fx.burst(x, y, ['#ff6a3a', '#ffd23e', '#5d5668'], 24, 70); } else { a.add(o.n, o.x, o.y - 6, true); a.tone(300 + (eaten % 12) * 45); eaten++; r = min(17, r + 0.05 + o.s * 0.034); } } else if (e < r + o.s) o.wob = 1; else o.wob = 0; }
        for (let i = falls.length; i--;) { falls[i].q += q * 3; falls[i].x += (x - falls[i].x) * q * 8; falls[i].y += (y - falls[i].y) * q * 8; if (falls[i].q >= 1) falls.splice(i, 1); } if (stuff.filter((o) => o.k !== 'bombe').length < 6) { stuff.length = 0; r = max(5.4, r * 0.6); fx.ring(x, y, '#fff', 60); fill(); }
      },
      draw() {
        c.fillStyle = '#8fd694'; c.fillRect(0, 0, a.w, a.h); c.fillStyle = '#7cc983'; for (let i = 0; i < a.w / 12; i++) for (let j = 0; j < a.h / 12; j++) if ((i + j) % 2) c.fillRect(i * 12, j * 12, 12, 12); fx.push();
        const g = c.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#1a0f33'); g.addColorStop(1, '#46297a'); circle(c, x, y, r + 0.9, '#f4efff'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = a.neon; c.lineWidth = 0.6; c.globalAlpha = 0.7; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, y, r * (0.35 + i * 0.22), a.t / 300 + i * 2, a.t / 300 + i * 2 + 1.8); c.stroke(); } c.globalAlpha = 1;
        const item = (o, s, h) => { const { k, f } = o, u = s; if (k === 'bombe') { ball(c, 0, -u * 0.8 * h, u, '#3a3346'); line(c, u * 0.5, -u * 1.6 * h, u, -u * 2.3 * h, 0.6, '#c9a15a'); circle(c, u, -u * 2.4 * h, 0.7 + 0.3 * sin(a.t / 60), '#ff6a3a'); return; } if (k === 'huette') { box(c, -u, -u * 1.6 * h, u * 2, u * 1.8 * h, 0.5, f); box(c, -u, -u * 1.6 * h, u * 2, u * 0.7, 0.4, shade(f, 1.4)); return; } if (k === 'baum') { box(c, -0.6, -u * h, 1.2, u * h, 0.3, '#8a5a3a'); circle(c, 0, -u * 1.7 * h, u * 1.05, '#1f8a4c'); circle(c, -u * 0.25, -u * 1.95 * h, u * 0.62, '#35b56a'); return; } if (k === 'auto') { box(c, -u, -u * 0.9 * h, u * 2, u * 0.95 * h, 1, f); box(c, -u * 0.55, -u * 1.5 * h, u * 1.1, u * 0.7 * h, 0.7, '#d8f3ff'); for (const m of [-0.6, 0.6]) circle(c, u * m, 0, u * 0.24, '#1b1420'); return; }
          const T = u * (k === 'turm' ? 2.5 : 1.5) * h, w = u * 0.86; c.fillStyle = shade(f, 0.62); c.fillRect(-w, -T, w * 2, T + u * 0.3); c.fillStyle = shade(f, 0.8); c.fillRect(-w, -T, w * 1.1, T + u * 0.3); poly(c, [[-w, -T], [w, -T], [w * 0.8, -T - u * 0.8], [-w * 0.8, -T - u * 0.8]], f); c.fillStyle = '#fff2b0'; for (let i = 0; i < 3; i++) for (let j = 0; j < (k === 'turm' ? 5 : 2); j++) c.fillRect(-w * 0.75 + i * w * 0.58, -T + u * 0.35 + j * u * 0.5, w * 0.3, u * 0.26); };
        for (const o of falls) { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.translate(o.x, o.y + o.q * r); c.rotate(o.q * 1.4 * sign(o.x - x || 1)); c.globalAlpha = 1 - o.q * 0.6; item(o, o.s * (1 - o.q * 0.6), 1); c.restore(); } c.globalAlpha = 1;
        for (const o of [...stuff].sort((p, q) => p.y - q.y)) { oval(c, o.x + 0.8, o.y + 0.5, o.s * 1.1, o.s * 0.5, 'rgba(20,50,30,.28)'); c.save(); c.translate(o.x, o.y); if (o.wob) c.rotate(0.09 * sin(a.t / 40)); item(o, o.s, ease(o.in)); c.restore(); } if (foe?.r && a.t > foe.back) { const up = foe.r > r * 1.08; circle(c, foe.x, foe.y, foe.r + 1.1, up ? '#ff3b4e' : '#ffc2c8'); circle(c, foe.x, foe.y, foe.r, '#2a0610'); c.strokeStyle = '#ff5f6d'; c.lineWidth = 0.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(foe.x, foe.y, foe.r * (0.35 + i * 0.22), -a.t / 260 + i * 2, -a.t / 260 + i * 2 + 1.8); c.stroke(); } for (const k of [-1, 1]) { circle(c, foe.x + k * foe.r * 0.34, foe.y - 0.4, foe.r * 0.24, '#fff'); circle(c, foe.x + k * foe.r * 0.3, foe.y - 0.2, foe.r * 0.12, '#1b1420'); if (up) line(c, foe.x + k * foe.r * 0.62, foe.y - foe.r * 0.55, foe.x + k * foe.r * 0.12, foe.y - foe.r * 0.28, 0.9, '#ff3b4e'); } } if (a.t < safe) { c.globalAlpha = 0.5 + 0.5 * sin(a.t / 50); c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, r + 2.4, 0, TAU); c.stroke(); c.globalAlpha = 1; } fx.draw();
      },
    };
  } };

// ---- Halbe-halbe ----
const area = (p) => abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;
const clip = (p, ax, ay, nx, ny) => { const out = []; p.forEach((q, i) => { const o = p[(i + 1) % p.length], d = (q[0] - ax) * nx + (q[1] - ay) * ny, e = (o[0] - ax) * nx + (o[1] - ay) * ny; if (d >= 0) out.push(q); if (d * e < 0) { const t = d / (d - e); out.push([q[0] + (o[0] - q[0]) * t, q[1] + (o[1] - q[1]) * t]); } }); return out; };
const haelfte = { id: 'haelfte', name: 'Halbe-halbe', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [12, 11, 10, 9, 9],
  how: 'Wische quer durch die Figur und schneide sie in zwei gleich große Teile! Perfekte Schnitte zählen doppelt.',
  make(a) {
    const { c } = a, L = a.lv, OK = [0.09, 0.065, 0.05, 0.04, 0.032][L], fx = juice(c); let p, f, spin, rot, cut = null, from = null, to = null, id = null, n = 0; const mid = () => [a.w / 2, (a.top + a.h) / 2 + 2];
    const fresh = () => { const kind = L ? int(0, 3) : int(0, 2), R = min(a.w, a.h - a.top) * 0.33, w = rnd(0, TAU); p = Array.from({ length: 44 }, (_, i) => { const q = (i / 44) * TAU; let r; if (kind === 0) r = 1 + 0.16 * sin(q * 2 + w) + 0.1 * sin(q * 3 + w * 2); else if (kind === 1) { const m = [3, 4, 5][n % 3]; r = cos(PI / m) / cos((q % (TAU / m)) - PI / m) * 1.1; } else if (kind === 2) r = 0.8 + 0.3 * abs(sin(q * 1.5 + w)); else r = 0.72 + 0.36 * abs(((q * 5) / TAU) % 1 - 0.5) * 2; return [cos(q) * r * R * (1 + 0.12 * L * sin(w)), sin(q) * r * R]; }); const s = p.reduce((o, q) => [o[0] + q[0] / 44, o[1] + q[1] / 44], [0, 0]); p = p.map((q) => [q[0] - s[0], q[1] - s[1]]); f = HUES[n++ % HUES.length]; spin = L > 1 ? rnd(-0.5, 0.5) * L : 0; rot = 0; cut = null; };
    const spun = () => p.map(([x, y]) => { const [mx, my] = mid(); return [mx + x * cos(rot) - y * sin(rot), my + x * sin(rot) + y * cos(rot)]; }), split = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]); if (l < 8) return null; const nx = -(v[1] - u[1]) / l, ny = (v[0] - u[0]) / l, s = spun(), A = clip(s, u[0], u[1], nx, ny), B = clip(s, u[0], u[1], -nx, -ny); return A.length < 3 || B.length < 3 ? null : { A, B, nx, ny, share: area(A) / (area(A) + area(B)) }; };
    fresh();
    return {
      state: () => ({ cut, mid: mid(), split, n }), down(q) { if (cut || id !== null) return; id = q.id; from = to = [q.x, q.y]; }, move(q) { if (q.id === id) to = [q.x, q.y]; },
      up(q) {
        if (q.id !== id) return; id = null; const s = cut ? null : split(from, to); from = null; if (!s) return; const e = abs(s.share - 0.5), [x, y] = mid(); cut = { ...s, at: a.t, e }; const best = Math.round(s.share * 100); cut.label = `${best} : ${100 - best}`; a.tone(e < OK ? 880 : 240);
        if (e < OK * 0.35) { a.add(2, x, y - 20); fx.burst(x, y, ['#ffd23e', '#fff', f], 34, 75); fx.ring(x, y, '#ffd23e', 45); cut.word = 'Perfekt!'; } else if (e < OK) { a.add(1, x, y - 20); fx.burst(x, y, [f, '#fff'], 16, 55); cut.word = 'Gut geteilt!'; } else { cut.word = 'Ungerecht!'; fx.shake(1.5); }
      },
      step(dt) { fx.step(dt); if (!cut) rot += (spin * dt) / 1000; else if (a.t - cut.at > 1150) fresh(); },
      draw() {
        sky(a, '#ffe9c9', '#ffd0a8'); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(190,120,70,.1)'; c.fillRect(0, a.top + i * (a.h / 7) + 3, a.w, 0.8); } fx.push(); const piece = (s) => { c.save(); c.translate(1.4, 2.4); poly(c, s, 'rgba(120,60,20,.25)'); c.restore(); c.save(); c.translate(0, 2); poly(c, s, shade(f, 0.62)); c.restore(); poly(c, s, f); c.save(); c.beginPath(); s.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip(); c.globalAlpha = 0.18; for (let i = -4; i < 14; i++) line(c, i * 14, a.top, i * 14 + 40, a.h, 3, '#fff'); c.globalAlpha = 1; c.restore(); };
        if (cut) { const q = ease((a.t - cut.at) / 500), d = q * 7; for (const [s, k] of [[cut.A, 1], [cut.B, -1]]) { c.save(); c.translate(cut.nx * d * k, cut.ny * d * k); piece(s); c.restore(); } a.text(cut.label, a.w / 2, a.top + 9, 8, '#5a2d16'); a.text(cut.word, a.w / 2, a.h - 8, 6.5, cut.e < OK ? '#1f8a4c' : '#c22f45'); } else piece(spun());
        if (from && to) { line(c, from[0], from[1], to[0], to[1], 2.2, 'rgba(255,255,255,.6)'); line(c, from[0], from[1], to[0], to[1], 0.8, '#5a2d16'); circle(c, to[0], to[1], 1.6, '#fff'); } fx.draw();
      },
    };
  } };

// ---- Zauberlabor: Farben in Gläsern sortieren ----
const topOf = (t) => { let n = 0; const f = t.at(-1); while (n < t.length && t[t.length - 1 - n] === f) n++; return [f, n]; }, fits = (s, d, C) => s !== d && s.length && d.length < C && (!d.length || d.at(-1) === s.at(-1));
export function solveTubes(tubes, C, cap = 3000) { // Tiefensuche, liefert die Züge oder null
  const done = (T) => T.every((t) => !t.length || (t.length === C && topOf(t)[1] === C)), seen = new Set(), go = (T, way) => { if (done(T)) return way; const key = T.map((t) => t.join('')).sort().join('|'); if (seen.has(key) || seen.size > cap || way.length > 60) return null; seen.add(key); for (let i = 0; i < T.length; i++) { if (!T[i].length) continue; const [, n] = topOf(T[i]); if (n === C || (n === T[i].length && T.some((t, j) => j < i && !t.length))) { if (n === C) continue; } for (let j = 0; j < T.length; j++) { if (!fits(T[i], T[j], C) || (!T[j].length && n === T[i].length)) continue; const X = T.map((t) => [...t]), m = min(n, C - X[j].length); for (let k = 0; k < m; k++) X[j].push(X[i].pop()); const r = go(X, [...way, [i, j]]); if (r) return r; } } return null; }; return go(tubes, []);
}
const labor = { id: 'labor', name: 'Zauberlabor', unit: true, most: true, secs: [70, 70, 70, 70, 70], goal: [9, 6, 6, 6, 12],
  how: 'Tippe ein Glas an und dann das nächste, um umzugießen. Es geht nur auf die gleiche Farbe oder in ein leeres Glas. Sortiere alle Farben!',
  make(a) {
    const { c } = a, L = a.lv, K = [2, 3, 4, 5, 6][L], C = L ? 4 : 3, fx = juice(c); let T, up = -1, pour = null, first, done = new Set(), late = 0;
    const deal = () => { do { const l = mix(Array.from({ length: K * C }, (_, i) => i % K)); T = Array.from({ length: K + 2 }, (_, i) => (i < K ? l.slice(i * C, i * C + C) : [])); if (!L) T.pop(), T.length < 4 && T.push([]); } while (T.some((t) => t.length === C && topOf(t)[1] === C) || !solveTubes(T, C)); first = T.map((t) => [...t]); done = new Set(); up = -1; };
    const n = () => T.length, cols = () => (a.w > (a.h - a.top) * 1.1 ? n() : Math.ceil(n() / 2)), rows = () => Math.ceil(n() / cols()), size = () => { const rh = (a.h - a.top - 12) / rows(), w = min(13, (a.w / cols()) * 0.62); return { w, h: min(rh * 0.68, w * 3.4), rh }; }, at = (i) => { const m = cols(), r = floor(i / m), k = r === rows() - 1 ? n() - r * m : m, { rh } = size(); return [a.w / 2 + ((i % m) - (k - 1) / 2) * (a.w / m) * 0.94, a.top + 3 + rh * (r + 0.56)]; };
    const full = () => T.every((t) => !t.length || (t.length === C && topOf(t)[1] === C)), press = (i) => { if (pour || late) return; if (up < 0) { if (T[i].length && !done.has(i)) { up = i; a.tone(520); } return; } if (i === up) { up = -1; return; } if (!fits(T[up], T[i], C)) { a.tone(180); up = T[i].length && !done.has(i) ? i : -1; return; } const [f, m] = topOf(T[up]); pour = { s: up, d: i, f, n: min(m, C - T[i].length), q: 0 }; up = -1; a.tone(660); };
    deal();
    return {
      state: () => ({ T, C, pour, late, press, up }), down(p) { if (p.x > a.w - 16 && p.y > a.h - 13) { if (!pour && !late) { T = first.map((t) => [...t]); done = new Set(); up = -1; a.tone(300); } return; } const { w, h } = size(); for (let i = 0; i < n(); i++) { const [x, y] = at(i); if (abs(p.x - x) < w * 0.75 && abs(p.y - y) < h * 0.62) return press(i); } },
      step(dt) { fx.step(dt); if (late && (late -= dt) <= 0) { late = 0; deal(); } if (!pour) return; pour.q += dt / 480; if (pour.q < 1) return; const { s, d } = pour; for (let k = 0; k < pour.n; k++) T[d].push(T[s].pop()); pour = null; if (T[d].length === C && topOf(T[d])[1] === C && !done.has(d)) { done.add(d); const [x, y] = at(d); a.add(1, x, y - size().h / 2); fx.burst(x, y - size().h / 2, [HUES[T[d][0]], '#fff'], 22, 60, 80); if (full()) { late = 900; fx.ring(a.w / 2, a.h / 2, '#ffd23e', 60); a.add(1, a.w / 2, a.h * 0.4); } } },
      draw() {
        sky(a, '#20264f', '#4a3f8f'); for (let i = 0; i < 12; i++) { c.globalAlpha = 0.12; circle(c, (i * 31) % a.w, a.h - ((a.t / 40 + i * 23) % (a.h - a.top)), 1 + (i % 3), '#9fe8ff'); } c.globalAlpha = 1; fx.push(); const { w, h, rh } = size(); for (let r = 0; r < rows(); r++) { const y = a.top + 3 + rh * (r + 0.56) + h / 2 + 1; box(c, 3, y, a.w - 6, 2.4, 1, '#8a5a3a'); box(c, 3, y + 1.6, a.w - 6, 1.4, 0.6, '#5d3a24'); }
        const glass = (t, x, y, tilt, drain = 0) => { const u = (h * 0.86) / C; c.save(); c.translate(x, y); c.rotate(tilt); c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, [1, 1, w / 2, w / 2]); c.fillStyle = 'rgba(255,255,255,.13)'; c.fill(); c.clip(); let b = h / 2; t.forEach((f, i) => { const k = i >= t.length - (drain ? drain.n : 0) ? 1 - drain.q : 1, z = u * k; c.fillStyle = HUES[f]; c.fillRect(-w / 2, b - z, w, z + 0.2); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-w / 2, b - z, w, 0.7); b -= z; }); if (t.length) { c.fillStyle = shade(HUES[t.at(-1)], 1.3); c.beginPath(); c.ellipse(0, b, w / 2, 0.9 + 0.3 * sin(a.t / 200 + x), 0, 0, TAU); c.fill(); } c.restore(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-w / 2 - 0.8, -h / 2); c.lineTo(-w / 2, -h / 2); c.lineTo(-w / 2, h / 2 - w / 2); c.arc(0, h / 2 - w / 2, w / 2, PI, 0, true); c.lineTo(w / 2, -h / 2); c.lineTo(w / 2 + 0.8, -h / 2); c.stroke(); box(c, -w * 0.32, -h * 0.4, w * 0.13, h * 0.66, w * 0.06, 'rgba(255,255,255,.35)'); c.restore(); };
        T.forEach((t, i) => { const [x, y] = at(i); if (pour?.s === i) return; const add = pour?.d === i ? Array(pour.n).fill(pour.f) : []; if (add.length) glass([...t, ...add], x, y, 0, { n: pour.n, q: 1 - clamp(pour.q * 1.5 - 0.4, 0, 1) }); else glass(t, x, y - (up === i ? 5 + sin(a.t / 120) : 0), 0); if (done.has(i)) { box(c, x - w * 0.3, y - h / 2 - 2.4, w * 0.6, 4, 1, '#c98a4b'); star(c, x, y + h * 0.05, w * 0.3, '#fff'); } });
        if (pour) { const [x1, y1] = at(pour.s), [x2, y2] = at(pour.d), k = pour.q < 0.25 ? ease(pour.q * 4) : pour.q > 0.85 ? 1 - ease((pour.q - 0.85) / 0.15) : 1, side = x1 <= x2 ? -1 : 1, x = x1 + (x2 + side * (h * 0.47) - x1) * k, y = y1 + (y2 - h * 0.8 - y1) * k; if (k === 1) line(c, x2, y2 - h * 0.66, x2, y2 + h * 0.3, 1.5, HUES[pour.f]); glass(T[pour.s], x, y, -side * 1.9 * k, { n: pour.n, q: clamp(pour.q * 1.5 - 0.4, 0, 1) }); }
        box(c, a.w - 15, a.h - 11, 13, 9, 3, 'rgba(255,255,255,.2)'); a.text('Neu', a.w - 8.5, a.h - 6.3, 4.2); fx.draw();
      },
    };
  } };

// ---- Stangenspringer ----
const stange = { id: 'stange', name: 'Stangenbrücke', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [12, 15, 17, 17, 27],
  how: 'Halte den Finger, dann wächst die Stange. Lass los, wenn sie genau bis zur nächsten Säule reicht! Die Mitte zählt doppelt.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c), G = [30, 38, 44, 50, 56][L]; let from = { x: 14, w: 12 }, to, len = 0, mode = 'wait', q = 0, cam = 0, x = 0, drop = 0, hue = 0; const base = () => a.top + (a.h - a.top) * 0.66;
    const next = () => { const w = rnd(...[[13, 19], [10, 16], [7, 14], [5, 12], [4, 9]][L]); to = { x: from.x + from.w / 2 + rnd(9, min(46, a.w - 40)) + w / 2, w, in: 0 }; }; next(); x = from.x;
    return {
      state: () => ({ mode, len, need: to.x - from.x - from.w / 2, w: to.w }), down() { if (mode === 'wait') { mode = 'grow'; len = 0; } }, up() { if (mode === 'grow') { mode = 'fall'; q = 0; a.tone(300); } },
      step(dt) {
        const s = dt / 1000; fx.step(dt); to.in = min(1, to.in + s * 3); const want = from.x - from.w / 2 - 6; cam += (want - cam) * min(1, s * 7);
        if (mode === 'grow') { len = min(80, len + G * s); } else if (mode === 'fall') { q += s * 4.4; if (q >= 1) { q = 1; const end = from.x + from.w / 2 + len, off = abs(end - to.x); mode = off < to.w / 2 ? 'walk' : 'over'; const sx = end - cam; if (off < max(1.3, to.w * 0.13)) { a.add(2, sx, base() - 12); fx.ring(sx, base(), '#ffd23e', 20); fx.burst(sx, base(), ['#ffd23e', '#fff'], 20, 50); } else if (mode === 'walk') a.ok(sx, base() - 12, true); a.tone(mode === 'walk' ? 700 : 200); fx.shake(0.8); } } else if (mode === 'walk') { x += 62 * s; if (x >= to.x) { x = to.x; from = to; len = 0; mode = 'wait'; hue++; next(); } } else if (mode === 'over') { const end = from.x + from.w / 2 + len; x += 62 * s; if (x >= end) { x = end; mode = 'drop'; drop = 0; a.bad(x - cam, base() - 14, 'Huch!'); } } else if (mode === 'drop') { drop += s; if (drop > 0.7) { x = from.x; len = 0; mode = 'wait'; drop = 0; } }
      },
      draw() {
        const h = (hue * 14) % 360; const g = c.createLinearGradient(0, a.top, 0, a.h); g.addColorStop(0, `hsl(${200 + h} 80% 72%)`); g.addColorStop(1, `hsl(${330 + h} 80% 84%)`); c.fillStyle = g; c.fillRect(0, 0, a.w, a.h); circle(c, a.w * 0.76, a.top + 20, 9, 'rgba(255,255,255,.6)'); for (const [k, y, al] of [[0.15, 0.5, 0.25], [0.35, 0.62, 0.4]]) { c.fillStyle = `hsla(${250 + h},45%,45%,${al})`; c.beginPath(); c.moveTo(0, a.h); for (let i = 0; i <= a.w + 5; i += 5) c.lineTo(i, a.top + (a.h - a.top) * (y + 0.07 * sin((i + cam * k) * 0.07) + 0.05 * sin((i + cam * k) * 0.031))); c.lineTo(a.w, a.h); c.fill(); }
        fx.push(); const y = base(), pillar = (o, k = 1) => { const px = o.x - o.w / 2 - cam, py = y + (1 - ease(k)) * 40; c.fillStyle = '#2b2350'; c.fillRect(px, py, o.w, a.h); c.fillStyle = '#3f3570'; c.fillRect(px, py, o.w * 0.35, a.h); box(c, px - 0.8, py - 0.4, o.w + 1.6, 2.6, 1, '#fff'); }; pillar(from); pillar(to, to.in); const m = max(1.3, to.w * 0.13); c.fillStyle = '#ff5f6d'; c.fillRect(to.x - m - cam, y + (1 - ease(to.in)) * 40 - 0.4, m * 2, 1.4);
        const sx = from.x + from.w / 2 - cam, w = mode === 'grow' ? 0 : mode === 'fall' ? q * q : mode === 'drop' ? 1 + min(1, drop * 2.5) : 1; if (len) { c.save(); c.translate(sx, y); c.rotate((w * PI) / 2); box(c, -0.8, -len, 1.6, len, 0.8, '#7a3b2e'); c.fillStyle = '#ffd23e'; for (let i = 4; i < len; i += 6) c.fillRect(-0.8, -i, 1.6, 1.2); c.restore(); }
        drawEmil(c, x - cam - (mode === 'wait' || mode === 'grow' ? 0 : 0), y - (mode === 'walk' || mode === 'over' ? 1 : 0) + drop * drop * 130, 0.16, mode === 'walk' || mode === 'over' ? a.t / 50 : 0, mode === 'drop'); fx.draw();
      },
    };
  } };

// ---- Kugelfusion: Gleiche Kugeln verschmelzen ----
const BALLS = [[2.7, '#ff5f6d'], [3.6, '#ff9f43'], [4.7, '#ffd23e'], [6, '#39d98a'], [7.6, '#28c7fa'], [9.6, '#5b7cff'], [12, '#b06bff'], [15, '#ff5fd2']];
const fusion = { id: 'fusion', name: 'Kugelfusion', unit: true, most: true, secs: [60, 58, 56, 55, 55], goal: [70, 85, 110, 120, 215],
  how: 'Lass Kugeln in den Topf fallen. Zwei gleiche verschmelzen zu einer größeren! Je größer, desto mehr Punkte. Der Topf darf nicht überlaufen.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c), W = clamp(a.w * 0.62, 46, 62) - L * 2, left = (a.w - W) / 2, w = world({ g: 130 }), MAX = [2, 2, 3, 3, 3][L]; let x = a.w / 2, cool = 0, cur = int(0, 1), nx = int(0, MAX), hold = null, sum = 0, over = 0, joins = [];
    const bot = () => a.h - 4, line0 = () => bot() - min(a.h - a.top - 22, 66), balls = () => w.all.filter((b) => b.m), G = [wall(w, [[left - 1, a.top - 40], [left - 1, bot() + 1]], { r: 1.4, mu: 0.2 }), wall(w, [[left + W + 1, a.top - 40], [left + W + 1, bot() + 1]], { r: 1.4, mu: 0.2 }), wall(w, [[left, bot() + 1], [left + W, bot() + 1]], { r: 1.4, mu: 0.3 })];
    const add = (k, px, py) => { const [r] = BALLS[k], b = w.add({ x: px, y: py, r, m: r * r * 0.05, k, e: 0.1, mu: 0.25, born: a.t, touch: (o) => { if (o.k === b.k && !b.dead && !o.dead && b.k < BALLS.length - 1) { b.dead = o.dead = true; joins.push([b, o]); } } }); return b; };
    const aim = (p) => { x = clamp(p.x, left + 3, left + W - 3); }, fall = () => { if (cool > 0) return; const [r] = BALLS[cur]; add(cur, clamp(x + rnd(-0.1, 0.1), left + r + 0.6, left + W - r - 0.6), line0() - 7).vy = 20; cur = nx; nx = int(0, MAX); cool = 520; a.tone(420); };
    return {
      state: () => ({ balls: balls(), left, W, cur, nx, cool, drop: (v) => { x = clamp(v, left + 3, left + W - 3); fall(); } }), down(p) { hold ??= p.id; if (hold === p.id) aim(p); }, move(p) { if (hold === p.id) aim(p); }, up(p) { if (hold === p.id) { hold = null; fall(); } },
      step(dt) {
        fx.step(dt); cool -= dt; sum += dt / 1000; while (sum > STEP) { sum -= STEP; joins = []; w.step(); for (const [p, q] of joins) { w.drop(p); w.drop(q); const k = p.k + 1, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, b = add(k, clamp(mx, left + BALLS[k][0], left + W - BALLS[k][0]), my); b.vy = -14; a.add([1, 1, 2, 3, 4, 6, 8, 12][k], mx, my - 6, true); a.tone(400 + k * 110); fx.burst(mx, my, [BALLS[k][1], '#fff'], 10 + k * 3, 40 + k * 6); fx.ring(mx, my, BALLS[k][1], BALLS[k][0] + 9); if (k > 4) fx.shake(k - 3); } }
        for (const b of balls()) if (b.y > a.h + 20 || b.y < a.top - 60) w.drop(b); over = balls().some((b) => a.t - b.born > 1600 && b.y - b.r < line0() && abs(b.vy) < 8) ? over + dt : 0; if (over > 1500) { over = 0; for (const b of balls()) { fx.burst(b.x, b.y, b.k !== undefined ? BALLS[b.k][1] : '#fff', 5, 60); w.drop(b); } fx.shake(4); a.bad(a.w / 2, a.h * 0.5, 'Übergelaufen!'); }
      },
      draw() {
        sky(a, '#fff0d9', '#ffd9b0'); for (let i = 0; i < 9; i++) circle(c, (i * 41) % a.w, a.top + ((i * 31) % (a.h - a.top)), 6 + (i % 3) * 4, 'rgba(255,255,255,.35)'); fx.push(); const y0 = line0(); box(c, left - 2.4, y0 - 4, W + 4.8, bot() - y0 + 8, 4, '#c98a4b'); box(c, left, y0 - 6, W, bot() - y0 + 6, 3, '#fff7ea'); c.setLineDash([2, 2]); line(c, left + 1, y0, left + W - 1, y0, 0.6, over ? '#e2473a' : '#e8c79a'); c.setLineDash([]);
        const orb = (k, px, py, rot, q = 1) => { const [r, f] = BALLS[k], s = r * q; ball(c, px, py, s, f); c.save(); c.translate(px, py); c.rotate(rot); for (const e of [-1, 1]) circle(c, e * s * 0.32, -s * 0.05, s * 0.11, '#1b1420'); c.strokeStyle = '#1b1420'; c.lineWidth = s * 0.08; c.lineCap = 'round'; c.beginPath(); c.arc(0, s * 0.12, s * 0.24, 0.3, PI - 0.3); c.stroke(); c.restore(); };
        for (const b of balls()) orb(b.k, b.x, b.y, b.a, ease(clamp((a.t - b.born) / 160, 0.5, 1))); if (cool < 260) { const px = clamp(x, left + BALLS[cur][0], left + W - BALLS[cur][0]); c.globalAlpha = 0.3; line(c, px, y0 - 6, px, bot(), 0.5, '#c98a4b'); c.globalAlpha = 1; orb(cur, px, y0 - 8, 0); } orb(nx, a.w - 9, a.top + 12, 0, min(1, 5 / BALLS[nx][0])); a.text('Dann', a.w - 9, a.top + 21, 3.4, '#8a5a3a'); fx.draw();
      },
    };
  } };

// ---- Farbflut ----
const flut = { id: 'flut', name: 'Farbflut', unit: true, most: true, secs: [65, 65, 65, 65, 65], goal: [12, 9, 9, 6, 6],
  how: 'Deine Farbe startet oben links beim Stern. Tippe unten eine Farbe an: Deine Fläche nimmt sie an und schluckt die Nachbarn. Flute das ganze Feld!',
  make(a) {
    const { c } = a, L = a.lv, N = [5, 7, 8, 9, 10][L], K = [3, 4, 5, 6, 7][L], fx = juice(c); let g, left, most, wait = 0, waves = [];
    const same = (m) => { const f = m[0], out = new Set([0]), q = [0]; while (q.length) { const i = q.pop(), x = i % N, y = floor(i / N); for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const j = v * N + u; if (u >= 0 && v >= 0 && u < N && v < N && m[j] === f && !out.has(j)) { out.add(j); q.push(j); } } } return out; };
    const paint = (m, f) => { const s = same(m), r = [...m]; for (const i of s) r[i] = f; return r; }, best = (m) => { let b = 0, n = -1; for (let f = 0; f < K; f++) { if (f === m[0]) continue; const r = paint(m, f); let z = same(r).size; for (let f2 = 0; f2 < K && L; f2++) if (f2 !== f) z = max(z, same(r).size + 0.5 * (same(paint(r, f2)).size - same(r).size)); if (z > n) { n = z; b = f; } } return b; };
    const deal = () => { g = Array.from({ length: N * N }, () => int(0, K - 1)); let m = [...g], n = 0; while (same(m).size < N * N && n < 60) { m = paint(m, best(m)); n++; } most = left = n + [4, 3, 2, 1, 0][L]; waves = []; };
    const S = () => min(a.w - 8, a.h - a.top - 27) / N, X = () => (a.w - S() * N) / 2, Y = () => a.top + 5, dot = (i) => [a.w / 2 + (i - (K - 1) / 2) * min(17, (a.w - 6) / K), a.h - 11];
    const press = (f) => { if (wait || f === g[0]) return; const was = same(g).size, r = paint(g, f), now = same(r); for (const i of now) waves[i] = { from: g[i], at: a.t + ((i % N) + floor(i / N)) * 22 }; g = r; left--; a.tone(400 + f * 80); if (now.size === N * N) { wait = 1100; a.add(3, a.w / 2, a.h * 0.42); fx.burst(a.w / 2, a.h * 0.42, HUES, 40, 80); fx.ring(a.w / 2, a.h * 0.42, '#fff', 55); } else if (left <= 0) { wait = 1100; a.say('Zu viele Züge'); a.tone(200); } else if (now.size - was >= N) fx.shake(0.8); };
    deal();
    return {
      state: () => ({ press, best: () => best(g), wait }), down(p) { for (let i = 0; i < K; i++) { const [x, y] = dot(i); if (hypot(p.x - x, p.y - y) < 8.4) return press(i); } }, step(dt) { fx.step(dt); if (wait && (wait -= dt) <= 0) { wait = 0; deal(); } },
      draw() {
        sky(a, '#0f1b3d', '#23306b'); fx.push(); const s = S(), x0 = X(), y0 = Y(), mine = same(g); box(c, x0 - 1.6, y0 - 1.6, s * N + 3.2, s * N + 3.2, 2.4, '#0a1230');
        for (let i = 0; i < N * N; i++) { const w = waves[i], q = w ? clamp((a.t - w.at) / 220, 0, 1) : 1, x = x0 + (i % N) * s, y = y0 + floor(i / N) * s, f = HUES[w && q < 0.5 ? w.from : g[i]], k = w && q < 1 ? 1 - 0.25 * sin(q * PI) : 1, m = (s * (1 - k)) / 2; box(c, x + 0.3 + m, y + 0.3 + m, s * k - 0.6, s * k - 0.6, s * 0.16, shade(f, 0.72)); box(c, x + 0.3 + m, y + 0.3 + m, s * k - 0.6, s * k * 0.86 - 0.6, s * 0.16, mine.has(i) ? f : shade(f, 0.92)); if (mine.has(i)) box(c, x + s * 0.18, y + s * 0.14, s * 0.5, s * 0.1, s * 0.05, 'rgba(255,255,255,.5)'); }
        star(c, x0 + s / 2, y0 + s / 2, s * 0.32, '#fff'); for (let i = 0; i < K; i++) { const [x, y] = dot(i), on = i === g[0]; circle(c, x, y + 1.2, 7, 'rgba(0,0,0,.4)'); ball(c, x, y, on ? 5 : 7, HUES[i]); if (on) { c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, 6.6, 0, TAU); c.stroke(); } } const tx = x0 + s * N + 1.6; if (a.w - tx > 14) { a.text(String(left), (tx + a.w) / 2, a.h * 0.42, 12, left < 4 ? '#ff8a8a' : '#fff'); a.text(left === 1 ? 'Zug' : 'Züge', (tx + a.w) / 2, a.h * 0.42 + 9, 4.4); } else a.text(`noch ${left}`, a.w / 2, a.h - 21.4, 4.6, left < 4 ? '#ff8a8a' : '#fff'); fx.draw();
      },
    };
  } };

// ---- Farbring ----
const farbring = { id: 'farbring', name: 'Farbschild', unit: true, most: true, secs: [50, 48, 46, 45, 45], goal: [24, 28, 34, 36, 36],
  how: 'Dreh den bunten Ring mit dem Finger. Fang jede Kugel mit der gleichen Farbe auf, sonst trifft sie den Stern! Weiß umrandete wechseln unterwegs die Farbe.',
  make(a) {
    const { c } = a, L = a.lv, K = [2, 3, 4, 4, 4][L], fx = juice(c), orbs = []; let rot = 0, spin = 0, grab = null, next = 400, n = 0, hurt = 0; const M = () => [a.w / 2, (a.top + a.h) / 2], R = 17, far = () => max(54, hypot(a.w, a.h - a.top) / 2 - 4), at = (w) => floor(wrap(w - rot) / (TAU / K));
    return {
      state: () => ({ orbs, rot, K, R, turn: (d) => { rot += d; } }), down(p) { const [x, y] = M(); grab ??= { id: p.id, w: atan2(p.y - y, p.x - x) }; }, move(p) { if (grab?.id !== p.id) return; const [x, y] = M(), w = atan2(p.y - y, p.x - x), d = near(w - grab.w); rot += d; spin = d; grab.w = w; }, up(p) { if (grab?.id === p.id) grab = null; },
      step(dt) {
        const q = dt / 1000, [x, y] = M(); fx.step(dt); hurt = max(0, hurt - q * 2); if (!grab) { rot += spin; spin *= exp(-q * 9); } next -= dt; if (next <= 0) { n++; next = max([1100, 780, 560, 460, 378][L], [1900, 1500, 1200, 1050, 919][L] - n * 22); orbs.push({ w: rnd(0, TAU), d: far(), k: int(0, K - 1), v: [17, 21, 22, 23, 24][L] + min(10, n * 0.2), t: 0, turn: [0, 0, 0.35, 0.6, 0.85][L] * rnd(-1, 1), flip: random() < [0, 0, 0.12, 0.25, 0.35][L] }); }
        for (let i = orbs.length; i--;) { const o = orbs[i]; o.d -= o.v * q; o.w += o.turn * q; if (o.flip && o.d < far() * 0.62) { o.flip = false; o.k = (o.k + int(1, K - 1)) % K; fx.burst(x + cos(o.w) * o.d, y + sin(o.w) * o.d, ['#fff', HUES[o.k]], 8, 30, 0); a.tone(700); } if (o.d < R + 3) { const px = x + cos(o.w) * (R + 3), py = y + sin(o.w) * (R + 3); if (at(o.w) === o.k) { orbs.splice(i, 1); a.ok(px, py, true); a.tone(560 + (a.score % 9) * 50); fx.burst(px, py, [HUES[o.k], '#fff'], 12, 55, 0); } else { orbs.splice(i, 1); hurt = 1; a.bad(px, py, 'Autsch!'); fx.shake(2.5); fx.burst(x, y, ['#ff5f6d', '#fff'], 18, 60, 0); } } }
      },
      draw() {
        sky(a, '#160c33', '#3a1a5e', '#160c33'); const [x, y] = M(); fx.push(); for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(255,255,255,${0.05 + 0.02 * sin(a.t / 400 + i)})`; c.lineWidth = 0.5; c.beginPath(); c.arc(x, y, 26 + i * 11 - ((a.t / 120) % 11), 0, TAU); c.stroke(); }
        for (const o of orbs) { const px = x + cos(o.w) * o.d, py = y + sin(o.w) * o.d; for (let i = 1; i < 5; i++) { c.globalAlpha = 0.35 - i * 0.07; circle(c, px + cos(o.w) * i * 2.4, py + sin(o.w) * i * 2.4, 3 - i * 0.4, HUES[o.k]); } c.globalAlpha = 1; if (o.flip) circle(c, px, py, 4.3, '#fff'); ball(c, px, py, 3.2, HUES[o.k]); } c.lineCap = 'butt'; for (const [r, w, k] of [[R, 5.4, 0.6], [R + 0.4, 4, 1], [R + 1.5, 0.7, 1.6]]) for (let i = 0; i < K; i++) { c.strokeStyle = shade(HUES[i], k); c.lineWidth = w; c.beginPath(); c.arc(x, y, r, rot + (i * TAU) / K + 0.04, rot + ((i + 1) * TAU) / K - 0.04); c.stroke(); } const s = 7.5 + sin(a.t / 250) * 0.5; glow(c, x, y, 3, hurt ? '#ff5f6d' : '#ffd23e', 0.3); star(c, x, y, s, hurt ? '#ff8a8a' : '#ffd23e', 5, a.t / 1500); fx.draw();
      },
    };
  } };

export const MODERN2 = [formen, loch, haelfte, labor, stange, fusion, flut, farbring];
