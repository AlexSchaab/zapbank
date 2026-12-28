// Moderne Spiele, Teil 3: sieben weitere. Maße in Hundertsteln der kurzen Seite, dt in Millisekunden, vier Werte je Liste sind die vier Stufen.
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, int, pick, mix } from './draw.js';
import { drawEmil } from './games.js';
import { clamp, ease, shade, sky, glow, ball, juice } from './modern.js';
import { wrap, near } from './modern2.js';

const { PI, sign, sqrt, exp, atan2 } = Math, HUES = ['#ff5f6d', '#28c7fa', '#ffd23e', '#39d98a', '#b06bff', '#ff9f43', '#ff8fc7'];

// ---- Hügelgleiter ----
const huegel = { id: 'huegel', name: 'Hügelgleiter', unit: true, most: true, secs: [50, 48, 46, 45], goal: [80, 88, 85, 88],
  how: 'Halte den Finger, wenn es bergab geht, dann wirst du schwer und schnell. Lass vor der Kuppe los und flieg! Sammle die Sterne.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c), P = rnd(0, 99), stars = []; let x = 20, y = 0, vx = 30, vy = 0, hold = false, air = false, up = 0, far = 40, paid = 20, zoom = 1, spin = 0;
    const h = (u) => 13 * sin(u * 0.062 + P) + 6 * sin(u * 0.027 + P * 2) + 2.5 * sin(u * 0.11 + P * 3), dh = (u) => (h(u + 0.5) - h(u - 0.5)); y = h(x);
    return {
      state: () => ({ x, y, vx, vy, air, slope: dh(x), h, dh }), down() { hold = true; }, up() { hold = false; },
      step(dt) {
        const q = dt / 1000; fx.step(dt); while (far < x + 300) { far += rnd(45, 80); const n = int(3, 5); for (let i = 0; i < n; i++) stars.push({ x: far + i * 6, y: h(far + i * 6) - 7 - (random() < 0.5 ? 9 * sin(((i + 0.5) / n) * PI) : 0) }); far += n * 6; }
        vy += (hold ? 215 : 62) * q; x += vx * q; y += vy * q; const g = h(x); if (y >= g) { const s = dh(x), l = sqrt(1 + s * s), t = (vx + vy * s) / l, n = (vy - vx * s) / l; if (air) { if (n > 26) { fx.burst(24, 0, '#fff', 1); t > 0 && (vx *= 0.96); } if (up > 0.7) { a.add(2, a.w * 0.4, a.h * 0.4, true); a.say('Super Flug!'); a.tone(880); } } const v = max(24, min(t, 118) - 3.2 * q); vx = v / l; vy = (v * s) / l; y = g; air = false; up = 0; } else if (y < g - 0.6) { air = true; up += q; }
        vx = max(vx, 20); spin = atan2(vy, vx); while (x > paid + 90) { paid += 90; a.add(1, 0, -50, true); } for (const o of stars) if (!o.hit && abs(o.x - x) < 4.4 && abs(o.y - y + 2.5) < 5.5) { o.hit = a.t; a.add(1, 0, -50, true); a.tone(660 + (a.score % 8) * 45); } while (stars[0]?.x < x - 60) stars.shift(); zoom += (clamp(1 - (vx - 40) / 210 - max(0, g - y - 14) / 150, 0.55, 1) - zoom) * min(1, q * 3);
      },
      draw() {
        sky(a, '#5cc8ff', '#b8ecff', '#fff3cf'); circle(c, a.w * 0.8, a.top + 16, 8, '#fff6c2'); const X = (u) => a.w * 0.27 + (u - x) * zoom, Y = (v) => a.top + (a.h - a.top) * 0.62 + (v - max(-20, y * 0.35)) * zoom; for (const [k, f, b] of [[0.2, '#a7d8f0', 0.44], [0.45, '#7fc4a8', 0.56]]) { c.fillStyle = f; c.beginPath(); c.moveTo(0, a.h); for (let i = 0; i <= a.w + 4; i += 4) c.lineTo(i, a.top + (a.h - a.top) * b + 8 * sin((i + x * k) * 0.05 + P) + 4 * sin((i + x * k) * 0.021)); c.lineTo(a.w, a.h); c.fill(); }
        const from = x - (a.w * 0.27) / zoom - 4, to = x + (a.w * 0.73) / zoom + 6, path = (d) => { c.beginPath(); c.moveTo(X(from), a.h + 5); for (let u = from; u <= to; u += 2) c.lineTo(X(u), Y(h(u) + d)); c.lineTo(X(to), a.h + 5); c.closePath(); }; const hue = (x / 9) % 360; fx.push(); for (const [d, l] of [[0, 62], [3, 52], [9, 46], [17, 40]]) { path(d); c.fillStyle = `hsl(${120 + hue} 55% ${l}%)`; c.fill(); }
        for (const o of stars) { if (o.hit && a.t - o.hit > 250) continue; const q = o.hit ? (a.t - o.hit) / 250 : 0, r = 2.2 * zoom * (1 + q); c.globalAlpha = 1 - q; poly(c, Array.from({ length: 10 }, (_, i) => { const w = -PI / 2 + (i * PI) / 5 + sin(a.t / 400 + o.x) * 0.3, k = i % 2 ? r * 0.5 : r * 1.15; return [X(o.x) + k * cos(w), Y(o.y) - q * 5 + k * sin(w)]; }), '#ffd23e'); c.globalAlpha = 1; }
        if (vx > 62) for (let i = 0; i < 7; i++) { const u = (i * 23.7 + a.t * 0.2) % a.w; line(c, a.w - u, a.top + 8 + ((i * 17) % 50), a.w - u + 9, a.top + 8 + ((i * 17) % 50), 0.4, 'rgba(255,255,255,.7)'); } c.save(); c.translate(X(x), Y(y)); c.rotate(air ? spin * 0.6 : Math.atan(dh(x))); c.scale(zoom, zoom); if (hold) c.scale(1.08, 0.9); box(c, -7, -1.4, 14, 1.6, 0.8, a.neon); c.save(); c.scale(-1, 1); c.scale(-1, 1); drawEmil(c, 0, -1.2, 0.17, 0, false); c.restore(); if (air) for (const s of [-1, 1]) poly(c, [[-2, -7], [-9, -11 + 2 * sin(a.t / 60) * s], [-6, -4]], '#fff'); c.restore(); fx.draw(); a.text(`${Math.round(vx * 1.6)} km/h`, a.w - 15, a.h - 6, 4.4);
      },
    };
  } };

// ---- Blockrausch ----
const PIECES = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]];
const bloecke = { id: 'bloecke', name: 'Blockrausch', unit: true, most: true, secs: [65, 65, 65, 65], goal: [12, 11, 12, 12],
  how: 'Zieh die Steine ins Feld. Volle Reihen und Spalten verschwinden und geben Punkte. Mehrere auf einmal geben noch mehr!',
  make(a) {
    const { c } = a, L = a.lv, N = [5, 6, 7, 8][L], pool = PIECES.slice(0, [8, 10, 15, 17][L]), fx = juice(c); let g = Array(N * N).fill(0), tray, drag = null, pops = [], stuck = 0; const wide = () => a.w > (a.h - a.top) * 1.15;
    const S = () => (wide() ? min((a.h - a.top - 7) / N, (a.w - 34) / N) : min((a.w - 6) / N, (a.h - a.top - 34) / N)), org = () => { const s = S(); return wide() ? [(a.w - 30 - s * N) / 2, a.top + (a.h - a.top - s * N) / 2] : [(a.w - s * N) / 2, a.top + 4]; }, slot = (i) => (wide() ? [a.w - 16, a.top + ((i + 0.5) * (a.h - a.top)) / 3] : [((i + 0.5) * a.w) / 3, a.h - 14]);
    const can = (p, x, y, m = g) => p.every(([u, v]) => x + u >= 0 && y + v >= 0 && x + u < N && y + v < N && !m[(y + v) * N + x + u]), any = (p) => { for (let i = 0; i < N * N; i++) if (can(p, i % N, floor(i / N))) return true; return false; };
    const deal = () => { for (let k = 0; k < 30; k++) { tray = [0, 1, 2].map(() => ({ p: pick(pool), f: pick(HUES), in: 0 })); if (tray.filter((t) => any(t.p)).length > (k < 15 ? 2 : 0)) break; } }; deal(); const dim = (p) => [max(...p.map((q) => q[0])) + 1, max(...p.map((q) => q[1])) + 1];
    const place = (i, x, y) => {
      const t = tray[i]; if (!t || !can(t.p, x, y)) return false; for (const [u, v] of t.p) g[(y + v) * N + x + u] = t.f; tray[i] = null; a.tone(420); const rows = [], cols = [], [ox, oy] = org(), s = S(); for (let k = 0; k < N; k++) { if (g.slice(k * N, k * N + N).every(Boolean)) rows.push(k); if (Array.from({ length: N }, (_, j) => g[j * N + k]).every(Boolean)) cols.push(k); } const n = rows.length + cols.length;
      if (n) { const kill = new Set(); for (const r of rows) for (let k = 0; k < N; k++) kill.add(r * N + k); for (const r of cols) for (let k = 0; k < N; k++) kill.add(k * N + r); for (const j of kill) { pops.push({ j, f: g[j], at: a.t + ((j % N) + floor(j / N)) * 12 }); fx.burst(ox + ((j % N) + 0.5) * s, oy + (floor(j / N) + 0.5) * s, g[j], 3, 40); g[j] = 0; } a.add(n === 1 ? 2 : n * 3 - 1, ox + (N * s) / 2, oy + (N * s) / 2); a.tone(620 + n * 130); if (n > 1) { a.say(['', '', 'Doppelt!', 'Dreifach!'][n] || 'Wahnsinn!'); fx.shake(n); } }
      if (tray.every((q) => !q)) deal(); return true;
    };
    const lift = () => (wide() ? 9 : 15), spot = () => { const t = tray[drag.i], [w, h] = dim(t.p), s = S(), [ox, oy] = org(); return [Math.round((drag.x - (w * s) / 2 - ox) / s), Math.round((drag.y - lift() - (h * s) / 2 - oy) / s)]; };
    return {
      state: () => ({ g, N, tray, can, place, stuck }), down(p) { if (drag || stuck) return; for (let i = 0; i < 3; i++) { const [x, y] = slot(i); if (tray[i] && abs(p.x - x) < 15 && abs(p.y - y) < 14) { drag = { i, x: p.x, y: p.y, id: p.id }; return; } } }, move(p) { if (drag?.id === p.id) { drag.x = p.x; drag.y = p.y; } }, up(p) { if (drag?.id !== p.id) return; const [x, y] = spot(); if (!place(drag.i, x, y)) a.tone(180); drag = null; },
      step(dt) { fx.step(dt); for (const t of tray) if (t) t.in = min(1, t.in + dt / 250); pops = pops.filter((p) => a.t < p.at + 260); if (stuck) { stuck -= dt; if (stuck <= 0) { stuck = 0; g.forEach((f, j) => { if (f) pops.push({ j, f, at: a.t + random() * 200 }); }); g.fill(0); deal(); } } else if (!tray.some((t) => t && any(t.p))) { stuck = 1100; a.bad(a.w / 2, a.h * 0.4, 'Kein Platz!'); } },
      draw() {
        sky(a, '#2b1a5a', '#4b2a86'); fx.push(); const s = S(), [ox, oy] = org(), cell = (x, y, f, k = 1) => { const m = (s * (1 - k)) / 2, z = s * k; box(c, x + m + 0.2, y + m + 0.2, z - 0.4, z - 0.4, s * 0.14, shade(f, 0.62)); box(c, x + m + 0.2, y + m + 0.2, z - 0.4, z * 0.88 - 0.4, s * 0.14, f); box(c, x + m + z * 0.16, y + m + z * 0.12, z * 0.68, z * 0.14, z * 0.07, 'rgba(255,255,255,.4)'); };
        box(c, ox - 1.6, oy - 1.6, s * N + 3.2, s * N + 3.2, 2.4, '#1a0f3d'); for (let i = 0; i < N * N; i++) { const x = ox + (i % N) * s, y = oy + floor(i / N) * s; if (g[i]) cell(x, y, stuck ? '#6b6480' : g[i]); else box(c, x + 0.3, y + 0.3, s - 0.6, s - 0.6, s * 0.12, 'rgba(255,255,255,.07)'); } for (const p of pops) { const q = clamp((a.t - p.at) / 260, 0, 1); c.globalAlpha = 1 - q; cell(ox + (p.j % N) * s, oy + floor(p.j / N) * s, shade(p.f, 1 + 0).startsWith('#') ? p.f : p.f, 1 + q * 0.4); } c.globalAlpha = 1;
        if (drag) { const [x, y] = spot(), t = tray[drag.i]; if (can(t.p, x, y)) { c.globalAlpha = 0.4; for (const [u, v] of t.p) cell(ox + (x + u) * s, oy + (y + v) * s, t.f); c.globalAlpha = 1; } } tray.forEach((t, i) => { if (!t) return; const [w, h] = dim(t.p), on = drag?.i === i, z = on ? 1 : min(1, 24 / (max(w, h * (wide() ? 1.1 : 1)) * s)) * ease(t.in), [sx, sy] = on ? [drag.x, drag.y - lift()] : slot(i); if (!on) box(c, sx - 14, sy - 12.6, 28, 25.2, 3, any(t.p) ? 'rgba(255,255,255,.1)' : 'rgba(255,90,90,.16)'); c.save(); c.translate(sx, sy); c.scale(z, z); for (const [u, v] of t.p) cell((u - w / 2) * s, (v - h / 2) * s, any(t.p) ? t.f : '#6b6480'); c.restore(); }); fx.draw();
      },
    };
  } };

// ---- Kabelsalat ----
const crossing = (p, q, r, s) => { const o = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); return o(p, q, r) * o(p, q, s) < -1e-6 && o(r, s, p) * o(r, s, q) < -1e-6; };
const kabel = { id: 'kabel', name: 'Kabelsalat', unit: true, most: true, secs: [70, 70, 70, 70], goal: [6, 6, 6, 6],
  how: 'Alles verheddert! Zieh die Lampen auseinander, bis sich kein Kabel mehr kreuzt. Dann gehen alle Lichter an.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c); let n = 0, P, E, home, bad = new Set(), drag = new Map(), won = 0; const pad = 8, X = (u) => pad + u * (a.w - 2 * pad), Y = (v) => a.top + pad + v * (a.h - a.top - 2 * pad);
    const check = () => { bad = new Set(); for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const [p, q] = E[i], [r, s] = E[j]; if (p !== r && p !== s && q !== r && q !== s && crossing(P[p], P[q], P[r], P[s])) { bad.add(i); bad.add(j); } } return bad.size; };
    const deal = () => { const m = [4, 5, 6, 8][L] + min(3, n); do { home = []; while (home.length < m) { const q = [random(), random()]; if (home.every((o) => hypot((o[0] - q[0]) * 1.3, o[1] - q[1]) > 0.22 - (home.stuck = (home.stuck || 0) + 1) * 0.0008)) home.push(q); } const all = []; for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) all.push([i, j, hypot(home[i][0] - home[j][0], home[i][1] - home[j][1])]); all.sort((p, q) => p[2] - q[2]); E = []; const deg = Array(m).fill(0); for (const [i, j] of all) if (E.length < m * [1.15, 1.25, 1.4, 1.5][L] && deg[i] < 4 && deg[j] < 4 && E.every(([p, q]) => i === p || i === q || j === p || j === q || !crossing(home[i], home[j], home[p], home[q]))) { E.push([i, j]); deg[i]++; deg[j]++; } const o = mix(Array.from({ length: m }, (_, i) => i)); P = o.map((k) => [0.5 + 0.46 * cos((k * TAU) / m), 0.5 + 0.46 * sin((k * TAU) / m)]); if (deg.some((d) => !d)) continue; } while (check() < 2 + L); n++; };
    deal();
    return {
      state: () => ({ P, home, won, bad, X, Y }), down(p) { if (won) return; let b = null, e = 11; P.forEach((q, i) => { const d = hypot(X(q[0]) - p.x, Y(q[1]) - p.y); if (d < e && ![...drag.values()].includes(i)) { e = d; b = i; } }); if (b !== null) { drag.set(p.id, b); a.tone(460); } }, move(p) { const i = drag.get(p.id); if (i === undefined || won) return; P[i] = [clamp((p.x - pad) / (a.w - 2 * pad), 0, 1), clamp((p.y - a.top - pad) / (a.h - a.top - 2 * pad), 0, 1)]; check(); },
      up(p) { drag.delete(p.id); if (!won && !check()) { won = 1200; a.add(2, a.w / 2, a.h * 0.45); fx.ring(a.w / 2, a.h / 2, '#ffd23e', 60); for (const q of P) fx.burst(X(q[0]), Y(q[1]), ['#ffd23e', '#fff'], 6, 40); } }, step(dt) { fx.step(dt); if (won && (won -= dt) <= 0) { won = 0; drag.clear(); deal(); } },
      draw() {
        sky(a, won ? '#2a3f78' : '#141a36', won ? '#46307a' : '#201a3f'); c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 6; i < a.w; i += 9) for (let j = a.top + 5; j < a.h; j += 9) circle(c, i, j, 0.4, 'rgba(255,255,255,.08)'); fx.push(); E.forEach(([p, q], i) => { const [x1, y1, x2, y2] = [X(P[p][0]), Y(P[p][1]), X(P[q][0]), Y(P[q][1])], f = won ? '#ffd23e' : bad.has(i) ? '#ff5f6d' : '#39d98a'; c.globalAlpha = 0.25; line(c, x1, y1, x2, y2, 2.6, f); c.globalAlpha = 1; line(c, x1, y1, x2, y2, 1, f); if (!bad.has(i)) { const t = (a.t / 900 + i * 0.3) % 1; circle(c, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 0.9, '#fff'); } });
        P.forEach((q, i) => { const x = X(q[0]), y = Y(q[1]), on = won || !E.some((e, j) => bad.has(j) && e.includes(i)), held = [...drag.values()].includes(i), r = held ? 5.6 : 4.6; if (on) glow(c, x, y, r, '#ffe27a', 0.22); circle(c, x, y + 0.8, r, 'rgba(0,0,0,.4)'); circle(c, x, y, r, on ? '#ffd23e' : '#6d7299'); circle(c, x - r * 0.3, y - r * 0.35, r * 0.3, 'rgba(255,255,255,.7)'); circle(c, x, y, r * 0.35, on ? '#fff' : '#3b3f63'); }); fx.draw();
      },
    };
  } };

// ---- Farbleitungen ----
// Ein zufälliger Weg durch alle Felder, in Stücke geschnitten: So lässt sich jedes Feld lösen
export function weave(N, K) {
  let p = []; for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) p.push([y % 2 ? N - 1 - i : i, y]);
  for (let k = 0; k < N * N * 12; k++) { if (random() < 0.5) p.reverse(); const [x, y] = p[0], o = pick([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => [x + u, y + v]).filter(([u, v]) => u >= 0 && v >= 0 && u < N && v < N)), j = p.findIndex((q) => q[0] === o[0] && q[1] === o[1]); if (j > 1) p = [...p.slice(0, j).reverse(), ...p.slice(j)]; }
  for (;;) { const cuts = [0, ...mix(Array.from({ length: N * N - 1 }, (_, i) => i + 1)).slice(0, K - 1).sort((u, v) => u - v), N * N], l = cuts.slice(1).map((e, i) => p.slice(cuts[i], e)); if (l.every((s) => s.length > 2 && abs(s[0][0] - s.at(-1)[0]) + abs(s[0][1] - s.at(-1)[1]) > 1)) return l; }
}
const leitung = { id: 'leitung', name: 'Farbleitungen', unit: true, most: true, secs: [70, 70, 70, 70], goal: [12, 14, 14, 14],
  how: 'Verbinde gleiche Farben mit dem Finger. Die Leitungen dürfen sich nicht kreuzen!',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c); let n = 0, N, sol, way, cur = -1, id = null, won = 0; const deal = () => { N = [4, 5, 5, 6][L] + (n > 1 && L ? 1 : 0); sol = weave(N, min(7, [3, 4, 5, 5][L] + (n > 1 ? 1 : 0))); way = sol.map(() => []); n++; cur = -1; }; deal();
    const S = () => min(a.w - 8, a.h - a.top - 8) / N, org = () => [(a.w - S() * N) / 2, a.top + (a.h - a.top - S() * N) / 2], at = (p) => { const [x, y] = org(), u = floor((p.x - x) / S()), v = floor((p.y - y) / S()); return u < 0 || v < 0 || u >= N || v >= N ? null : [u, v]; }, eq = (p, q) => p && q && p[0] === q[0] && p[1] === q[1], ends = (i) => [sol[i][0], sol[i].at(-1)], full = (i) => way[i].length > 1 && ends(i).every((e) => way[i].some((q) => eq(q, e)));
    const go = (q) => { const w = way[cur], l = w.at(-1); if (eq(q, l)) return; const back = w.findIndex((o) => eq(o, q)); if (back >= 0) { w.length = back + 1; return; } if (abs(q[0] - l[0]) + abs(q[1] - l[1]) !== 1 || full(cur)) return; if (sol.some((_, i) => i !== cur && ends(i).some((e) => eq(e, q)))) return; way.forEach((o, i) => { const j = i === cur ? -1 : o.findIndex((r) => eq(r, q)); if (j >= 0) o.length = j; }); w.push(q); a.tone(380 + w.length * 28); if (full(cur)) { const [x, y] = org(), s = S(); a.tone(880); fx.burst(x + (q[0] + 0.5) * s, y + (q[1] + 0.5) * s, HUES[cur], 14, 45); if (way.every((_, i) => full(i))) { won = 900; a.add(sol.length, a.w / 2, a.h * 0.45); fx.ring(a.w / 2, a.h / 2, '#fff', 60); fx.burst(a.w / 2, a.h / 2, HUES, 36, 80); } } };
    return {
      state: () => ({ sol, way, full, won, center: ([u, v]) => ({ x: org()[0] + (u + 0.5) * S(), y: org()[1] + (v + 0.5) * S() }) }), down(p) { if (won || id !== null) return; const q = at(p); if (!q) return; let i = sol.findIndex((_, k) => ends(k).some((e) => eq(e, q))); if (i >= 0) way[i] = [q]; else { i = way.findIndex((o) => o.some((r) => eq(r, q))); if (i < 0) return; way[i].length = way[i].findIndex((r) => eq(r, q)) + 1; } cur = i; id = p.id; a.tone(440); }, up(p) { if (p.id === id) { id = null; cur = -1; } },
      move(p) { if (p.id !== id || won) return; const q = at(p); if (!q || cur < 0) return; for (let k = 0; k < 8 && !eq(way[cur].at(-1), q); k++) { const [x, y] = way[cur].at(-1), dx = q[0] - x, dy = q[1] - y, l = way[cur].length; go(abs(dx) >= abs(dy) ? [x + sign(dx), y] : [x, y + sign(dy)]); if (won || way[cur].length === l) break; } }, step(dt) { fx.step(dt); if (won && (won -= dt) <= 0) { won = 0; deal(); } },
      draw() {
        sky(a, '#0b1026', '#1b2350'); fx.push(); const s = S(), [ox, oy] = org(); box(c, ox - 1.4, oy - 1.4, s * N + 2.8, s * N + 2.8, 2, '#060a1c'); for (let i = 0; i < N * N; i++) box(c, ox + (i % N) * s + 0.3, oy + floor(i / N) * s + 0.3, s - 0.6, s - 0.6, s * 0.08, 'rgba(255,255,255,.06)'); const C = ([u, v]) => [ox + (u + 0.5) * s, oy + (v + 0.5) * s];
        way.forEach((w, i) => { if (!w.length) return; for (const [u, v] of w) { c.globalAlpha = full(i) ? 0.26 : 0.13; box(c, ox + u * s + 0.3, oy + v * s + 0.3, s - 0.6, s - 0.6, s * 0.08, HUES[i]); } c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round'; for (const [z, f] of [[0.36, HUES[i]], [0.1, shade(HUES[i], 1.6)]]) { c.strokeStyle = f; c.lineWidth = s * z; c.beginPath(); w.forEach((q, k) => { const [x, y] = C(q); k ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); } if (full(i)) { const k = (a.t / 160 + i) % (w.length - 1), [x1, y1] = C(w[floor(k)]), [x2, y2] = C(w[floor(k) + 1]), t = k % 1; circle(c, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, s * 0.12, '#fff'); } });
        sol.forEach((_, i) => { for (const e of ends(i)) { const [x, y] = C(e); if (full(i) || i === cur) glow(c, x, y, s * 0.3, HUES[i], 0.25); circle(c, x, y + s * 0.05, s * 0.34, shade(HUES[i], 0.55)); ball(c, x, y, s * 0.33 * (i === cur ? 1.1 : 1), HUES[i]); } }); fx.draw();
      },
    };
  } };

// ---- Nadelrad ----
const nadel = { id: 'nadel', name: 'Nadelrad', unit: true, most: true, secs: [50, 48, 46, 45], goal: [34, 38, 38, 34],
  how: 'Tippe, um eine Nadel ins Rad zu schießen. Triff nie eine andere Nadel! Goldene Punkte am Rand zählen doppelt.',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c); let n = 0, rot = 0, pins, gems, left, v, shot = null, kick = 0, out = 0, flip = 0; const M = () => [a.w / 2, a.top + (a.h - a.top) * 0.38], R = 13, LEN = 13, GAP = [0.17, 0.19, 0.21, 0.23][L];
    const deal = () => { n++; pins = Array.from({ length: min(5, [0, 1, 2, 3][L] + floor(n / 2)) }, (_, i, l) => (i * TAU) / max(1, min(5, [0, 1, 2, 3][L] + floor(n / 2)))); gems = Array.from({ length: [2, 2, 3, 3][L] }, (_, i) => wrap(i * 2.1 + rnd(0.3, 0.9))).filter((g) => pins.every((p) => abs(near(p - g)) > 0.3)); left = [6, 7, 8, 9][L] + min(4, n - 1); v = [1.5, 1.9, 2.3, 2.7][L] * pick([-1, 1]) * (1 + min(0.5, n * 0.07)); out = 0; flip = rnd(2, 4); }; deal();
    const speed = () => (L > 0 && n > 1 ? v * (0.72 + 0.55 * sin(a.t / 900)) : v), fire = () => { if (!shot && !out) { shot = { d: a.h - M()[1] - 8 }; a.tone(520); } };
    return {
      state: () => ({ pins, rot, gems, speed: speed(), GAP, ready: !shot && !out, fire, dist: a.h - M()[1] - 8 - R - LEN }), down: fire,
      step(dt) {
        const q = dt / 1000, [x, y] = M(); fx.step(dt); kick *= exp(-q * 12); if (out) { out -= dt; if (out <= 0) deal(); return; } rot = wrap(rot + speed() * q); if (L > 1 && (flip -= q) <= 0) { flip = rnd(2, 4.5); v = -v; } if (!shot) return; shot.d -= 260 * q; if (shot.d > R + LEN) return; shot = null; const w = wrap(PI / 2 - rot);
        if (pins.some((p) => abs(near(p - w)) < GAP)) { a.bad(x, y + R + LEN + 4, 'Klirr!'); fx.shake(3); fx.burst(x, y + R + LEN, ['#ff5f6d', '#fff'], 20, 70, 120); return; } pins.push(w); left--; kick = 1; const g = gems.findIndex((e) => abs(near(e - w)) < 0.2); if (g >= 0) { gems.splice(g, 1); a.add(2, x, y + R + 8, true); a.tone(1100); fx.burst(x, y + R, ['#ffd23e', '#fff'], 22, 60); } else a.ok(x, y + R + 8, true); a.tone(640 + (pins.length % 10) * 35); fx.burst(x, y + R, '#fff', 6, 35); if (left <= 0) { out = 750; a.add(2, x, y - R - 8); fx.ring(x, y, '#ffd23e', 50); fx.burst(x, y, HUES, 40, 90); }
      },
      draw() {
        const h = (n * 47) % 360; const g = c.createLinearGradient(0, a.top, 0, a.h); g.addColorStop(0, `hsl(${h + 250} 55% 22%)`); g.addColorStop(1, `hsl(${h + 300} 60% 40%)`); c.fillStyle = g; c.fillRect(0, 0, a.w, a.h); fx.push(); const [x, y0] = M(), y = y0 - kick * 1.4, s = out ? 1 - ease(1 - out / 750) : 1, pin = (x1, y1, x2, y2, f) => { line(c, x1, y1, x2, y2, 0.8, '#e8ebf7'); ball(c, x2, y2, 1.9, f); };
        c.save(); c.translate(x, y); c.scale(s, s); pins.forEach((p, i) => { const w = p + rot; pin(cos(w) * R, sin(w) * R, cos(w) * (R + LEN), sin(w) * (R + LEN), HUES[i % 7]); }); circle(c, 0, 1.2, R, 'rgba(0,0,0,.35)'); circle(c, 0, 0, R, '#fff'); circle(c, 0, 0, R * 0.84, `hsl(${h + 190} 80% 58%)`); c.rotate(rot); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.08)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 0.84, (i * TAU) / 6, ((i + 1) * TAU) / 6); c.fill(); } for (const e of gems) glow(c, cos(e) * R, sin(e) * R, 1.7, '#ffd23e', 0.35); c.rotate(-rot); circle(c, 0, 0, R * 0.42, '#1b1420'); a.text(String(left), 0, 0.3, 7); c.restore();
        const f = HUES[pins.length % 7]; if (shot) pin(x, y0 + shot.d - LEN, x, y0 + shot.d, f); else if (!out) { c.globalAlpha = 0.18; line(c, x, y0 + R + LEN, x, a.h - 22, 0.4, '#fff'); c.globalAlpha = 1; pin(x, a.h - 8 - LEN, x, a.h - 8 + sin(a.t / 150) * 0.5, f); } fx.draw();
      },
    };
  } };

// ---- Umlaufsprung ----
const orbit = { id: 'orbit', name: 'Umlaufsprung', unit: true, most: true, secs: [50, 48, 46, 45], goal: [12, 15, 17, 19],
  how: 'Die Rakete kreist um den Planeten. Tippe im richtigen Moment, dann saust sie geradeaus los. Lande beim nächsten Planeten!',
  make(a) {
    const { c } = a, L = a.lv, fx = juice(c), P = [], tail = []; let cur = 0, w = PI / 2, dir = 1, fly = null, cam = 0, made = 0, combo = 0, since = 0; const OM = [2.1, 2.5, 2.9, 3.3][L], V = [62, 70, 78, 86][L];
    const add = () => { const p = P.at(-1), r = rnd(3.6, 6.2), side = made % 2 ? 1 : -1; P.push({ x: p ? clamp(p.x + side * rnd(10, 27), 18, a.w - 18) : a.w / 2, y: p ? p.y - rnd(30, 37) : 0, r, o: r + rnd(5.5, 7), f: HUES[made % 7], ring: random() < 0.4, no: made }); made++; }; for (let i = 0; i < 8; i++) add(); const Y = (v) => a.top + (a.h - a.top) * 0.74 + v - cam, pos = () => (fly ? [fly.x, fly.y] : [P[cur].x + cos(w) * P[cur].o, P[cur].y + sin(w) * P[cur].o]), jump = () => { if (fly) return; const [x, y] = pos(); fly = { x, y, vx: -sin(w) * dir * V, vy: cos(w) * dir * V, t: 0 }; a.tone(500); };
    return {
      state: () => ({ P, cur, w, dir, fly, jump, V, OM }), down: jump,
      step(dt) {
        const q = dt / 1000; fx.step(dt); const [px, py] = pos(); tail.push([px, py]); if (tail.length > 16) tail.shift(); cam += (P[cur].y - cam) * min(1, q * 5); if (!fly) { w += dir * OM * q; since += q; return; } fly.x += fly.vx * q; fly.y += fly.vy * q; fly.t += q;
        for (let i = max(0, cur - 1); i < P.length; i++) { if (i === cur && fly.t < 0.35) continue; const p = P[i], d = hypot(fly.x - p.x, fly.y - p.y); if (d > p.o + [3.4, 2.4, 1.6, 1.1][L]) continue; const dx = fly.x - p.x, dy = fly.y - p.y; dir = dx * fly.vy - dy * fly.vx > 0 ? 1 : -1; w = atan2(dy, dx); fly = null; if (i > cur) { const n = i - cur; combo = since < 1.3 ? combo + 1 : 0; a.add(n + (combo > 2 ? 1 : 0), p.x, Y(p.y) - 10, true); a.tone(600 + min(9, combo) * 60); fx.burst(p.x, Y(p.y), [p.f, '#fff'], 14, 45, 0); if (combo === 3) a.say('Blitzstart!'); cur = i; } since = 0; while (P.length < cur + 7) add(); while (cur > 3) { P.shift(); cur--; } return; }
        if (fly.x < -4 || fly.x > a.w + 4 || Y(fly.y) < a.top - 8 || Y(fly.y) > a.h + 6) { a.bad(clamp(fly.x, 14, a.w - 14), clamp(Y(fly.y), a.top + 14, a.h - 10), 'Verflogen!'); fx.shake(2); fly = null; combo = 0; since = 0; w = PI / 2; tail.length = 0; }
      },
      draw() {
        sky(a, '#0a0b2a', '#22145a', '#5a1f6e'); for (let i = 0; i < 46; i++) { const y = (((i * 38.2 - cam * (0.1 + (i % 3) * 0.12)) % (a.h - a.top)) + a.h - a.top) % (a.h - a.top); circle(c, (i * 61.8) % a.w, a.top + y, 0.25 + (i % 3) * 0.18, 'rgba(255,255,255,.7)'); } fx.push();
        P.forEach((p, i) => { const y = Y(p.y); if (y < -20 || y > a.h + 20) return; c.strokeStyle = i === cur ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.2)'; c.lineWidth = 0.4; c.setLineDash([1.6, 1.6]); c.beginPath(); c.arc(p.x, y, p.o, 0, TAU); c.stroke(); c.setLineDash([]); if (i === cur + 1) { c.globalAlpha = 0.12 + 0.08 * sin(a.t / 200); circle(c, p.x, y, p.o, p.f); c.globalAlpha = 1; } ball(c, p.x, y, p.r, p.f); if (p.ring) { c.strokeStyle = shade(p.f, 1.5); c.lineWidth = 0.9; c.beginPath(); c.ellipse(p.x, y, p.r * 1.6, p.r * 0.45, -0.35, -0.2, PI + 0.2); c.stroke(); } else { oval(c, p.x + p.r * 0.3, y + p.r * 0.3, p.r * 0.25, p.r * 0.2, shade(p.f, 0.75)); oval(c, p.x - p.r * 0.2, y + p.r * 0.5, p.r * 0.16, p.r * 0.12, shade(p.f, 0.75)); } });
        tail.forEach(([x, y], i) => { c.globalAlpha = (i / tail.length) * 0.5; circle(c, x, Y(y), (i / tail.length) * 1.4, '#ffb347'); }); c.globalAlpha = 1; const [x, y] = pos(), an = fly ? atan2(fly.vy, fly.vx) : w + (dir * PI) / 2; if (!fly && L < 2) for (let i = 1; i < 7; i++) circle(c, x + cos(an) * i * 3.2, Y(y) + sin(an) * i * 3.2, 0.35, `rgba(255,255,255,${0.6 - i * 0.08})`); c.save(); c.translate(x, Y(y)); c.rotate(an); if (fly) poly(c, [[-3, -1.1], [-3, 1.1], [-6 - random() * 3, 0]], '#ff9f43'); poly(c, [[-3, -2.6], [-0.5, -1.2], [-0.5, 1.2], [-3, 2.6]], a.neon); oval(c, 0, 0, 3.8, 1.7, '#fff'); poly(c, [[1.9, -1.3], [4.4, 0], [1.9, 1.3]], '#ff5f6d'); circle(c, 0.4, 0, 0.8, '#28c7fa'); c.restore(); fx.draw();
      },
    };
  } };

// ---- Neonklavier ----
const klavier = { id: 'klavier', name: 'Neonklavier', unit: true, most: true, secs: [45, 45, 44, 42], goal: [32, 54, 84, 110],
  how: 'Tippe die leuchtenden Tasten, bevor sie unten ankommen. Dann spielst du eine Melodie. Es wird immer schneller!',
  make(a) {
    const { c } = a, L = a.lv, N = [3, 4, 4, 4][L], H = [30, 26, 24, 22][L], fx = juice(c), tiles = [], SCALE = [262, 294, 330, 392, 440, 523, 587, 659], mel = (() => { const m = []; let k = 3; for (let i = 0; i < 8; i++) { m.push(k); k = clamp(k + pick([-2, -1, -1, 1, 1, 2]), 0, 7); } return [...m, ...m.slice(0, 6), 2, 0, ...m.map((v) => min(7, v + 2)), ...m.slice(0, 6), 1, 0]; })(); let y = 0, made = 0, last = -1, n = 0, run = 0, glowAt = Array(4).fill(-1e9), stop = 0;
    const V = () => [26, 38, 52, 66][L] * (1 + min(0.55, (a.t / 1000) * 0.012)), add = () => { let k; do k = int(0, N - 1); while (k === last && random() < 0.8); last = k; tiles.push({ k, at: made * H, hit: 0 }); if (L > 1 && random() < 0.12) tiles.push({ k: (k + int(1, N - 1)) % N, at: made * H, hit: 0 }); made++; }, Y = (t) => a.top + y - t.at, hitTile = (k) => { const t = tiles.find((o) => !o.hit && o.k === k && Y(o) > a.top - H * 0.2), low = tiles.find((o) => !o.hit); glowAt[k] = a.t; if (!t || (low && t.at > low.at + 1)) { if (Y(low || { at: 1e9 }) > a.top) { a.bad((k + 0.5) * (a.w / N), a.h * 0.6, 'Falsch!'); run = 0; fx.shake(1.5); } return; } t.hit = a.t; run++; const x = (k + 0.5) * (a.w / N), yy = min(a.h - 8, Y(t) + H / 2); a.add(1, x, yy, true); a.tone(SCALE[mel[n++ % mel.length]]); fx.burst(x, yy, [HUES[k], '#fff'], 8, 45); if (run % 25 === 0) { a.add(3, a.w / 2, a.h * 0.4, true); } };
    return {
      state: () => ({ tiles, Y, H, hit: hitTile, N, floorY: a.h }), down(p) { if (!stop && p.y > a.top) hitTile(clamp(floor((p.x / a.w) * N), 0, N - 1)); },
      step(dt) { const q = dt / 1000; fx.step(dt); if (stop) { stop = max(0, stop - dt); return; } y += V() * q; while (made * H < y + H * 2) add(); for (const t of tiles) if (!t.hit && Y(t) > a.h - 1) { t.hit = a.t; t.miss = true; a.bad((t.k + 0.5) * (a.w / N), a.h - 14, 'Verpasst!'); run = 0; fx.shake(2); stop = 260; } while (tiles[0] && Y(tiles[0]) > a.h + H) tiles.shift(); },
      draw() {
        sky(a, '#07091f', '#1c0f45', '#3d0f4f'); const w = a.w / N; for (let k = 0; k < N; k++) { const q = clamp(1 - (a.t - glowAt[k]) / 350, 0, 1); if (q) { const g = c.createLinearGradient(0, a.h, 0, a.top); g.addColorStop(0, HUES[k]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = q * 0.45; c.fillStyle = g; c.fillRect(k * w, a.top, w, a.h); c.globalAlpha = 1; } if (k) line(c, k * w, a.top, k * w, a.h, 0.3, 'rgba(255,255,255,.2)'); } fx.push();
        for (const t of tiles) { const yy = Y(t), q = t.hit ? clamp((a.t - t.hit) / 260, 0, 1) : 0; if (q >= 1 || yy > a.h) continue; const f = t.miss ? '#ff3b4e' : HUES[t.k], m = 1.1 - q * 3; c.globalAlpha = 1 - q; c.globalAlpha *= 0.25; box(c, t.k * w + m - 1, yy - 1, w - 2 * m + 2, H + 0.6, 3.4, f); c.globalAlpha = 1 - q; box(c, t.k * w + m, yy, w - 2 * m, H - 1.6, 2.6, shade(f, 0.7)); box(c, t.k * w + m, yy, w - 2 * m, H - 3.4, 2.6, f); box(c, t.k * w + m + 2, yy + 1.8, w - 2 * m - 4, 1.4, 0.7, 'rgba(255,255,255,.6)'); circle(c, (t.k + 0.5) * w, yy + H * 0.52, 2.6, 'rgba(255,255,255,.85)'); c.globalAlpha = 1; } box(c, 0, a.h - 1.2, a.w, 1.2, 0, a.neon); if (run > 4) a.text(`${run} am Stück`, a.w / 2, a.top + 7, 5, '#ffd23e'); fx.draw();
      },
    };
  } };

export const MODERN3 = [huegel, bloecke, kabel, leitung, nadel, orbit, klavier];
