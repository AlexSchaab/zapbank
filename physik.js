// Kleine Physik für die Zeichenspiele und der gemeinsame Ablauf: Level erfinden, zeichnen lassen, laufen lassen.
// Jedes Level entsteht rückwärts: Erst zeichnet das Programm selbst eine Lösung und lässt sie laufen, dann kommt das Ziel dorthin.
// Danach muss dieselbe Lösung auch leicht verwackelt klappen. So gibt es nur Level, die man wirklich schaffen kann.
import { TAU, sin, cos, abs, min, max, hypot, random, circle, box, rnd } from './draw.js';
import { clamp, juice } from './modern.js';

const { PI, sqrt, atan2 } = Math;
export const STEP = 1 / 120;

// ---- Körper: eine Punktkette mit rundem Rand. Ein Punkt ist eine Kugel, eine geschlossene Kette ein Vieleck, eine offene eine Linie. ----
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
export function world({ g = 90 } = {}) {
  const all = [], hits = [];
  const place = (b) => { const s = sin(b.a), k = cos(b.a); for (let i = 0; i < b.p.length; i++) { const [x, y] = b.p[i]; b.q[i][0] = b.x + x * k - y * s; b.q[i][1] = b.y + x * s + y * k; } };
  // m 0: steht fest. pin: dreht sich nur um seine Mitte. sleep: rührt sich erst, wenn etwas dagegen stößt. drive: Antrieb wie bei einem Auto
  const add = (o) => {
    const b = { x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, p: [[0, 0]], r: 1, m: 0, e: 0, mu: 0.4, drive: 0, closed: false, sleep: false, ...o }; b.p = b.p.map((v) => [...v]);
    if (b.m && b.p.length > 1 && !b.pin) { let sx = 0, sy = 0, sl = 0; b.p.forEach((v, i) => { const u = b.p[i + 1] || (b.closed ? b.p[0] : null); if (!u) return; const l = hypot(u[0] - v[0], u[1] - v[1]) + 1e-6; sx += (l * (u[0] + v[0])) / 2; sy += (l * (u[1] + v[1])) / 2; sl += l; }); sx /= sl; sy /= sl; for (const v of b.p) { v[0] -= sx; v[1] -= sy; } b.x += sx; b.y += sy; }
    b.R = max(...b.p.map((v) => hypot(...v))) + b.r; const spread = b.p.reduce((s, v) => s + v[0] ** 2 + v[1] ** 2, 0) / b.p.length;
    b.im = b.m && !b.pin ? 1 / b.m : 0; b.ii = b.m ? 1 / (b.m * (b.p.length === 1 ? 0.5 * b.r * b.r : spread * (b.closed ? 0.55 : 0.75) + b.r * b.r * 0.5)) : 0; if (b.stiff) b.ii = 0; b.q = b.p.map(() => [0, 0]); place(b); all.push(b); return b;
  };
  // Nächste Stelle am Körper B: Normale nach außen und Abstand zur Kette, innen negativ
  const near = (x, y, B, out) => {
    const q = B.q, n = q.length; if (n === 1) { const dx = x - q[0][0], dy = y - q[0][1], d = hypot(dx, dy) || 1e-6; out.nx = dx / d; out.ny = dy / d; out.d = d; return; }
    let best = 1e18, bx = 0, by = 0, ex = 1, ey = 0, inside = false;
    for (let i = 0, k = B.closed ? n : n - 1; i < k; i++) {
      const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % n], ux = x2 - x1, uy = y2 - y1, t = clamp(((x - x1) * ux + (y - y1) * uy) / (ux * ux + uy * uy || 1e-9), 0, 1), px = x1 + ux * t, py = y1 + uy * t, d = (x - px) ** 2 + (y - py) ** 2;
      if (d < best) { best = d; bx = px; by = py; ex = ux; ey = uy; } if (B.closed && y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
    }
    let d = sqrt(best), nx, ny; if (d < 1e-5) { const l = hypot(ex, ey) || 1; nx = ey / l; ny = -ex / l; } else { nx = (x - bx) / d; ny = (y - by) / d; } if (inside) { d = -d; nx = -nx; ny = -ny; } out.nx = nx; out.ny = ny; out.d = d;
  };
  const f = {};
  const probe = (A, B) => { // Ecken von A gegen Kanten von B
    for (const v of A.q) {
      if (abs(v[0] - B.x) > B.R + A.r + 1 || abs(v[1] - B.y) > B.R + A.r + 1) continue; near(v[0], v[1], B, f); const sep = f.d - A.r - B.r; if (sep > 0.12) continue;
      const cx = v[0] - f.nx * (A.r + sep / 2), cy = v[1] - f.ny * (A.r + sep / 2); hits.push({ A, B, nx: f.nx, ny: f.ny, sep, ax: cx - A.x, ay: cy - A.y, bx: cx - B.x, by: cy - B.y, jn: 0, jt: 0 });
    }
  };
  const wake = (b) => { if (b.sleep) { b.sleep = false; b.mates?.forEach(wake); } };
  const step = (h = STEP) => {
    hits.length = 0;
    for (const b of all) if (b.m && !b.sleep) { if (b.im) { b.vy += (b.g ?? g) * h; b.vx *= 0.9994; b.w *= 0.998; } }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const A = all[i], B = all[j]; if ((!A.m || A.sleep) && (!B.m || B.sleep)) continue; if (hypot(A.x - B.x, A.y - B.y) > A.R + B.R + 0.2 || A.ghost || B.ghost) continue;
      const n = hits.length; if (A.p.length === 1) probe(A, B); else if (B.p.length === 1) probe(B, A); else { probe(A, B); probe(B, A); }
      if (hits.length > n) { if (A.sleep && hypot(B.vx, B.vy) + abs(B.w) > 1.5) wake(A); if (B.sleep && hypot(A.vx, A.vy) + abs(A.w) > 1.5) wake(B); if (B.touch || A.touch) { A.touch?.(B); B.touch?.(A); } }
    }
    for (const k of hits) {
      const { A, B, nx, ny } = k, im = (A.sleep ? 0 : A.im) + (B.sleep ? 0 : B.im), ai = A.sleep ? 0 : A.ii, bi = B.sleep ? 0 : B.ii, ra = cross(k.ax, k.ay, nx, ny), rb = cross(k.bx, k.by, nx, ny), ta = cross(k.ax, k.ay, -ny, nx), tb = cross(k.bx, k.by, -ny, nx);
      k.mn = 1 / (im + ai * ra * ra + bi * rb * rb + 1e-9); k.mt = 1 / (im + ai * ta * ta + bi * tb * tb + 1e-9);
      const vn = (A.vx - A.w * k.ay - B.vx + B.w * k.by) * nx + (A.vy + A.w * k.ax - B.vy - B.w * k.bx) * ny, e = max(A.e, B.e), bounce = B.jump || A.jump;
      k.goal = vn < -8 ? max(-e * vn, bounce ? bounce : 0) : 0; k.goal = max(k.goal, min(22, max(0, -k.sep - 0.04) * 0.18 / h)); if (k.sep > 0) k.goal = e > 0.1 ? -1e9 : -k.sep / h; k.mu = sqrt(A.mu * B.mu); k.drive = A.drive + B.drive;
    }
    for (let it = 0; it < 8; it++) for (const k of hits) {
      const { A, B, nx, ny } = k, push = (jx, jy) => { if (!A.sleep) { A.vx += jx * A.im; A.vy += jy * A.im; A.w += cross(k.ax, k.ay, jx, jy) * A.ii; } if (!B.sleep) { B.vx -= jx * B.im; B.vy -= jy * B.im; B.w -= cross(k.bx, k.by, jx, jy) * B.ii; } };
      let dx = A.vx - A.w * k.ay - B.vx + B.w * k.by, dy = A.vy + A.w * k.ax - B.vy - B.w * k.bx; const old = k.jn; k.jn = max(0, old + (k.goal - (dx * nx + dy * ny)) * k.mn); let j = k.jn - old; push(j * nx, j * ny);
      dx = A.vx - A.w * k.ay - B.vx + B.w * k.by; dy = A.vy + A.w * k.ax - B.vy - B.w * k.bx; const cap = k.jn * k.mu, was = k.jt; k.jt = clamp(was + (k.drive - (dx * -ny + dy * nx)) * k.mt, -cap, cap); j = k.jt - was; push(j * -ny, j * nx);
    }
    for (const b of all) if (b.m && !b.sleep) { b.x += b.vx * h * (b.im ? 1 : 0); b.y += b.vy * h * (b.im ? 1 : 0); b.a += b.w * h; if (b.stop) { const [lo, hi] = b.stop; if (b.a < lo || b.a > hi) { b.a = clamp(b.a, lo, hi); b.w = 0; } } place(b); }
  };
  return { all, hits, add, step, wake, near, place, drop: (b) => { const i = all.indexOf(b); if (i >= 0) all.splice(i, 1); } };
}

// ---- Striche ----
export const length = (s) => s.reduce((v, p, i) => (i ? v + hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0);
// Freihandstrich auf wenige Punkte bringen (Douglas-Peucker)
export function slim(s, tol = 0.45) {
  if (s.length < 3) return s; const [a, b] = [s[0], s[s.length - 1]], l = hypot(b[0] - a[0], b[1] - a[1]); let far = 0, at = 0;
  for (let i = 1; i < s.length - 1; i++) { const d = l < 0.5 ? hypot(s[i][0] - a[0], s[i][1] - a[1]) : abs(cross(b[0] - a[0], b[1] - a[1], s[i][0] - a[0], s[i][1] - a[1])) / l; if (d > far) { far = d; at = i; } }
  return far <= tol ? [a, b] : [...slim(s.slice(0, at + 1), tol).slice(0, -1), ...slim(s.slice(at), tol)];
}
export const wall = (w, s, o = {}) => w.add({ x: s[0][0], y: s[0][1], p: s.map((v) => [v[0] - s[0][0], v[1] - s[0][1]]), r: 0.9, ...o });
// Aus einem Strich wird ein fallender Körper. Treffen sich die Enden, ist er innen gefüllt. Mehr Farbe heißt mehr Gewicht.
export function solid(w, s, o = {}) {
  let q = slim(s, 0.7), t = 0.7; while (q.length > 14) q = slim(s, (t *= 1.4)); const shut = q.length > 3 && hypot(s[0][0] - s.at(-1)[0], s[0][1] - s.at(-1)[1]) < 6; if (shut && hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) < 1.6) q = q.slice(0, -1); if (q.length < 2) q = [[s[0][0] - 1, s[0][1]], [s[0][0] + 1, s[0][1]]];
  return w.add({ p: q, r: 1.1, m: max(1.2, length(s) * (o.dense || 0.1)), closed: shut && q.length > 2, mu: 0.5, e: 0.05, ...o });
}
export const pen = (c, pts, w, f, open = true) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (!open) c.closePath(); if (pts.length === 1) c.lineTo(pts[0][0] + 0.01, pts[0][1]); c.stroke(); };
const dense = (s) => s.flatMap((p, i) => { if (!i) return [p]; const o = s[i - 1], n = Math.ceil(hypot(p[0] - o[0], p[1] - o[1]) / 1.4); return Array.from({ length: n }, (_, k) => [o[0] + ((p[0] - o[0]) * (k + 1)) / n, o[1] + ((p[1] - o[1]) * (k + 1)) / n]); }); // so eng, wie ein Finger malt
const wobble = (sol, j) => sol.map((s) => { const [x, y, u, v] = [rnd(-j, j), rnd(-j, j), rnd(-j, j) * 0.7, rnd(-j, j) * 0.7]; if (s.size) { const t = [...s.map((p) => [p[0] + x, p[1] + y])]; t.size = s.size * rnd(1 - j * 0.05, 1 + j * 0.05); return t; } return s.map((p, i) => { const q = i / max(1, s.length - 1) - 0.5; return [p[0] + x + u * q, p[1] + y + v * q]; }); });

// ---- Ablauf ----
// G: level(L, n, H) erfindet ein Level mit sol (Striche) oder gibt null. world(lv) liefert { ink(strich, i), step() → 'win' | 'fail', … }.
export function* attempt(G, lv, strokes) { const w = G.world(lv); strokes.forEach((s, i) => w.ink(s, i)); for (let t = 0, i = 0; t < (lv.T || 9); t += STEP) { const r = w.step(); if (r) return r === 'win'; if (++i % 40 === 0) yield; } return false; } // in Häppchen, damit nichts ruckelt
export function trial(G, lv, strokes) { const it = attempt(G, lv, strokes); for (;;) { const r = it.next(); if (r.done) return r.value; } }
export function* invent(G, L, n, H) {
  for (let i = 0; ; i++) {
    const lv = G.level(L, n, H); yield; if (!lv) continue; lv.H = H; if (!G.dot && !G.straight) lv.sol = lv.sol.map(dense); if (lv.sol.some((s) => s.some((q) => q[0] < 1.5 || q[0] > 98.5 || q[1] < 1.5 || q[1] > H - 1.5 || (G.where && !G.where(lv, q)))) || (!G.dot && !G.straight && lv.sol.reduce((v, s) => v + length(s), 0) > (lv.ink || 90) - 3)) continue; // nur was man auch malen darf
    if (!(yield* attempt(G, lv, lv.sol))) continue; yield; if (!G.calm && (yield* attempt(G, lv, []))) continue; yield;
    const need = G.strict ? 4 : i < 500 ? 3 : 2; let ok = 0; for (let k = 0; k < 4; k++) { ok += yield* attempt(G, lv, wobble(lv.sol, G.wob?.[L] ?? [1.6, 1.3, 1, 0.8, 0.64][L])); if (ok + 3 - k < need) break; } if (ok < need) continue;
    lv.tries = i + 1; return lv;
  }
}
export function sketch(a, G) {
  const { c } = a, L = a.lv, fx = juice(c), H0 = clamp((100 * (a.h - a.top)) / a.w, 60, 140), next = []; let made = 0, seek = null, lv = null, w = null, strokes = [], ghost = [], cur = null, mode = 'plan', tries = 0, still = 0, sum = 0, late = 0, tip = false, k = 1, ox = 0, oy = 0;
  const fit = () => { const H = lv?.H || H0; k = min(a.w / 100, (a.h - a.top) / H); ox = (a.w - 100 * k) / 2; oy = a.top + (a.h - a.top - H * k) / 2; };
  const need = () => lv.need || G.need || 1, most = () => max(need(), lv.max || G.max || 3), ink = () => lv.ink || 90, used = () => strokes.reduce((s, x) => s + length(x), 0);
  const brew = (ms) => { if (next.length > 1) return; const end = performance.now() + ms; seek ??= invent(G, L, made, H0); do { const r = seek.next(); if (r.done) { next.push(r.value); made++; seek = next.length > 1 ? null : invent(G, L, made, H0); if (!seek) return; } } while (performance.now() < end); };
  const reset = () => { w = G.world(lv); strokes = []; mode = G.live ? 'run' : 'plan'; still = 0; };
  const open = () => { lv = next.shift(); tries = 0; ghost = []; tip = false; reset(); fit(); };
  const at = (p) => [clamp((p.x - ox) / k, 1, 99), clamp((p.y - oy) / k, 1, lv.H - 1)];
  const fail = () => { if (w.why) a.say(w.why); ghost = strokes; tries++; a.tone(200); mode = 'lost'; late = 0.55; if (tries >= [1, 2, 3, 4, 5][L]) tip = true; };
  const win = () => { mode = 'won'; late = G.live ? 1 : 1.1; const [x, y] = w.end?.() || [50, lv.H / 2]; fx.burst(ox + x * k, oy + y * k, ['#ffd23e', '#ffffff', '#ff5f8f', '#28c7fa', '#39d98a'], 34, 75, 90); fx.ring(ox + x * k, oy + y * k, '#fff', 22); fx.shake(1); a.add(1, ox + x * k, max(a.top + 14, oy + y * k)); };
  return {
    state: () => ({ lv, mode, strokes, need: lv && need(), w, P: ([x, y]) => ({ x: ox + x * k, y: oy + y * k }), next }),
    down(p) {
      if (!lv || cur || mode === 'won' || mode === 'lost') return; const q = at(p); if (G.live) { if (strokes.length >= most()) { strokes.shift(); w.redo(strokes); } } else if (strokes.length >= most()) return;
      cur = Object.assign([q], { id: p.id, size: G.dot ? 2.5 : 0, left: G.live ? 1e9 : ink() - used() }); cur.on = !G.where || G.where(lv, q, w); if (!cur.on) { a.tone(180); cur = null; }
    },
    move(p) {
      if (!cur || p.id !== cur.id) return; const q = at(p); if (G.dot) { cur[0] = q; return; } if (G.straight) { const [s] = cur, d = hypot(q[0] - s[0], q[1] - s[1]), m = G.straight; cur[1] = d > m ? [s[0] + ((q[0] - s[0]) / d) * m, s[1] + ((q[1] - s[1]) / d) * m] : q; if (G.live) w.redo([...strokes, cur]); return; }
      const o = cur.at(-1), d = hypot(q[0] - o[0], q[1] - o[1]); if (d < 1) return; if (G.where && !G.where(lv, q, w)) return; if (cur.left <= 0) return; if (d > cur.left) { cur.push([o[0] + ((q[0] - o[0]) / d) * cur.left, o[1] + ((q[1] - o[1]) / d) * cur.left]); cur.left = 0; return; } cur.left -= d; cur.push(q);
    },
    up(p) {
      if (!cur || p.id !== cur.id) return; const s = cur; cur = null; if (!G.dot && length(s) < 3) { if (G.live) w.redo(strokes); return; } if (!['plan', 'run'].includes(mode)) return;
      strokes.push(s); if (G.live) w.redo(strokes); else w.ink(s, strokes.length - 1); a.tone(520 + strokes.length * 60); if (mode === 'plan' && strokes.length >= need()) { mode = 'run'; still = 0; }
    },
    step(dt) {
      fx.step(dt); if (!lv) { if (next.length) open(); return; } if (cur && G.dot) cur.size = min(G.dot, cur.size + dt * 0.007);
      if (mode === 'won' || mode === 'lost') { late -= dt / 1000; if (mode === 'won') w.party?.(dt / 1000); if (late <= 0) { if (mode === 'lost') { const cap = (G.tries || [0, 0, 0, 0, 3])[L]; if (cap && tries >= cap && next.length) { a.say('Neue Strecke!'); open(); } else reset(); return; } if (next.length) open(); } return; }
      if (mode !== 'run') { w.idle?.(dt / 1000); return; } sum += dt / 1000; while (sum >= STEP) { sum -= STEP; const r = w.step(); still += STEP; if (r === 'win') return win(); if (r === 'fail' || (!G.live && still > (lv.T || 9))) return fail(); }
    },
    draw() {
      brew(a.t < 0 ? 9 : 3); if (!lv && next.length) open(); fit(); G.back(a, lv, a.t / 1000); if (!lv) { a.text('Emil malt ein Level …', a.w / 2, a.h * 0.5, 5); return; } fx.push(); c.save(); c.translate(ox, oy); c.scale(k, k);
      if (ghost.length && mode === 'plan') { c.globalAlpha = 0.22; ghost.forEach((s, i) => (G.trace ? G.trace(c, s, i, lv) : pen(c, s, 1.6, '#fff'))); c.globalAlpha = 1; }
      if (tip && ['plan', 'run'].includes(mode) && !cur) { c.globalAlpha = 0.5 + 0.25 * sin(a.t / 200); c.setLineDash([1.6, 2.6]); const s = lv.sol[strokes.length % lv.sol.length]; if (strokes.length < lv.sol.length) { if (s.size) { c.strokeStyle = '#fff'; c.lineWidth = 0.9; c.beginPath(); c.arc(...s[0], s.size, 0, TAU); c.stroke(); } else pen(c, s, 1.3, '#fff'); } c.setLineDash([]); c.globalAlpha = 1; }
      G.draw(c, lv, w, a.t / 1000, { strokes, cur, mode, L }); c.restore(); fx.draw();
      if (!G.dot && !G.straight && mode !== 'won') { const q = clamp((ink() - used() - (cur ? length(cur) : 0)) / ink(), 0, 1), W = 30, x = 2, y = (a.top + a.h - W) / 2; box(c, x - 1, y - 1, 4, W + 2, 2, 'rgba(20,14,34,.45)'); box(c, x, y + W * (1 - q), 2, max(2, W * q), 1, q < 0.2 ? '#ff5f6d' : '#ffd23e'); }
    },
  };
}
export const turnOf = (x, y) => atan2(y, x), HALF = PI / 2;
export { circle };
