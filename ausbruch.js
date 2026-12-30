// Das Spiel im Gefängnis: Emil schleicht durch die Gänge, sammelt Schlüssel und flieht durchs Tor.
// Gerechnet wird in Zellen: Zelle (x, y) reicht von x bis x+1. Zufälliger Grundriss, jeder Ort ist erreichbar.
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, pick, mix } from './draw.js';
import { drawEmil } from './games.js';

const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], { atan2, PI } = Math;

// Jeder Ausbruch hat ein anderes Motto, nie zweimal hintereinander dasselbe
const PLANS = ['Nachtrunde', 'Stromausfall', 'Flutlicht', 'Lasergang', 'Geheimtunnel'];
let last = '';

// Reines Pech, für das man nichts kann. Je höher die Stufe, desto mehr davon steckt im Gefängnis. „mild“ gibt es auch schon ab sieben Jahren
const ZONKS = ['banane', 'niesen', 'schoko', 'falltuer', 'falltuer', 'aufzug', 'taube', 'kiste'], MILD = 3, MANY = [0, 1, 3, 4, 5], DIRECTOR = [0, 0, 0.1, 0.16, 0.22];
const WORDS = { falltuer: ['Falltür! Und tschüss!', 'Da war doch eben noch Boden!'], banane: ['Bananenschale!', 'Wer lässt denn sowas liegen?'], aufzug: ['Der Boden war ein Aufzug!', 'Wo bin ich denn jetzt?'], schoko: ['Der Schlüssel ist aus Schokolade!', 'Lecker, aber falscher Schlüssel!'], niesen: ['Hatschi! Alle haben es gehört!', 'Emil pupst. Laut.'], taube: ['Eine Taube klaut den Schlüssel!', 'He! Das ist mein Schlüssel!'], kiste: ['In der Kiste sitzt schon ein Wärter!'], direktor: ['Hinter dem Tor steht der Direktor!', 'Falsches Tor. Hier wohnt der Wachhund!'] };

export const AUSBRUCH = {
  id: 'ausbruch', name: 'Der große Ausbruch', solo: true, unit: true, secs: [120, 100, 90, 80, 80], goal: [1, 2, 2, 3, 3],
  how: 'Zieh Emil mit dem Finger durch die Gänge. Hol alle Schlüssel und lauf zum Tor. Bleib aus dem Licht, in Kisten sieht dich niemand! Jedes Mal ist das Gefängnis anders. Auf höheren Stufen brauchst du auch noch Glück!',
  make(a, plan = pick(PLANS.filter((p) => p !== last)), luck = null) {
    last = plan; let told = false;
    const { c } = a, L = a.lv, W = a.w, H = a.h - a.top, n = [4, 5, 6, 7, 8][L], S = min(W, H) / (n + 0.3), C = max(3, floor((W - 1) / S)), R = max(3, floor((H - 1) / S));
    const ox = (W - C * S) / 2, oy = a.top + (H - R * S) / 2, id = (x, y) => y * C + x, inside = (x, y) => x >= 0 && y >= 0 && x < C && y < R;
    const open = Array.from({ length: C * R }, () => [false, false, false, false]);
    const carve = (x, y, d) => { const [dx, dy] = DIR[d]; open[id(x, y)][d] = open[id(x + dx, y + dy)][(d + 2) % 4] = true; };
    // Erst ein Labyrinth, dann viele Wände weg: Es gibt immer einen Umweg um einen Wärter.
    const seen = new Set([0]), stack = [[0, 0]];
    while (stack.length) { const [x, y] = stack.at(-1), next = mix([0, 1, 2, 3]).find((d) => { const k = [x + DIR[d][0], y + DIR[d][1]]; return inside(...k) && !seen.has(id(...k)); }); if (next === undefined) { stack.pop(); continue; } carve(x, y, next); const k = [x + DIR[next][0], y + DIR[next][1]]; seen.add(id(...k)); stack.push(k); }
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) for (const d of [0, 1]) if (inside(x + DIR[d][0], y + DIR[d][1]) && random() < 0.42) carve(x, y, d);
    const flood = (from) => { const dist = Array(C * R).fill(-1); dist[from] = 0; const q = [from]; for (const k of q) DIR.forEach(([dx, dy], d) => { if (!open[k][d]) return; const m = k + dx + dy * C; if (dist[m] < 0) { dist[m] = dist[k] + 1; q.push(m); } }); return dist; };
    const mid = (k) => [(k % C) + 0.5, floor(k / C) + 0.5], cell = (x, y) => id(min(C - 1, max(0, floor(x))), min(R - 1, max(0, floor(y))));
    // Freie Sicht: in kleinen Schritten von Zelle zu Zelle, nur durch offene Seiten
    const see = (x0, y0, x1, y1) => {
      const len = hypot(x1 - x0, y1 - y0), m = max(1, Math.ceil(len / 0.07)); let k = cell(x0, y0);
      for (let i = 1; i <= m; i++) { const x = x0 + ((x1 - x0) * i) / m, y = y0 + ((y1 - y0) * i) / m; if (!inside(floor(x), floor(y))) return (i - 1) / m; const j = cell(x, y); if (j === k) continue; const d = DIR.findIndex(([dx, dy]) => k + dx + dy * C === j && abs((j % C) - (k % C)) < 2); if (d < 0 || !open[k][d]) return (i - 1) / m; k = j; }
      return 1;
    };
    const start = id(0, R - 1), gate = id(C - 1, 0), far = flood(start), all = mix([...Array(C * R).keys()]).filter((k) => k !== start && k !== gate);
    const keys = []; for (const k of [...all].sort((p, q) => (far[q] > 2) - (far[p] > 2))) { if (keys.length === a.goal) break; if (keys.every((o) => hypot(mid(o)[0] - mid(k)[0], mid(o)[1] - mid(k)[1]) >= 2)) keys.push(k); }
    while (keys.length < a.goal) keys.push(all.find((k) => !keys.includes(k)));
    const crates = all.filter((k) => !keys.includes(k)).slice(0, [3, 4, 5, 5, 5][L]), got = new Set();
    const REACH = [1.15, 1.5, 1.9, 2.2, 2.5][L], WIDE = [0.42, 0.45, 0.48, 0.5, 0.52][L], PATIENCE = [1100, 700, 430, 300, 209][L], RUN = 3.1, WALK = [0.65, 0.95, 1.2, 1.4, 1.6][L];
    const posts = all.filter((k) => far[k] > 3), guards = Array.from({ length: max(1, [1, 2, 3, C * R > 60 ? 4 : 3, 5][L] - (plan === 'Flutlicht' || plan === 'Lasergang' ? 1 : 0)) }, () => { const k = pick(posts.length ? posts : all), [x, y] = mid(k); return { x, y, dir: rnd(0, TAU), goal: k, rest: rnd(300, 900) }; });
    const me = { x: mid(start)[0], y: mid(start)[1], step: 0, walk: false, face: 1 }; let aim = null, alarm = 0, lives = [3, 2, 1, 1, 1][L], stun = 0, hidden = false, foot = 0;
    const lamps = Array.from({ length: plan === 'Flutlicht' ? [1, 2, 2, 3, 4][L] : 0 }, () => ({ x: C - 0.5, y: rnd(0.5, R - 0.5), tx: rnd(0.5, C - 0.5), ty: rnd(0.5, R - 0.5), r: [0.45, 0.55, 0.62, 0.7, 0.78][L] }));
    // Laser: sperren offene Durchgänge im Takt. Tunnel: zwei Luken, die verbunden sind.
    const beams = plan !== 'Lasergang' ? [] : mix([...Array(C * R).keys()].flatMap((k) => [0, 1].filter((d) => open[k][d]).map((d) => ({ k, d, off: rnd(0, 3600) })))).filter((b) => ![b.k, b.k + DIR[b.d][0] + DIR[b.d][1] * C].some((k) => k === start || k === gate)).slice(0, [3, 5, 8, 11, 14][L]);
    const phase = (b) => (a.t + b.off) % 3600, ON = [1100, 1400, 1700, 1900, 2100][L], beaming = (b) => phase(b) > 3600 - ON;
    const beamEnds = (b) => { const x = b.k % C, y = floor(b.k / C); return b.d ? [x, y + 1, x + 1, y + 1] : [x + 1, y, x + 1, y + 1]; };
    const free4 = all.filter((k) => !keys.includes(k) && !crates.includes(k)), hatches = plan === 'Geheimtunnel' && free4.length > 1 ? [free4[0], [...free4].sort((p, q) => hypot(mid(q)[0] - mid(free4[0])[0], mid(q)[1] - mid(free4[0])[1]) - hypot(mid(p)[0] - mid(free4[0])[0], mid(p)[1] - mid(free4[0])[1]))[0]] : [];
    let dive = 0;
    // Zonks: Bodenfallen liegen unsichtbar auf den Wegen, die man wahrscheinlich nimmt
    const bag = luck ?? mix(L < 2 ? ZONKS.slice(0, MILD) : [...ZONKS]).slice(0, MANY[L]), director = luck ? luck.includes('direktor') : random() < DIRECTOR[L], has = (z) => bag.includes(z);
    const way = new Set(); { let from = start; const todo = [...keys]; while (from !== gate) { const d = flood(from), to = todo.length ? todo.sort((p, q) => d[p] - d[q]).shift() : gate, back = flood(to); for (let k = from; k !== to;) { k += DIR.map(([dx, dy], i) => (open[k][i] && back[k + dx + dy * C] === back[k] - 1 ? dx + dy * C : 0)).find(Boolean); way.add(k); } from = to; } }
    const blank = all.filter((k) => far[k] > 1 && !keys.includes(k) && !crates.includes(k) && !hatches.includes(k)), spot = [...blank.filter((k) => way.has(k)), ...blank.filter((k) => !way.has(k))];
    const floorTraps = bag.filter((z) => ['falltuer', 'banane', 'aufzug'].includes(z)).map((z, i) => ({ z, k: spot[i], used: false })).filter((o) => o.k !== undefined);
    const badKey = has('schoko') ? pick(keys) : -1, badCrate = has('kiste') ? pick(crates) : -1, sneeze = has('niesen') ? rnd(9000, 26000) : 1e9; let sneezed = false, thief = has('taube') ? 0 : 1e9, eaten = false, boxed = false, zonk = null, slip = null, hurry = 0; const jingle = [];
    // Dö, dö, dö, döööö
    const bad = (z, more = {}) => { zonk = { z, text: pick(WORDS[z]), at: a.t, x: me.x, y: me.y, ...more }; stun = a.t + (more.ms ?? 1700); aim = null; if (z !== 'banane') fresh = false; [[0, 311], [230, 294], [460, 277], [690, 262], [820, 247], [950, 233]].forEach(([w, f]) => jingle.push([a.t + w + (more.wait || 0), f])); };
    const elsewhere = (o) => { const d = flood(cell(me.x, me.y)), l = blank.filter((k) => !keys.includes(k) && !floorTraps.some((f) => f.k === k && !f.used)), m = pick(l.filter((k) => d[k] > 2)) ?? pick(l); if (m === undefined) return false; keys[keys.indexOf(o)] = m; got.delete(o); a.score = got.size; return true; };
    const caught = (text) => { alarm = 0; if (lives-- <= 0) return a.lose(text); stun = a.t + 1300; aim = null; fresh = false; slip = null; [me.x, me.y] = mid(start); a.tone(180); a.say(`${text} Zurück in die Zelle`); };
    // Nach dem Erwischen oder einem Sturz zählt erst ein neuer Fingertipp, sonst läuft Emil gleich wieder an dieselbe Stelle
    let fresh = true; const point = (p) => { if (!fresh || a.t < stun) return; aim = [min(C - 0.01, max(0, (p.x - ox) / S)), min(R - 0.01, max(0, (p.y - oy) / S))]; };
    const glide = (o, tx, ty, v) => { const d = hypot(tx - o.x, ty - o.y); if (d <= v) { o.x = tx; o.y = ty; return true; } o.x += ((tx - o.x) / d) * v; o.y += ((ty - o.y) / d) * v; return false; };
    // Nächste Zelle auf dem kürzesten Weg
    const toward = (from, to) => { const d = flood(to), k = DIR.findIndex(([dx, dy], i) => open[from][i] && d[from + dx + dy * C] === d[from] - 1); return k < 0 ? from : from + DIR[k][0] + DIR[k][1] * C; };
    const spots = (g) => { if (hidden) return false; const dx = me.x - g.x, dy = me.y - g.y, d = hypot(dx, dy); if (d > REACH) return false; let w = atan2(dy, dx) - g.dir; w = abs(atan2(sin(w), cos(w))); return (w < WIDE || d < 0.35) && see(g.x, g.y, me.x, me.y) === 1; };
    return {
      down(p) { if (a.t >= stun) fresh = true; point(p); }, move: point,
      state: { me, guards, keys, got, gate, start, crates, C, R, open, mid, cell, toward, spots, flood, floorTraps, bag, director, go: (x, y) => { aim = [x, y]; }, view: () => ({ zonk: zonk?.z, stun, alarm, lives, hidden, lamps, beams: beams.filter((b) => phase(b) > 3000 - ON) }) },
      step(dt) {
        const q = dt / 1000;
        if (!told) { told = true; a.say(plan); }
        while (jingle.length && jingle[0][0] <= a.t) a.tone(jingle.shift()[1]);
        if (a.t < stun) return;
        if (zonk) { const { then } = zonk; zonk = null; then?.(); if (a.t < stun) return; }
        me.walk = false;
        if (slip) { const v = glide(me, ...mid(slip[0]), 7 * q); if (v) slip.shift(); if (!slip.length) slip = null; aim = null; }
        if (aim) {
          const here = cell(me.x, me.y), to = cell(...aim), f = (v) => floor(v) + min(0.75, max(0.25, v - floor(v)));
          const [tx, ty] = here === to ? aim.map(f) : mid(toward(here, to));
          if (hypot(tx - me.x, ty - me.y) > 0.03) { if (abs(tx - me.x) > 0.02) me.face = tx > me.x ? 1 : -1; me.walk = true; me.step += dt / 60; glide(me, tx, ty, RUN * q); if (a.t > foot) { foot = a.t + 260; a.tone(150); } }
        }
        // Durch die Luke geht es nur, wenn man sie wirklich antippt
        const h = hatches.indexOf(cell(me.x, me.y));
        if (h >= 0 && aim && cell(...aim) === hatches[h] && a.t > dive && hypot(me.x - mid(hatches[h])[0], me.y - mid(hatches[h])[1]) < 0.36) { [me.x, me.y] = mid(hatches[1 - h]); aim = null; dive = a.t + 700; a.tone(300); }
        const k = cell(me.x, me.y); hidden = crates.includes(k) && hypot(me.x - mid(k)[0], me.y - mid(k)[1]) < 0.34;
        // Bodenfallen lösen genau einmal aus
        const trap = !slip && floorTraps.find((o) => o.k === k && !o.used && hypot(me.x - mid(k)[0], me.y - mid(k)[1]) < 0.3);
        if (trap) {
          trap.used = true;
          if (trap.z === 'falltuer') return bad('falltuer', { fall: true, then: () => { [me.x, me.y] = mid(start); } });
          if (trap.z === 'aufzug') { const l = all.filter((m) => m !== k && !crates.includes(m) && !keys.includes(m) && !floorTraps.some((o) => o.k === m && !o.used) && guards.every((g) => hypot(mid(m)[0] - g.x, mid(m)[1] - g.y) > REACH + 0.6)); return bad('aufzug', { fall: true, then: () => { [me.x, me.y] = mid(pick(l) ?? start); } }); }
          const runs = DIR.map(([dx, dy], d) => { const l = []; for (let m = k; l.length < 4 && open[m][d]; ) { m += dx + dy * C; l.push(m); } return l; }).sort((p, q) => q.length - p.length).slice(0, 2); slip = pick(runs.filter((l) => l.length)); return bad('banane', { ms: 900 });
        }
        if (hidden && k === badCrate && !boxed) { boxed = true; return bad('kiste', { then: () => caught('Erwischt!') }); }
        if (!sneezed && a.t > sneeze) { sneezed = true; hurry = a.t + 1700 + 4500; for (const g of guards) Object.assign(g, { goal: k, rest: 0, next: null }); const loud = pick([0, 0, 1]); a.tone(0, loud ? 'pups' : 'hatschi'); return bad('niesen', { text: WORDS.niesen[loud], wait: 1400 }); }
        if (got.size && !thief) thief = a.t + rnd(1500, 5500);
        if (got.size && a.t > thief) { thief = 1e9; if (elsewhere(pick([...got]))) return bad('taube'); }
        for (const g of guards) {
          if (g.rest > 0) { g.rest -= dt; g.dir += sin(a.t / 420 + g.goal) * q * 0.9; continue; }
          const at = cell(g.x, g.y), [cx, cy] = mid(at); if (at === g.goal && hypot(g.x - cx, g.y - cy) < 0.02) { g.goal = pick(posts.length > 3 ? posts : all); g.rest = rnd(500, 1300); continue; }
          if (!g.next || at === g.next) g.next = toward(at, g.goal); if (at === g.goal) g.next = at; const [tx, ty] = mid(g.next); let w = atan2(ty - g.y, tx - g.x) - g.dir; w = atan2(sin(w), cos(w));
          if (hypot(tx - g.x, ty - g.y) > 0.02) g.dir += max(-3.2 * q, min(3.2 * q, w)); if (abs(w) < 0.5 || hypot(tx - g.x, ty - g.y) <= 0.02) { if (glide(g, tx, ty, WALK * (a.t < hurry ? 1.35 : 1) * q)) g.next = null; }
        }
        for (const l of lamps) if (glide(l, l.tx, l.ty, [0.5, 0.7, 0.9, 1.1, 1.3][L] * q)) { l.tx = rnd(0.5, C - 0.5); l.ty = rnd(0.5, R - 0.5); }
        const zap = beams.some((b) => { const [x0, y0, x1, y1] = beamEnds(b); return beaming(b) && me.x > x0 - 0.1 && me.x < x1 + 0.1 && me.y > y0 - 0.1 && me.y < y1 + 0.1; });
        const lit = guards.some(spots) || lamps.some((l) => !hidden && hypot(me.x - l.x, me.y - l.y) < l.r && hypot(me.x - mid(start)[0], me.y - mid(start)[1]) > 1);
        if (lit && !alarm) a.tone(520); alarm = lit ? alarm + dt / PATIENCE : zap ? 1 : max(0, alarm - dt / 900);
        if (alarm >= 1) {
          return caught('Erwischt!');
        }
        for (const o of keys) if (!got.has(o) && hypot(me.x - mid(o)[0], me.y - mid(o)[1]) < 0.42) { if (o === badKey && !eaten) { eaten = true; if (elsewhere(o)) return bad('schoko'); } got.add(o); const [x, y] = mid(o); if (got.size === keys.length) { a.score = keys.length; a.say('Das Tor ist offen!'); a.tone(1040); } else a.ok(ox + x * S, oy + y * S); }
        if (got.size === keys.length && k === gate && hypot(me.x - mid(gate)[0], me.y - mid(gate)[1]) < 0.4) { if (director) return bad('direktor', { then: () => a.lose('Zonk! Pech gehabt!') }); a.win('Emil ist frei!'); }
      },
      draw() {
        const t = a.t, X = (x) => ox + x * S, Y = (y) => oy + y * S, free = got.size === keys.length;
        c.fillStyle = '#120e22'; c.fillRect(0, 0, a.w, a.h); box(c, ox - 1, oy - 1, C * S + 2, R * S + 2, 2, '#2c2745');
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) box(c, X(x) + S * 0.03, Y(y) + S * 0.03, S * 0.94, S * 0.94, S * 0.06, (x + y) % 2 ? '#3a3459' : '#352f52');
        // Zelle und Tor
        const [sx, sy] = mid(start); box(c, X(sx) - S * 0.42, Y(sy) - S * 0.42, S * 0.84, S * 0.84, S * 0.08, '#4a3f6e'); box(c, X(sx) - S * 0.34, Y(sy) - S * 0.36, S * 0.68, S * 0.24, S * 0.06, '#8d86a8');
        const [gx, gy] = mid(gate); c.globalAlpha = free ? 0.6 + 0.4 * sin(t / 160) : 1; box(c, X(gx) - S * 0.42, Y(gy) - S * 0.42, S * 0.84, S * 0.84, S * 0.08, free ? '#4be07a' : '#7a3340'); c.globalAlpha = 1;
        if (free) poly(c, [[X(gx) - S * 0.2, Y(gy) + S * 0.16], [X(gx), Y(gy) - S * 0.24], [X(gx) + S * 0.2, Y(gy) + S * 0.16]], '#0f3d20'); else for (let i = -2; i < 3; i++) line(c, X(gx) + i * S * 0.15, Y(gy) - S * 0.34, X(gx) + i * S * 0.15, Y(gy) + S * 0.34, S * 0.05, '#e0a8b0');
        for (const k of keys) if (!got.has(k)) { const [x, y] = mid(k), b = sin(t / 260 + k) * S * 0.05, kx = X(x) - S * 0.12, ky = Y(y) + b; c.globalAlpha = 0.25; circle(c, X(x), ky, S * 0.36, '#ffd23e'); c.globalAlpha = 1; line(c, kx, ky, kx + S * 0.34, ky, S * 0.07, '#ffd23e'); line(c, kx + S * 0.32, ky, kx + S * 0.32, ky + S * 0.12, S * 0.06, '#ffd23e'); line(c, kx + S * 0.2, ky, kx + S * 0.2, ky + S * 0.1, S * 0.06, '#ffd23e'); circle(c, kx, ky, S * 0.12, '#ffd23e'); circle(c, kx, ky, S * 0.05, '#3a3459'); }
        hatches.forEach((k) => { const [x, y] = mid(k); circle(c, X(x), Y(y), S * 0.34, '#8d6bff'); circle(c, X(x), Y(y), S * 0.27, '#120e22'); for (const v of [-0.1, 0.06]) line(c, X(x) - S * 0.12, Y(y) + v * S, X(x) + S * 0.12, Y(y) + v * S, S * 0.05, '#8d6bff'); });
        for (const o of floorTraps) if (o.used) { const [x, y] = mid(o.k), u = X(x), v = Y(y), z = S * 0.36, live = zonk?.fall && cell(zonk.x, zonk.y) === o.k; if (o.z === 'banane') { for (const w of [0.5, 1.6, 2.7]) line(c, u, v, u + cos(w) * S * 0.2, v + sin(w) * S * 0.15, S * 0.08, '#ffd23e'); circle(c, u, v - S * 0.03, S * 0.06, '#b98a1c'); } else { box(c, u - z, v - z, z * 2, z * 2, S * 0.05, '#07050f'); if (live) { const f = min(1, (t - zonk.at) / 160) * z; box(c, u - z - f * 0.35, v - z, z * 0.3, z * 2, 0, '#8d6bff'); box(c, u + z + f * 0.05, v - z, z * 0.3, z * 2, 0, '#8d6bff'); } else for (const w of [-0.22, 0, 0.22]) line(c, u - z, v + w * S, u + z, v + (w + 0.04) * S, S * 0.15, '#8a6238'); } }
        // Lichtkegel, von Wänden abgeschnitten
        const cone = (g) => {
          const pts = [[X(g.x), Y(g.y)]]; for (let i = 0; i <= 16; i++) { const w = g.dir - WIDE + (i / 16) * WIDE * 2, x = g.x + cos(w) * REACH, y = g.y + sin(w) * REACH, f = see(g.x, g.y, x, y); pts.push([X(g.x + (x - g.x) * f), Y(g.y + (y - g.y) * f)]); }
          const l = c.createRadialGradient(X(g.x), Y(g.y), 0, X(g.x), Y(g.y), REACH * S), hot = alarm > 0 && spots(g) ? '255,90,70' : '255,226,110'; l.addColorStop(0, `rgba(${hot},.85)`); l.addColorStop(1, `rgba(${hot},.22)`); poly(c, pts, l);
        };
        if (plan !== 'Stromausfall') guards.forEach(cone);
        for (const l of lamps) { c.globalAlpha = 0.45; circle(c, X(l.x), Y(l.y), l.r * S, '#fff6c8'); c.globalAlpha = 1; }
        // Wände
        const wall = (x0, y0, x1, y1) => { line(c, X(x0), Y(y0) + S * 0.03, X(x1), Y(y1) + S * 0.03, S * 0.13, '#0d0a1a'); line(c, X(x0), Y(y0), X(x1), Y(y1), S * 0.09, '#a99fd0'); };
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { if (x < C - 1 && !open[id(x, y)][0]) wall(x + 1, y, x + 1, y + 1); if (y < R - 1 && !open[id(x, y)][1]) wall(x, y + 1, x + 1, y + 1); }
        wall(0, 0, C, 0); wall(0, R, C, R); wall(0, 0, 0, R); wall(C, 0, C, R);
        for (const b of beams) { const [x0, y0, x1, y1] = beamEnds(b), on = beaming(b), soon = !on && phase(b) > 3100 - ON; if (on || (soon && floor(t / 90) % 2)) { c.globalAlpha = on ? 0.35 : 0.2; line(c, X(x0), Y(y0), X(x1), Y(y1), S * 0.16, '#ff3a5a'); c.globalAlpha = on ? 1 : 0.4; line(c, X(x0), Y(y0), X(x1), Y(y1), S * 0.05, '#ffd0d8'); c.globalAlpha = 1; } for (const [x, y] of [[x0, y0], [x1, y1]]) circle(c, X(x), Y(y), S * 0.09, '#ff3a5a'); }
        const crate = (k, over) => { const [x, y] = mid(k), z = S * 0.32; c.globalAlpha = over ? 0.72 : 1; box(c, X(x) - z, Y(y) - z, z * 2, z * 2, S * 0.05, '#b5793f'); c.strokeStyle = '#6d4420'; c.lineWidth = S * 0.05; c.strokeRect(X(x) - z, Y(y) - z, z * 2, z * 2); line(c, X(x) - z, Y(y) - z, X(x) + z, Y(y) + z, S * 0.05, '#6d4420'); line(c, X(x) + z, Y(y) - z, X(x) - z, Y(y) + z, S * 0.05, '#6d4420'); c.globalAlpha = 1; };
        for (const k of crates) if (!(hidden && cell(me.x, me.y) === k)) crate(k);
        if (plan === 'Stromausfall') { const r = [3, 2.7, 2.4, 2.1, 1.84][L] * S, d = c.createRadialGradient(X(me.x), Y(me.y), r * 0.45, X(me.x), Y(me.y), r); d.addColorStop(0, 'rgba(8,6,18,0)'); d.addColorStop(1, 'rgba(8,6,18,.93)'); c.fillStyle = d; c.fillRect(0, 0, a.w, a.h); guards.forEach(cone); }
        for (const g of guards) {
          const x = X(g.x), y = Y(g.y), r = S * 0.2; oval(c, x, y + r * 0.9, r, r * 0.35, 'rgba(0,0,0,.35)'); circle(c, x, y, r, '#2d5aa8'); circle(c, x, y - r * 0.45, r * 0.7, '#f3c9a2'); box(c, x - r * 0.75, y - r * 1.35, r * 1.5, r * 0.55, r * 0.2, '#1c2f5c'); circle(c, x, y - r * 1.1, r * 0.16, '#ffd23e');
          circle(c, x + cos(g.dir) * r * 0.28 - r * 0.22, y - r * 0.4 + sin(g.dir) * r * 0.15, r * 0.1, '#1b1420'); circle(c, x + cos(g.dir) * r * 0.28 + r * 0.22, y - r * 0.4 + sin(g.dir) * r * 0.15, r * 0.1, '#1b1420'); line(c, x + cos(g.dir) * r * 0.6, y + sin(g.dir) * r * 0.6, x + cos(g.dir) * r * 1.2, y + sin(g.dir) * r * 1.2, r * 0.3, '#333');
        }
        if (free && a.t > stun) { const to = mid(gate), d = atan2(to[1] - me.y, to[0] - me.x), m = S * 0.55; if (cell(me.x, me.y) !== gate) poly(c, [[0.16, 0], [-0.08, 0.11], [-0.08, -0.11]].map(([p, q]) => [X(me.x) + cos(d) * m + (p * cos(d) - q * sin(d)) * S, Y(me.y) + sin(d) * m + (p * sin(d) + q * cos(d)) * S]), '#4be07a'); }
        c.save(); c.translate(X(me.x), Y(me.y) + S * 0.27); c.scale(me.face, 1); if (slip || zonk?.z === 'banane') c.rotate(-1.2); if (zonk?.fall) { const f = min(1, max(0, (t - zonk.at - 250) / 700)); c.translate(0, -S * 0.27); c.rotate(f * 7); c.scale(max(0.01, 1 - f), max(0.01, 1 - f)); c.translate(0, S * 0.27); } drawEmil(c, 0, 0, S / 165, me.walk ? me.step : 0, alarm > 0.1 || a.t < stun); c.restore();
        if (hidden) crate(cell(me.x, me.y), true);
        if (alarm > 0) { const x = X(me.x), y = Y(me.y) - S * 0.52; box(c, x - S * 0.3, y, S * 0.6, S * 0.1, S * 0.05, '#120e22'); box(c, x - S * 0.3, y, S * 0.6 * min(1, alarm), S * 0.1, S * 0.05, '#ff5a4a'); }
        if (a.t < stun && !zonk) { c.globalAlpha = 0.28; c.fillStyle = floor(t / 160) % 2 ? '#ff3a3a' : '#3a6bff'; c.fillRect(0, 0, a.w, a.h); c.globalAlpha = 1; }
        for (let i = 0; i < lives; i++) circle(c, X(0) + 4 + i * 5, Y(0) + 4, 1.6, '#ff6a7a'); // übrige Versuche
        if (zonk) { // Tafel mit dem Pech, schüttelt sich kurz
          const z = min(1, (t - zonk.at) / 220), w = min(a.w * 0.92, a.h * 0.8, 104), h = w * 0.36, x = a.w / 2, y = me.y > R / 2 ? oy + h * 0.62 : oy + R * S - h * 0.62, wob = sin(t / 45) * 0.05 * max(0, 1 - (t - zonk.at) / 700);
          if (zonk.z === 'taube') { const f = (t - zonk.at) / 1700, u = X(zonk.x) + (a.w + 30 - X(zonk.x)) * f, v = Y(zonk.y) - f * S * 2, k = S * 0.3, up = sin(t / 60) * k; oval(c, u, v, k, k * 0.6, '#c9d2e4'); circle(c, u + k * 0.9, v - k * 0.5, k * 0.42, '#aab6cf'); poly(c, [[u + k * 1.25, v - k * 0.6], [u + k * 1.6, v - k * 0.45], [u + k * 1.25, v - k * 0.3]], '#ffb03c'); poly(c, [[u - k * 0.5, v], [u + k * 0.4, v], [u - k * 0.3, v - up * 1.4]], '#fff'); line(c, u, v + k * 0.6, u, v + k * 1.5, S * 0.07, '#ffd23e'); circle(c, u, v + k * 1.6, S * 0.1, '#ffd23e'); }
          c.save(); c.translate(x, y); c.rotate(wob - 0.02); c.scale(z, z); box(c, -w / 2 + 1, -h / 2 + 1.6, w, h, 4, 'rgba(0,0,0,.45)'); box(c, -w / 2, -h / 2, w, h, 4, '#e2473a'); box(c, -w / 2 + 1.4, -h / 2 + 1.4, w - 2.8, h - 2.8, 3, '#ffd23e');
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b1420'; c.font = `800 ${w * 0.15}px Rubik, sans-serif`; c.fillText('ZONK!', 0, -h * 0.15); c.font = `700 ${w * 0.058}px Rubik, sans-serif`; c.fillText(zonk.text, 0, h * 0.26, w * 0.92); c.restore();
        }
      },
    };
  },
};
