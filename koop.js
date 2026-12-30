// Koop-Spiele: Zwei Leute, zwei verschiedene Aufgaben, eine Figur. Ein großes gemeinsames Bild füllt den Bildschirm, jeder hat nur sein Bedienfeld vor sich.
// Ein Spiel kennt nur s.in[Rolle], egal ob ein Mensch oder Emil steuert. Das Spielfeld ist immer 70 breit und 60 hoch, das Bild geht rundherum weiter.
import { drawEmil } from './games.js';
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, pick, NEON } from './draw.js';
import { ball, clamp, ease, glow, juice, shade } from './modern.js';

const { atan2, PI, exp, sign, sqrt } = Math;
export const FW = 70, FH = 60;
const COL = { blau: '#1d5fbf', lila: '#8e2c86', gruen: '#1f7a3a', orange: '#f08a24' }, INK = '#1b1420';
const text = (c, t, x, y, size, f, room) => { c.font = `800 ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y, room); };
const mixed = (l, q) => { const x = clamp(q, 0, 0.9999) * (l.length - 1), i = floor(x), f = x - i, p = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)), a = p(l[i]), b = p(l[i + 1]); return `#${a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join('')}`; };
const fill = (c, v, ...f) => { const g = c.createLinearGradient(0, v.t, 0, v.t + v.h); f.forEach((x, i) => g.addColorStop(i / (f.length - 1), x)); c.fillStyle = g; c.fillRect(v.l, v.t, v.w, v.h); };
const hash = (n) => { const x = sin(n * 127.1) * 43758.5; return x - floor(x); };

// Bedienung. ctrl: wisch, lr (links und rechts), ud (hoch und runter), knopf, zug (Schieber)
// Links ist immer links im Bild, egal wo jemand sitzt. axis: Richtung auf dem Bildschirm, unit: kurze Seite in Pixeln
function control(kind, k) {
  const held = new Map(); let mid = [0, 0], axis = [1, 0], unit = 1;
  const where = (p) => ((p.x - mid[0]) * axis[0] + (p.y - mid[1]) * axis[1] < 0 ? -1 : 1), sum = () => { const l = [...held.values()]; k.dir = l.length && (kind === 'lr' || kind === 'ud') ? where(l[l.length - 1]) : 0; k.hold = l.length > 0; };
  return {
    place(m, a, u) { mid = m; axis = a; unit = u; },
    down(p, id) { held.set(id, p); k.taps++; k.flash = 1; sum(); },
    move(p, id) { const o = held.get(id); if (!o) return; const dx = p.x - o.x, dy = p.y - o.y; k.swipe += (hypot(dx, dy) / unit) * 100; held.set(id, p); if (kind === 'zug') k.x = clamp(k.x + (dx * axis[0] + dy * axis[1]) / (unit * 0.42), 0, 1); sum(); }, // schieben, egal wo man anfasst
    up(id) { held.delete(id); sum(); },
    draw(c, b, f, t, rot, power) { // b: Rechteck auf dem Bildschirm
      const u = unit / 100, turn = atan2(axis[1], axis[0]), arrow = (x, y, r, a, col) => { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[r, 0], [-r * 0.7, -r * 0.9], [-r * 0.25, 0], [-r * 0.7, r * 0.9]], col); c.restore(); };
      const key = (x, y, w, h, on) => { box(c, x, y + u, w, h, 3 * u, 'rgba(0,0,0,.45)'); box(c, x, y + (on ? u * 0.8 : 0), w, h, 3 * u, on ? '#fff' : f); c.globalAlpha = 0.25; box(c, x + u, y + u * (on ? 1.6 : 0.8), w - 2 * u, h * 0.4, 2.4 * u, '#fff'); c.globalAlpha = 1; };
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = min(b.w, b.h) * 0.24;
      if (kind === 'lr' || kind === 'ud') for (const d of [-1, 1]) { const flat = abs(axis[0]) > 0.5, s = d * (flat ? axis[0] : axis[1]), w = flat ? b.w / 2 - u : b.w, h = flat ? b.h : b.h / 2 - u, x = flat ? (s < 0 ? b.x : cx + u) : b.x, y = flat ? b.y : s < 0 ? b.y : cy + u, on = k.dir === d; key(x, y, w, h, on); arrow(x + w / 2, y + h / 2, min(w, h) * 0.3, turn + (d < 0 ? PI : 0), on ? INK : '#fff'); }
      else if (kind === 'knopf') { key(b.x, b.y, b.w, b.h, k.hold); circle(c, cx, cy, r * 1.15, k.hold ? INK : '#fff'); circle(c, cx, cy, r * 0.8, f); }
      else if (kind === 'zug') { box(c, b.x, b.y, b.w, b.h, 3 * u, 'rgba(20,14,34,.72)'); const flat = abs(axis[0]) > 0.5, half = (flat ? b.w : b.h) / 2 - r * 1.4, o = (k.x * 2 - 1) * half, x = cx + axis[0] * o, y = cy + axis[1] * o; line(c, cx - axis[0] * half, cy - axis[1] * half, cx + axis[0] * half, cy + axis[1] * half, u, 'rgba(255,255,255,.4)'); circle(c, x, y, r * 1.25, k.hold ? '#fff' : f); for (const d of [0, PI]) arrow(x + cos(turn + d) * r * 0.6, y + sin(turn + d) * r * 0.6, r * 0.3, turn + d, k.hold ? INK : '#fff'); }
      else { // Wischfeld: Pfeile laufen so schnell, wie gewischt wird, der Rand füllt sich mit Tempo
        box(c, b.x, b.y, b.w, b.h, 3 * u, 'rgba(20,14,34,.72)'); c.save(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 3 * u); c.clip(); c.translate(cx, cy); c.rotate((rot * TAU) / 4); const w = rot % 2 ? b.h : b.w, h = rot % 2 ? b.w : b.h, p = clamp(power, 0, 1.6); c.globalAlpha = 0.75; box(c, -w / 2, h / 2 - h * min(1, p), w, h, 0, p > 1 ? '#ff7a1a' : f); c.globalAlpha = 1; k.run = (k.run || 0) + 0.02 + p * 0.09; for (let i = -1; i < 4; i++) { const y = h / 2 - ((i + (k.run % 1)) * h) / 3; for (const x of [-w * 0.28, 0, w * 0.28]) { c.globalAlpha = 0.35 + 0.6 * min(1, p); arrow(x, y, min(w, h) * 0.13, -PI / 2, '#fff'); } } c.globalAlpha = 1; c.restore();
      }
    },
  };
}

// Ansicht für play(): ein Bild für alle. face: Seite, von der aus das Bild richtig herum steht
export function koopView(me) {
  const { c, game, tone, players, lvs } = me, roles = players.length === 2 ? me.roles : [me.roles[0]], low = min(...lvs), wr = me.face ?? me.rots[0] ?? 0;
  const lv = [0, 1].map((r) => lvs[roles.indexOf(r)] ?? lvs[0]), ins = [0, 1].map(() => ({ dir: 0, hold: false, taps: 0, swipe: 0, x: 0.5 })), ctrl = ins.map((k, r) => control(game.roles[r].ctrl, k)), notes = [], own = [0, 1].map((r) => (roles.includes(r) ? COL[players[roles.indexOf(r)].color] : '#6d6072')), fx = juice(c);
  const s = { c, fx, lv, low, own, in: ins, t: 0, score: 0, power: 0, goal: Math.ceil(game.goal[low] * (me.ease ?? 1)), tone, ai: [0, 1].map((r) => !roles.includes(r) || !!me.bots?.includes(roles.indexOf(r))), mem: [{}, {}],
    add(x, y, t = '+1', n = 1) { if (s.score >= s.goal) return; s.score = min(s.goal, s.score + n); tone(660 + min(s.score, 20) * 25); s.say(x, y, t); if (s.score >= s.goal) s.win(); }, bad(x, y, t) { tone(170); s.say(x, y, t); fx.shake(1.6); },
    say(x, y, t) { notes.push({ x, y, t, at: s.t }); }, win(t = 'Zusammen geschafft!') { me.finish({ win: true, s: t }); for (let i = 0; i < 4; i++) fx.burst(rnd(10, 60), rnd(8, 35), ['#ffd23e', '#ff5f8f', '#5fd0ff', '#7dff9a'], 30, 60); }, lose(t = 'Schade!') { me.finish({ win: false, s: t }); },
    burst(x, y, f, n = 12, v = 34) { fx.burst(x, y, f, n, v); } };
  const pads = players.map((p, i) => ({ p, role: roles[i], rot: me.rots[i] || 0, b: { x: 0, y: 0, w: 1, h: 1 } })), g = game.make(s), view = { l: 0, t: 0, w: FW, h: FH, k: 1, x: 0, y: 0 };
  const gap = (b, x, y) => hypot(max(b.x - x, 0, x - b.x - b.w), max(b.y - y, 0, y - b.y - b.h));
  return {
    fit() {
      const { W, H } = me, u = min(W, H) / 100, D = [20, 27][+pads.some((a) => a.rot % 2 && ['lr', 'ud', 'zug'].includes(game.roles[a.role].ctrl))] * u, free = { l: 0, t: 0, r: W, b: H }, m = 1.6 * u;
      for (const a of pads) { // Bedienfeld am Rand vor dem Spieler, zu zweit am selben Rand nebeneinander
        const flat = a.rot % 2 === 0, edge = flat ? W : H, mates = pads.filter((o) => o.rot === a.rot), n = mates.length, len = min(edge / n - 2 * m, 74 * u), at = n === 1 ? edge / 2 : mates.indexOf(a) ? edge - m - len / 2 : m + len / 2, d = D;
        a.b = flat ? { x: at - len / 2, y: a.rot ? m : H - m - d, w: len, h: d } : { x: a.rot === 1 ? m : W - m - d, y: at - len / 2, w: d, h: len };
        if (n === 1 && edge > 1.2 * (flat ? H : W)) { // Sitzt jemand allein an der langen Seite, kommt das Feld rechts vor ihn in die Ecke. So bleibt das Bild groß.
          const w = 27 * u, h = 44 * u, far = a.rot === 0 || a.rot === 1; a.b = flat ? { x: far ? W - m - w : m, y: far ? H - m - h : m, w, h } : { x: far ? m : W - m - h, y: far ? H - m - w : m, w: h, h: w };
          if (a.rot === 0) free.r = min(free.r, W - w - 2 * m); if (a.rot === 2) free.l = max(free.l, w + 2 * m); if (a.rot === 1) free.b = min(free.b, H - w - 2 * m); if (a.rot === 3) free.t = max(free.t, w + 2 * m);
        } else { if (a.rot === 0) free.b = H - d - 4 * m; if (a.rot === 1) free.l = d + 4 * m; if (a.rot === 2) free.t = d + 4 * m; if (a.rot === 3) free.r = W - d - 4 * m; }
        const w = (wr * TAU) / 4; ctrl[a.role].place([a.b.x + a.b.w / 2, a.b.y + a.b.h / 2], game.roles[a.role].ctrl === 'ud' ? [-Math.round(sin(w)), Math.round(cos(w))] : [Math.round(cos(w)), Math.round(sin(w))], min(W, H));
      }
      const fw = free.r - free.l, fh = free.b - free.t, [w, h] = wr % 2 ? [fh, fw] : [fw, fh], hud = 7 * u; view.k = min(w / FW, (h - hud) / FH); view.x = (free.l + free.r) / 2; view.y = (free.t + free.b) / 2; view.shift = hud / 2 / view.k; view.fh = h / view.k; view.u = u / view.k;
      const pts = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => { const dx = x - view.x, dy = y - view.y, [lx, ly] = [[dx, dy], [dy, -dx], [-dx, -dy], [-dy, dx]][wr]; return [lx / view.k + FW / 2, ly / view.k + FH / 2 - view.shift]; });
      view.l = min(...pts.map((p) => p[0])); view.t = min(...pts.map((p) => p[1])); view.w = max(...pts.map((p) => p[0])) - view.l; view.h = max(...pts.map((p) => p[1])) - view.t;
    },
    begin() {}, who: (x, y) => (pads.length === 1 ? 0 : +(gap(pads[1].b, x, y) < gap(pads[0].b, x, y))),
    send(kind, i, x, y, id) { const k = ctrl[pads[i].role], p = { x, y }; if (kind === 'down') k.down(p, id); else if (kind === 'move') k.move(p, id); else k.up(id); },
    step(d) { s.t = me.t; for (const r of [0, 1]) if (s.ai[r]) game.bot(s, g, r, d / 1000); g.step(d / 1000); fx.step(d); },
    timeUp() { s.lose('Zeit ist um!'); }, score: () => s.score,
    draw() {
      const v = view, left = max(0, 1 - max(0, me.t) / me.LIMIT); c.save(); c.translate(v.x, v.y); c.rotate((wr * TAU) / 4); c.scale(v.k, v.k); c.translate(-FW / 2, -FH / 2 + v.shift);
      c.save(); fx.push(); g.draw(c, v); fx.draw(); c.restore();
      for (const n of notes) { const q = (s.t - n.at) / 900; if (q > 1) continue; c.globalAlpha = min(1, 2 - 2 * q); c.lineWidth = 1.3; c.lineJoin = 'round'; c.strokeStyle = INK; c.font = `800 ${4 + 1.6 * ease(q * 4)}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const x = clamp(n.x, 12, FW - 12), y = clamp(n.y - q * 8, 5, FH - 3); c.strokeText(n.t, x, y); c.fillStyle = '#fff'; c.fillText(n.t, x, y); } c.globalAlpha = 1; while (notes[0] && s.t - notes[0].at > 900) notes.shift();
      { const u = v.u, y = FH / 2 - v.fh / 2 - v.shift + 1.2 * u, w = 52 * u, x = FW / 2 - w / 2; box(c, x, y, w, 7.4 * u, 3.7 * u, 'rgba(20,14,34,.78)'); text(c, game.count ? game.count(s) : `${s.score} von ${s.goal}`, FW / 2, y + 3 * u, 4.2 * u, '#fff', w - 6 * u); box(c, x + 4 * u, y + 5.4 * u, w - 8 * u, 1 * u, 0.5 * u, 'rgba(255,255,255,.25)'); box(c, x + 4 * u, y + 5.4 * u, (w - 8 * u) * left, 1 * u, 0.5 * u, left < 0.2 && floor(me.t / 250) % 2 ? '#ff5a5a' : '#ffd23e'); }
      if (me.t < 0 || me.end) { c.fillStyle = 'rgba(20,14,34,.5)'; c.fillRect(v.l, v.t, v.w, v.h); if (me.end) text(c, me.end.s, FW / 2, FH / 2, 8, '#fff', FW - 4); else { text(c, String(Math.ceil(-me.t / 1000)), FW / 2, FH * 0.42, 24, '#fff'); if (me.probe) text(c, 'Proberunde', FW / 2, FH * 0.72, 6, '#ffd23e'); } } c.restore();
      const u = min(me.W, me.H) / 100;
      for (const a of pads) {
        const { b } = a, f = COL[a.p.color], ink = ['orange', 'tuerkis'].includes(a.p.color) ? INK : '#fff', name = `${a.p.name}: ${game.roles[a.role].name}`; ctrl[a.role].draw(c, b, f, me.t, a.rot, s.power);
        c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.rotate((a.rot * TAU) / 4); const h = a.rot % 2 ? b.w : b.h, len = a.rot % 2 ? b.h : b.w; c.font = `800 ${3.2 * u}px Rubik, sans-serif`; const w = min(len, c.measureText(name).width + 5 * u); box(c, -w / 2, -h / 2 - 4.4 * u, w, 5 * u, 2.5 * u, INK); box(c, -w / 2 + 0.4 * u, -h / 2 - 4 * u, w - 0.8 * u, 4.2 * u, 2.1 * u, f); text(c, name, 0, -h / 2 - 1.8 * u, 3.2 * u, ink, w - 3 * u); c.restore();
      }
    },
    peek: () => ({ s, g }),
  };
}
// Emil denkt nur alle paar Zehntelsekunden neu, je nach Stufe
const think = (s, r, every, f) => { const m = s.mem[r]; if ((m.next ?? 0) > s.t) return; m.next = s.t + every * rnd(0.7, 1.3); f(m); };
const LAG = [420, 320, 240, 180, 135];
const speedLines = (c, v, k, f = 'rgba(255,255,255,.5)') => { if (k <= 0) return; c.globalAlpha = min(0.8, k); for (let i = 0; i < 16; i++) { const x = v.l + random() * v.w, y = v.t + random() * v.h; if (abs(x - FW / 2) > 9) line(c, x, y, x, y + 6 + k * 12, 0.25, f); } c.globalAlpha = 1; };

export const KOOP = [
  { id: 'gipfel', name: 'Gipfelstürmer', how: 'Rast zusammen die Felswand hoch, bis über die Wolken! Je schneller ihr wischt, desto schneller klettert Emil. Kristalle geben Turbo.', secs: [60, 58, 56, 55, 55], goal: [420, 620, 800, 960, 1120], count: (s) => `${floor(s.score)} von ${s.goal} m`,
    roles: [{ name: 'Klettern', ctrl: 'wisch', how: 'Wische so schnell du kannst. Es gibt kein Höchsttempo!' }, { name: 'Lenken', ctrl: 'lr', how: 'Halte links oder rechts. Lenk Emil durch die Lücken, zu den Kristallen und weg von den Steinen.' }],
    make(s) {
      const [A, B] = s.lv, { fx } = s, GAP = [27, 23, 20, 18, 16][B], RATE = [55, 85, 115, 135, 155][A], VM = [13, 18, 23, 27, 31][A], ledges = [], stones = [], gems = [], ghosts = [], b = { x: FW / 2, y: 0, e: 0, v: 0, hurt: 0, step: 0, lean: 0, turbo: 0, stuck: false }; let next = 5000, look = 0, bonk = 0;
      for (let y = 34, x = FW / 2; y < s.goal - 14; y += rnd(32, 42)) { const was = x; x = clamp(x + pick([-1, 1]) * rnd(8, [20, 26, 32, 36, 40][B]), GAP / 2 + 3, FW - GAP / 2 - 3); ledges.push({ y, x }); if (random() < 0.45) for (let i = 1; i < 4; i++) gems.push({ x: was + (x - was) * (i / 4), y: y - 26 + i * 6 }); }
      const Y = (y) => FH * 0.68 + look - (y - b.y), free = (o) => abs(b.x - o.x) < GAP / 2 - 2.5, SKY = [['#7cc4ee', '#6aa8e8', '#8f7be0', '#3c2f86', '#0d0a2c'], ['#d9f2e2', '#e4f0fb', '#ffc9b0', '#a45cb0', '#241a5c']], ROCK = ['#6f8f5a', '#8a7f72', '#8fa3bd', '#7b6cb0', '#41367c'];
      return { b, ledges, stones, gems, GAP, RATE,
        step(q) {
          const k = s.in[0]; b.e += k.swipe / 0.32; k.swipe = 0; b.e *= exp(-q / 0.32); const pow = b.e / RATE; s.power = pow; if (s.t < b.hurt) { b.v *= exp(-q * 8); return; }
          const want = pow < 0.06 ? -3 : VM * (pow < 1 ? pow : pow ** 0.8) + (s.t < b.turbo ? VM * 0.8 : 0), old = b.y; b.v += (want - b.v) * min(1, q * 9); const push = s.in[1].dir * (30 + max(0, b.v) * 0.85); b.x = clamp(b.x + push * q, 4, FW - 4); b.lean += (s.in[1].dir * 0.4 - b.lean) * min(1, q * 10); b.y = max(0, b.y + b.v * q); b.step += abs(b.v) * q; look += (clamp(b.v - 12, 0, 40) * 0.17 - look) * min(1, q * 2); b.stuck = false;
          for (const o of ledges) if (!free(o)) { if (old <= o.y - 7 && b.y > o.y - 7) { b.y = o.y - 7; b.stuck = true; if (b.v > 11 && s.t > bonk) { bonk = s.t + 500; s.tone(130); fx.shake(1.5 + b.v * 0.04); fx.burst(b.x, Y(o.y), ['#fff', '#d8c8b0'], 10, 40); if (A || B) b.hurt = s.t + 220; } b.v = min(b.v, 2); } else if (old >= o.y + 4 && b.y < o.y + 4) b.y = o.y + 4; else if (b.y > o.y - 7 && b.y < o.y + 4) b.x = clamp(b.x, o.x - GAP / 2 + 2.6, o.x + GAP / 2 - 2.6); }
          for (const o of gems) if (!o.got && abs(o.y - b.y - 2) < 4 && abs(o.x - b.x) < 6) { o.got = true; b.turbo = max(b.turbo, s.t) + 450; s.tone(900 + ((b.turbo - s.t) / 450) * 90); fx.burst(o.x, Y(o.y), ['#8ff6ff', '#fff'], 8, 36); }
          if (s.t > next) { next = s.t + [5200, 3800, 2900, 2300, 1824][B] * rnd(0.8, 1.2); stones.push({ x: clamp(b.x + rnd(-14, 14), 4, FW - 4), y: b.y + 60 + b.v, r: rnd(2.6, 4), a: 0 }); }
          for (let i = stones.length; i--;) { const o = stones[i]; o.y -= [15, 19, 23, 27, 31][B] * q; o.a += q * 5; if (hypot(o.x - b.x, o.y - b.y) < o.r + 3) { stones.splice(i, 1); b.hurt = s.t + [450, 550, 650, 700, 750][B]; b.v = -8; b.y = max(0, b.y - 4); b.turbo = 0; s.bad(b.x, Y(b.y) - 6, 'Autsch!'); fx.shake(3); fx.burst(o.x, Y(o.y), ['#c9b8a0', '#8d8094', '#fff'], 22, 60); } else if (o.y < b.y - 40) stones.splice(i, 1); }
          if (b.v > 26 || s.t < b.turbo) { if (!ghosts[0] || s.t - ghosts[0].t > 45) ghosts.unshift({ x: b.x, y: b.y, t: s.t }); } while (ghosts.length > 6 || (ghosts.length && s.t - ghosts[ghosts.length - 1].t > 300)) ghosts.pop();
          s.score = b.y; if (b.y >= s.goal) { s.score = s.goal; s.tone(990); s.win('Gipfel erreicht!'); }
        },
        draw(c, v) {
          const h = b.y / s.goal, rock = mixed(ROCK, h), bot = v.t + v.h; fill(c, v, mixed(SKY[0], h), mixed(SKY[1], h)); if (h > 0.55) for (let i = 0; i < 50; i++) { c.globalAlpha = clamp((h - 0.55) * 3, 0, 1) * (0.4 + 0.6 * hash(i)); circle(c, v.l + hash(i + 9) * v.w, v.t + ((hash(i + 40) * v.h + b.y * 0.05) % v.h), 0.2 + hash(i + 3) * 0.35, '#fff'); } c.globalAlpha = 1;
          if (h > 0.62) circle(c, v.l + v.w * 0.88, v.t + v.h * (0.05 + (h - 0.62) * 0.7), 6, '#fff3cf'); for (const [k, f, z] of [[0.06, 0.25, 26], [0.14, 0.45, 18]]) for (let i = -1; i < 9; i++) { const x = v.l + ((i * 27) % (v.w + 40)), y = bot - 14 + b.y * k * 0.6 + hash(i + z) * 8; poly(c, [[x - 20, y + 60], [x, y - z], [x + 20, y + 60]], shade(rock, 0.6 + f * 0.7)); } // Berge in der Ferne sinken nach unten
          for (let i = 0; i < 8; i++) { const y = v.t + ((((hash(i) * 300 + b.y * (0.35 + hash(i + 5) * 0.3)) % (v.h + 30)) + v.h + 30) % (v.h + 30)) - 15, x = v.l + hash(i + 2) * v.w; c.globalAlpha = h < 0.7 ? 0.75 : 0.25; oval(c, x, y, 11, 3.2, '#fff'); oval(c, x + 4, y - 2, 6, 3.4, '#fff'); } c.globalAlpha = 1;
          // Felswand mit eigener Kante, damit sie Tiefe hat
          const top = Y(s.goal), t0 = max(v.t - 2, top + 5); c.fillStyle = shade(rock, 0.5); c.fillRect(-3, t0, FW + 9, bot - t0 + 4); c.fillStyle = rock; c.fillRect(-3, t0, FW + 3, bot - t0 + 4); const S = 9; for (let n = floor((b.y - (bot - FH * 0.68 - look)) / S) - 1; Y(n * S) > v.t - S; n++) { const y = Y(n * S); if (y < t0) break; for (let j = 0; j < 7; j++) { const r = hash(n * 7 + j), x = j * 10.4 - 3 + (n & 1) * 4; poly(c, [[x, y], [x + 5, y - S * (0.6 + r * 0.3)], [x + 10.4, y - S * 0.2], [x + 6, y + S * 0.35 * r]], shade(rock, r > 0.5 ? 1 + (r - 0.5) * 0.3 : 0.86 + r * 0.2)); if (r > 0.93 && h < 0.4) circle(c, x + 5, y - 3, 1.6, '#4f9a4a'); } }
          for (const o of ledges) { const y = Y(o.y); if (y < v.t - 8 || y > bot + 6) continue; for (const [x, w] of [[-7, o.x - GAP / 2 + 7], [o.x + GAP / 2, FW + 7 - o.x - GAP / 2]]) { box(c, x + 1, y + 1, w, 7, 2, 'rgba(15,8,30,.35)'); box(c, x, y - 2, w, 6, 1.6, shade(rock, 0.52)); box(c, x, y - 3, w, 3.6, 1.6, shade(rock, 1.25)); box(c, x, y - 3.6, w, 2, 1, '#fff'); } }
          for (const o of gems) { if (o.got) continue; const y = Y(o.y) + sin(s.t / 200 + o.x), w = 1.9 * abs(cos(s.t / 260 + o.y)) + 0.6; if (y < v.t || y > bot) continue; c.globalAlpha = 0.25; circle(c, o.x, y, 3.4, '#8ff6ff'); c.globalAlpha = 1; poly(c, [[o.x, y - 3], [o.x + w, y], [o.x, y + 3], [o.x - w, y]], '#4fd2ff'); poly(c, [[o.x, y - 3], [o.x + w * 0.3, y], [o.x, y + 3], [o.x - w, y]], '#d8fbff'); }
          if (top > v.t - 24) { box(c, 6, top + 4, 58, 80, 4, '#f3f8ff'); box(c, 10, top + 8, 50, 80, 4, '#d6e4f5'); line(c, 43, top + 4, 43, top - 13, 1, INK); poly(c, [[43, top - 13], [57, top - 9 + sin(s.t / 120) * 1.4], [43, top - 5]], '#ff3d5e'); }
          for (const o of stones) { const y = Y(o.y); if (y < v.t + 4) { if (floor(s.t / 120) % 2) poly(c, [[o.x, v.t + 13], [o.x - 3.4, v.t + 8], [o.x + 3.4, v.t + 8]], '#ff4a3a'); continue; } line(c, o.x, y - o.r, o.x, y - o.r - 7, o.r, 'rgba(255,255,255,.25)'); circle(c, o.x, y, o.r, '#5a4e66'); circle(c, o.x - o.r * 0.15, y - o.r * 0.2, o.r * 0.8, '#7d7088'); circle(c, o.x + cos(o.a) * o.r * 0.4, y + sin(o.a) * o.r * 0.4, o.r * 0.28, '#5a4e66'); }
          speedLines(c, v, (b.v - 20) / 40); for (const [i, o] of ghosts.entries()) { c.globalAlpha = 0.32 * (1 - i / 7); circle(c, o.x, Y(o.y) - 1, 4.6 - i * 0.4, s.t < b.turbo ? '#8ff6ff' : '#ffe27a'); } c.globalAlpha = 1;
          c.save(); c.translate(b.x, Y(b.y)); c.rotate(b.lean + (s.t < b.hurt ? sin(s.t / 40) * 0.4 : 0)); const w = sin(b.step * 1.1) * 3.4; if (s.t < b.turbo) for (const d of [-1.6, 1.6]) poly(c, [[d - 1.4, 6], [d + 1.4, 6], [d, 11 + random() * 6]], pick(['#8ff6ff', '#fff'])); for (const d of [-1, 1]) { line(c, d * 2, -2, d * 5, -6 + d * w, 1.7, '#4c4a55'); circle(c, d * 5, -6 + d * w, 1.2, '#f3efe6'); line(c, d * 1.6, 4, d * 3.6, 7 - d * w * 0.7, 1.7, '#4c4a55'); } drawEmil(c, 0, 6.6, 0.18, b.step * 1.2, s.t < b.hurt); c.restore();
          if (b.v > 6) text(c, `${Math.round(b.v * 4)} km/h`, clamp(b.x + (b.x > FW / 2 ? -17 : 17), 9, FW - 9), Y(b.y), 3.6, b.v > 26 ? '#ffd23e' : '#fff');
        } };
    },
    bot(s, g, r, q) {
      if (r === 0) { const k = s.in[0]; k.hold = true; k.swipe += g.RATE * [0.95, 1.05, 1.15, 1.25, 1.35][s.lv[0]] * q; return; }
      think(s, 1, LAG[s.lv[1]] * 0.6, () => { const { b } = g, o = g.ledges.find((l) => l.y > b.y - 4), st = g.stones.find((k) => k.y > b.y && k.y - b.y < 30 + b.v * 0.4 && abs(k.x - b.x) < k.r + 5); let to = o ? o.x : FW / 2; if (st && !(o && o.y - b.y < 9)) to = b.x + (b.x < st.x ? -9 : 9); s.mem[1].to = to; });
      const d = (s.mem[1].to ?? FW / 2) - g.b.x; s.in[1].dir = abs(d) < 2 ? 0 : sign(d);
    } },

  { id: 'floss', name: 'Wildwasser', how: 'Paddelt das Boot durch die Felsen! Je schneller ihr paddelt, desto wilder die Fahrt. Die leuchtenden Pfeile geben Schwung.', secs: [58, 56, 55, 55, 55], goal: [400, 580, 700, 820, 820], count: (s) => `${floor(s.score)} von ${s.goal} m`,
    roles: [{ name: 'Linkes Paddel', ctrl: 'knopf', how: 'Tippen paddelt links, dann dreht das Boot nach rechts. Paddelt ihr beide, fährt es geradeaus.' }, { name: 'Rechtes Paddel', ctrl: 'knopf', how: 'Tippen paddelt rechts, dann dreht das Boot nach links. Paddelt ihr beide, fährt es geradeaus.' }],
    make(s) {
      const { fx } = s, b = { x: FW / 2, y: 0, v: 6, a: 0, w: 0, z: 0, hit: 0, bumps: 0, back: 0, side: 0, pad: [-1e9, -1e9] }, rocks = [], boosts = [], wake = [], GAP = [32, 28, 25, 23, 21][s.low]; let mid = FW / 2, look = 0;
      for (let y = 40; y < s.goal - 12; y += [40, 40, 39, 38, 37][s.low]) { mid = clamp(mid + rnd(-1, 1) * [12, 18, 22, 25, 28][s.low], GAP / 2 + 8, FW - GAP / 2 - 8); for (const d of [-1, 1]) for (const e of [5, 15]) { const x = mid + d * (GAP / 2 + e); if (x > 6 && x < FW - 6) rocks.push({ x, y: y + rnd(-3, 3), r: rnd(4.2, 6), n: random(), mid }); } rocks.push({ gate: true, x: mid, y, r: 0 }); if (random() < 0.5) boosts.push({ x: mid, y: y + 8 }); }
      const Y = (y) => FH * 0.74 + look - (y - b.y), bank = (y) => 5 + sin(y / 17) * 2.5;
      return { b, rocks, GAP,
        step(q) {
          for (const r of [0, 1]) { const k = s.in[r]; if (k.taps) { const n = min(k.taps, 3); k.taps = 0; b.v += [4.6, 4.2, 3.8, 3.6, 3.41][s.low] * n; b.w += (r ? -1 : 1) * 0.62 * n; b.pad[r] = s.t; s.tone(r ? 330 : 290); fx.burst(b.x + (r ? 7 : -7), Y(b.y) + 2, ['#fff', '#bfeaff'], 5, 22); } }
          b.v += (6 - b.v) * min(1, 0.85 * q); b.w *= exp(-q / 0.24); b.a = clamp(b.a + b.w * q * 2.4, -1, 1); b.a *= exp(-q / 1.5); b.x += sin(b.a) * (14 + b.v * 0.8) * q; b.y += cos(b.a) * b.v * q; look += (clamp(b.v - 12, 0, 40) * 0.2 - look) * min(1, q * 2); b.z = max(0, b.z - q * 1.6);
          for (const o of boosts) if (!o.got && abs(o.y - b.y) < 5 && abs(o.x - b.x) < 8) { o.got = true; b.v += 16; b.z = 1; s.tone(980); s.say(b.x, Y(b.y) - 8, 'Wuuusch!'); fx.ring(b.x, Y(b.y), '#fff', 16); }
          b.y = max(0, b.y - b.back * q); b.x += b.side * q; b.back *= exp(-q / 0.3); b.side *= exp(-q / 0.45);
          const e = bank(b.y) + 3; if (b.x < e || b.x > FW - e) { b.x = clamp(b.x, e, FW - e); b.a *= 0.6; b.v *= 0.97; }
          for (const o of rocks) if (!o.gate) { const dx = b.x - o.x, dy = b.y - o.y, d = hypot(dx, dy) || 0.1, over = o.r + 3 - d; if (over > 0) { b.x += (dx / d) * over; b.y += (dy / d) * over; if (s.t > b.hit) { b.hit = s.t + 700; fx.shake(1.5 + b.v * 0.06); b.v = 3; const way = sign(o.mid - b.x) || 1;
            // Wer an derselben Felsreihe hängen bleibt, wird mit jedem Rums weiter zurück und zur Lücke gespült
            b.bumps = o.mid === b.at ? b.bumps + 1 : 1; b.at = o.mid; b.back = 16 + 4 * min(b.bumps, 3); b.side = way * (4 + 14 * min(b.bumps - 1, 3)); b.w = 0; b.a = way * (b.bumps > 1 ? 0.45 : 0.3); s.bad(b.x, Y(b.y) - 6, 'Rums!'); fx.burst(b.x, Y(b.y) - 4, ['#fff', '#bfeaff', '#8d8094'], 22, 55); } } }
          if (!wake[0] || b.y - wake[0].y > 2.2) wake.unshift({ x: b.x, y: b.y }); if (wake.length > 16) wake.pop(); s.power = b.v / 30; s.score = b.y; if (b.y >= s.goal) { s.score = s.goal; s.tone(990); s.win('Ziel erreicht!'); }
        },
        draw(c, v) {
          const bot = v.t + v.h, from = floor((b.y - (bot - FH * 0.74 - look)) / 4) * 4, upto = b.y + FH * 0.74 + look - v.t + 6; fill(c, v, '#1f86c4', '#2bb3d6'); for (let i = 0; i < 34; i++) { const y = v.t + ((hash(i) * 200 + b.y + (s.t / 1000) * 5) % (v.h + 6)) - 3, x = 6 + hash(i + 50) * 58; line(c, x, y, x + 2 + hash(i + 7) * 5, y, 0.5, hash(i) > 0.6 ? 'rgba(255,255,255,.5)' : 'rgba(10,70,130,.35)'); }
          for (const d of [0, 1]) { const edge = [], out = d ? v.l + v.w + 2 : v.l - 2; for (let y = from; y <= upto; y += 4) { const w = bank(y); edge.push([d ? FW - w : w, Y(y)]); } const g = d ? 1 : -1; poly(c, [[out, bot + 4], ...edge.map(([x, y]) => [x - g * 1.6, y]), [out, v.t - 4]], '#eaf6e0'); poly(c, [[out, bot + 4], ...edge, [out, v.t - 4]], '#d9b877'); poly(c, [[out, bot + 4], ...edge.map(([x, y]) => [x + g * 1.8, y]), [out, v.t - 4]], '#4fa24a');
            for (let n = floor(from / 9); n * 9 < upto; n++) for (let j = 0; j < 4; j++) { const r = hash(n * 5 + j + d * 99), x = d ? FW - 2 + j * 9 + r * 5 : 2 - j * 9 - r * 5, y = Y(n * 9 + r * 6), z = 2.4 + r * 2; if (x < v.l - 6 || x > v.l + v.w + 6 || (j === 0 && r < 0.5)) continue; oval(c, x + 1.4, y + 1.6, z * 1.1, z * 0.7, 'rgba(10,50,20,.35)'); poly(c, [[x - z, y + 1], [x, y - z * 2.2], [x + z, y + 1]], '#1f6b35'); poly(c, [[x - z * 0.8, y - z * 0.7], [x, y - z * 2.9], [x + z * 0.8, y - z * 0.7]], '#2f8a45'); } }
          const top = Y(s.goal); if (top > v.t - 8) for (let i = 0; i < 14; i++) for (const j of [0, 1]) { c.fillStyle = (i + j) % 2 ? '#fff' : INK; c.fillRect(i * 5, top + j * 2.5, 5, 2.5); }
          for (const o of boosts) { const y = Y(o.y); if (o.got || y < v.t - 6 || y > bot) continue; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.4 + 0.6 * abs(sin(s.t / 160 - i)); poly(c, [[o.x - 6, y + 3 - i * 4], [o.x, y - 1 - i * 4], [o.x + 6, y + 3 - i * 4], [o.x + 6, y + 5 - i * 4], [o.x, y + 1 - i * 4], [o.x - 6, y + 5 - i * 4]], '#ffe95a'); } c.globalAlpha = 1; }
          for (const [i, o] of wake.entries()) { c.globalAlpha = 0.5 * (1 - i / 16); for (const d of [-1, 1]) oval(c, o.x + d * (2 + i * 0.55), Y(o.y) + 5, 1.7, 0.9, '#fff'); } c.globalAlpha = 1;
          for (const o of rocks) { const y = Y(o.y); if (o.gate || y < v.t - 8 || y > bot + 8) continue; const k = 1 + 0.08 * sin(s.t / 240 + o.x); oval(c, o.x, y + 1.6, o.r * 1.35 * k, o.r * 1.05 * k, 'rgba(255,255,255,.65)'); const p = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU, r = o.r * (0.85 + 0.22 * hash(i + o.n * 50)); return [o.x + cos(a) * r, y + sin(a) * r * 0.9]; }); poly(c, p, '#554a63'); poly(c, p.map(([x, z]) => [o.x + (x - o.x) * 0.8 - 0.4, y - 1.6 + (z - y) * 0.72]), '#83778f'); poly(c, p.slice(3, 6).concat([[o.x, y - 1.6]]).map(([x, z]) => [o.x + (x - o.x) * 0.72 - 0.4, y - 1.9 + (z - y) * 0.66]), '#a79cb2'); }
          speedLines(c, v, (b.v - 22) / 40); const up = sin(b.z * PI) * 1.2; c.save(); c.translate(b.x, Y(b.y)); c.rotate(b.a + (s.t < b.hit ? sin(s.t / 40) * 0.2 : 0)); oval(c, 0, 1.6 + up * 3, 4.6, 8, 'rgba(0,40,70,.35)'); const k = 1.2 + up * 0.25; c.scale(k, k); poly(c, [[0, -7.4], [3.4, -2.5], [3.4, 4.5], [1.9, 6.4], [-1.9, 6.4], [-3.4, 4.5], [-3.4, -2.5]], '#a81f2b'); poly(c, [[0, -7], [2.9, -2.4], [2.9, 4], [1.6, 5.6], [-1.6, 5.6], [-2.9, 4], [-2.9, -2.4]], '#ff4d4d'); poly(c, [[0, -4.6], [1.9, -1.8], [1.9, 4.2], [-1.9, 4.2], [-1.9, -1.8]], '#7c1620'); poly(c, [[0, -7], [1, -4.6], [-1, -4.6]], '#fff');
          for (const r of [0, 1]) { const d = r ? 1 : -1, p = ease((s.t - b.pad[r]) / 240), y = -4 + p * 8; line(c, d * 1.5, 0, d * 7, y, 0.9, '#e5bd7d'); oval(c, d * 7.6, y, 1.8, 2.8, '#fff'); oval(c, d * 7.6, y, 1.4, 2.4, s.own[r]); } drawEmil(c, 0, 4, 0.095); c.restore();
        } };
    },
    bot(s, g, r) {
      const { b } = g, o = g.rocks.find((k) => k.gate && k.y > b.y + (abs(b.x - k.x) > g.GAP / 2 - 3 ? -7 : 3)), tx = o ? o.x : FW / 2, dy = max(9, (o?.y ?? b.y + 30) - b.y), want = clamp(((tx - b.x) / dy) * 1.3, -0.8, 0.8), err = want - b.a - b.w * 0.25;
      think(s, r, [300, 240, 200, 170, 144][s.lv[r]], () => { const my = r ? -err : err, free = o && abs(tx - b.x) > g.GAP / 2 - 3 && s.t < b.hit + 2500; if (free) { if (my > 0.08 && (r ? tx < b.x : tx > b.x)) s.in[r].taps++; return; } if (my > 0.08 || (abs(err) <= 0.12 && b.v < [12, 17, 22, 26, 30][s.low])) s.in[r].taps++; });
    } },

  { id: 'waage', name: 'Kugelbalken', how: 'Hebt die Kugel zusammen ins leuchtende Loch. Alle anderen Löcher sind Fallen!', secs: [80, 75, 75, 75, 75], goal: [2, 3, 3, 4, 4],
    roles: [{ name: 'Linkes Ende', ctrl: 'ud', how: 'Halte hoch oder runter und bewege das linke Ende. Je länger du hältst, desto schneller wird es.' }, { name: 'Rechtes Ende', ctrl: 'ud', how: 'Halte hoch oder runter und bewege das rechte Ende. Je länger du hältst, desto schneller wird es.' }],
    make(s) {
      const { fx } = s, X0 = 5, X1 = 65, HR = [4.4, 3.9, 3.6, 3.4, 3.21][s.low], R = 2.2, e = [54, 54], hold = [0, 0], b = { x: FW / 2, v: 0, a: 0 }, trail = []; let holes = [], goal = 0, fall = 0, dead = null, streak = 0;
      const lay = () => { holes = []; const n = [3, 4, 6, 8, 10][s.low]; for (let k = 0; k < 400 && holes.length < n; k++) { const h = { x: rnd(10, 60), y: rnd(9, 42), born: s.t + holes.length * 60 }; if (holes.every((o) => hypot(o.x - h.x, o.y - h.y) > HR * 2 + 7)) holes.push(h); } const up = holes.map((h, i) => [h.y, i]).sort((p, q) => p[0] - q[0]); goal = up[floor(random() * min(3, up.length))][1]; }, home = () => { e[0] = e[1] = 54; b.x = FW / 2; b.v = 0; trail.length = 0; }; lay();
      const at = (x) => e[0] + ((e[1] - e[0]) * (x - X0)) / (X1 - X0);
      return { b, e, at, HR, get holes() { return holes; }, get goal() { return goal; }, get fall() { return fall; },
        step(q) {
          if (fall) { if (s.t > fall) { fall = 0; if (dead === goal) lay(); home(); } return; }
          for (const r of [0, 1]) { hold[r] = s.in[r].dir ? hold[r] + q : 0; const to = clamp(e[r] + s.in[r].dir * [14, 17, 19, 21, 23][s.lv[r]] * (1 + min(1.3, hold[r] * 1.1)) * q, 5, 55); if (abs(to - e[1 - r]) <= 17 || abs(to - e[1 - r]) < abs(e[r] - e[1 - r])) e[r] = to; }
          const tilt = (e[1] - e[0]) / (X1 - X0); b.v += tilt * [85, 100, 115, 125, 135][s.low] * q; b.v *= 1 - 0.7 * q; b.x += b.v * q; b.a += (b.v * q) / R; if (b.x < X0 + R || b.x > X1 - R) { b.x = clamp(b.x, X0 + R, X1 - R); if (abs(b.v) > 8) { s.tone(260); fx.shake(0.6); } b.v *= -0.45; }
          const y = at(b.x) - R - 0.8; trail.unshift([b.x, y]); if (trail.length > 9) trail.pop(); const i = holes.findIndex((h, n) => hypot(h.x - b.x, h.y - y) < HR * (n === goal ? 0.95 : 0.55)); if (i >= 0) { const h = holes[i]; dead = i; b.x = h.x; fall = s.t + (i === goal ? 650 : 800); if (i === goal) { streak++; fx.burst(h.x, h.y, ['#ffd23e', '#5ff0ff', '#ff5fb0', '#fff'], 40, 70); fx.ring(h.x, h.y, '#fff', 26); fx.shake(1.5); s.add(h.x, h.y, streak > 1 ? `${streak} in Folge!` : 'Drin!'); } else { streak = 0; s.bad(h.x, h.y, 'Falsches Loch!'); } }
        },
        draw(c, v) { // Flipperautomat mit Neonrand
          fill(c, v, '#1a0b3a', '#3a0f52'); for (let i = 0; i < 14; i++) line(c, v.l, v.t + (i * v.h) / 13, v.l + v.w, v.t + (i * v.h) / 13, 0.15, 'rgba(160,120,255,.22)'); box(c, 0.5, 0.5, FW - 1, FH - 1, 4, '#0d0726'); for (let i = 0; i < 5; i++) { c.globalAlpha = 0.08; circle(c, 35, 26, 9 + i * 7 + sin(s.t / 500 + i) * 1.5, i % 2 ? '#ff3fa4' : '#3fd2ff'); } c.globalAlpha = 1;
          const on = floor(s.t / 140); for (let i = 0; i < 44; i++) { const p = i / 44, d = p * 2 * (FW + FH), [x, y] = d < FW ? [d, 0.6] : d < FW + FH ? [FW - 0.6, d - FW] : d < 2 * FW + FH ? [2 * FW + FH - d, FH - 0.6] : [0.6, 2 * (FW + FH) - d]; circle(c, x, y, 0.75, (i + on) % 4 === 0 ? '#fff6c2' : (i + on) % 4 === 1 ? '#ffc93c' : '#7a3a10'); }
          holes.forEach((h, i) => { const k = ease((s.t - h.born) / 350); if (i === goal) { const w = (s.t / 700) % 1; c.globalAlpha = 1 - w; c.strokeStyle = '#5ff0ff'; c.lineWidth = 0.7; c.beginPath(); c.arc(h.x, h.y, HR * (1.1 + w * 1.3), 0, TAU); c.stroke(); c.globalAlpha = 1; glow(c, h.x, h.y, HR * 1.25 * k, '#18e0a0', 0.4); poly(c, [[h.x, h.y - HR - 3.4], [h.x - 2.2, h.y - HR - 7], [h.x + 2.2, h.y - HR - 7]].map(([x, y]) => [x, y + sin(s.t / 140)]), '#7dffcf'); } else circle(c, h.x, h.y, HR * 1.2 * k, '#ff2f6d'); circle(c, h.x, h.y, HR * k, '#050210'); c.globalAlpha = 0.35; oval(c, h.x, h.y + HR * 0.45, HR * 0.7 * k, HR * 0.35 * k, i === goal ? '#18e0a0' : '#6a1036'); c.globalAlpha = 1; });
          for (const [x, y, f, r] of [[X0, e[0], s.own[0], 0], [X1, e[1], s.own[1], 1]]) { line(c, x, 3, x, FH - 3, 1.4, '#2b1a5c'); line(c, x, 3, x, FH - 3, 0.4, '#7f6bff'); if (s.in[r].dir) for (let i = 1; i < 4; i++) { c.globalAlpha = 0.6 - i * 0.15; poly(c, [[x - 2, y + s.in[r].dir * (2 + i * 3)], [x + 2, y + s.in[r].dir * (2 + i * 3)], [x, y + s.in[r].dir * (4.4 + i * 3)]], '#fff'); } c.globalAlpha = 1; }
          line(c, X0, e[0] + 1.4, X1, e[1] + 1.4, 2.4, 'rgba(0,0,0,.5)'); c.globalAlpha = 0.3; line(c, X0, e[0], X1, e[1], 4, '#5fd0ff'); c.globalAlpha = 1; line(c, X0, e[0], X1, e[1], 2, '#b9c8ff'); line(c, X0, e[0] - 0.5, X1, e[1] - 0.5, 0.6, '#fff'); for (const [x, y, f] of [[X0, e[0], s.own[0]], [X1, e[1], s.own[1]]]) ball(c, x, y, 3, f);
          if (!fall) for (const [i, [x, y]] of trail.entries()) { c.globalAlpha = 0.25 * (1 - i / 9); circle(c, x, y, R * (1 - i / 14), '#ffe27a'); } c.globalAlpha = 1; const h = holes[dead], q = fall ? max(0, 1 - (800 - (fall - s.t)) / 350) : 1, x = b.x, y = fall ? h.y : at(b.x) - R - 0.8; if (q > 0) { ball(c, x, y, R * q, '#ffc93c'); }
        } };
    },
    bot(s, g, r) {
      think(s, r, [200, 160, 130, 110, 93][s.lv[r]], () => {
        const { b, e, holes, HR } = g, h = holes[g.goal], y = g.at(b.x) - 2.6, N = 5, block = (x, v) => holes.some((o, i) => i !== g.goal && hypot(o.x - x, o.y - v) < HR + 2.6);
        // kurzer Weg über ein Raster an den Fallen vorbei
        const key = (i, j) => j * 13 + i, sx = clamp(Math.round((b.x - 5) / N), 0, 12), sy = clamp(Math.round(y / N), 0, 11), gx = clamp(Math.round((h.x - 5) / N), 0, 12), gy = clamp(Math.round(h.y / N), 0, 11), from = { [key(gx, gy)]: -1 }, q = [[gx, gy]];
        for (const [i, j] of q) { if (i === sx && j === sy) break; for (const [u, v] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) { const m = i + u, n = j + v; if (m < 0 || n < 0 || m > 12 || n > 11 || from[key(m, n)] !== undefined || (block(m * N + 5, n * N) && !(m === sx && n === sy))) continue; from[key(m, n)] = [i, j]; q.push([m, n]); } }
        let w = from[key(sx, sy)]; const near = hypot(h.x - b.x, h.y - y) < 8 || !w || w === -1, tx = near ? h.x : w[0] * N + 5, ty = near ? h.y : w[1] * N, tilt = clamp((tx - b.x) * 0.5 - b.v * 0.75, -9, 9), lift = abs(tx - b.x) > 3.2 && !near ? y : ty, goal = lift + 2.6 + (r ? 1 : -1) * tilt * (r ? (65 - b.x) / 60 : (b.x - 5) / 60) * 1; s.in[r].dir = abs(goal - e[r]) < 0.7 ? 0 : sign(goal - e[r]);
      });
    } },

  { id: 'geister', name: 'Geisterlicht', how: 'Findet die Geister im Spukschloss und fangt sie. Goldene zählen dreifach. Die Kätzchen bitte nicht!', secs: [55, 52, 50, 48, 48], goal: [28, 38, 42, 44, 54],
    roles: [{ name: 'Lampe', ctrl: 'zug', how: 'Zieh nach links und rechts und leuchte die Geister an. Ihre Augen blitzen im Dunkeln.' }, { name: 'Netz', ctrl: 'knopf', how: 'Tippe, wenn ein Geist im Licht ist. Mehrere auf einmal bringen Extrapunkte. Ist ein Kätzchen im Licht, warte!' }],
    make(s) {
      const [A, B] = s.lv, { fx } = s, W = [11, 9.5, 8.5, 7.5, 6.8][A], list = [], net = { at: -1e9, ready: 0, hit: false }; let x = FW / 2, next = 0, still = 0, combo = 0, last = 0, bolt = 3000;
      const spawn = () => { const cat = random() < [0.12, 0.2, 0.26, 0.3, 0.34][B] && list.some((o) => !o.cat), gold = !cat && random() < 0.1; let u = rnd(8, 62); for (let k = 0; k < 20 && abs(u - x) < W + 5; k++) u = rnd(8, 62); list.push({ cat, gold, x: u, y: rnd(14, 46), v: rnd(4, [8, 13, 18, 22, 26][A]) * pick([-1, 1]) * (gold ? 1.5 : 1), p: rnd(0, TAU), born: s.t, life: cat ? 6000 : 11000 }); };
      // Vor einer stehenden Lampe drehen Geister um, sie muss also wirklich suchen
      return { list, net, W, get x() { return x; },
        step(q) {
          const go = (6 + s.in[0].x * (FW - 12) - x) * min(1, 22 * q); x += go; still = abs(go) > 0.05 ? 0 : still + q; if (s.t > next && list.length < 6) { next = s.t + [900, 750, 620, 520, 436][s.low]; spawn(); } if (s.t > bolt + 500) bolt = s.t + rnd(5000, 9000);
          for (let i = list.length; i--;) { const o = list[i], lit = abs(o.x - x) < W; if (still > 0.4 && !o.cat && !lit && abs(o.x - x) < W + 3 && sign(o.v) === sign(x - o.x)) o.v *= -1; o.x += o.v * q * (lit && !o.cat ? 0.35 : 1); if (o.x < 6 || o.x > FW - 6) { o.x = clamp(o.x, 6, FW - 6); o.v *= -1; } if (s.t - o.born > o.life) list.splice(i, 1); }
          const k = s.in[1]; if (k.taps) { k.taps = 0; if (s.t > net.ready) { net.at = s.t; net.ready = s.t + [220, 280, 330, 360, 390][B]; const got = list.filter((o) => abs(o.x - x) < W); if (!got.length) { s.tone(220); combo = 0; } else if (got.some((o) => o.cat)) { const o = got.find((v) => v.cat); if (B) s.score = max(0, s.score - 1); combo = 0; s.bad(o.x, o.y, B ? 'Miau! −1' : 'Miau!'); net.ready = s.t + 800; list.splice(list.indexOf(o), 1); } else { combo = s.t - last < 2500 ? combo + 1 : 1; last = s.t; fx.shake(0.6 + got.length * 0.5); got.forEach((o, i) => { const n = (o.gold ? 3 : 1) + (i ? 1 : 0); fx.burst(o.x, o.y, o.gold ? ['#ffd23e', '#fff'] : ['#bfe9ff', '#7fd8ff', '#fff'], 20, 55, -20); fx.ring(o.x, o.y, '#fff', 12); s.add(o.x, o.y, got.length > 1 && i ? `Doppelt! +${n}` : `+${n}`, n); list.splice(list.indexOf(o), 1); }); if (combo > 2) s.say(x, 12, `${combo}er-Serie!`); } } }
        },
        draw(c, v) {
          const fl = s.t > bolt && s.t < bolt + 420 && floor((s.t - bolt) / 70) % 2 === 0; fill(c, v, fl ? '#6d6bb8' : '#0e0a2a', fl ? '#8f7fd0' : '#2a1550'); circle(c, v.l + v.w * 0.8, 9, 6, '#f4edc4'); circle(c, v.l + v.w * 0.8 + 2, 8, 5, fl ? '#6d6bb8' : '#120d30'); const F1 = fl ? '#2d2468' : '#19123c', F2 = fl ? '#3a2f7c' : '#231a4e';
          for (let i = -4; i < 14; i++) { const w = 9 + hash(i + 3) * 4, h = 22 + hash(i) * 22, u = i * 9; c.fillStyle = F1; c.fillRect(u, FH - h, w, h + 40); poly(c, [[u - 1, FH - h], [u + w / 2, FH - h - 10 - hash(i + 8) * 6], [u + w + 1, FH - h]], F1); } c.fillStyle = F2; c.fillRect(v.l, 52, v.w, v.t + v.h - 52); for (let i = -4; i < 16; i++) { box(c, i * 8 + 1, 44, 5, 9, 2.5, F2); } for (let i = 0; i < 9; i++) { const u = v.l + (i + 0.5) * (v.w / 9), y = 24 + hash(i + 20) * 14; box(c, u - 1.6, y, 3.2, 5, 1.6, sin(s.t / 300 + i * 2) > 0.86 ? '#3a2a10' : '#ffc85a'); line(c, u, y, u, y + 5, 0.4, F1); }
          const body = (o) => { const y = o.y + sin(s.t / 260 + o.p) * 2.4, k = ease((s.t - o.born) / 400) * (o.gold ? 1.25 : 1.2); c.save(); c.translate(o.x, y); c.scale(k * (o.v < 0 ? -1 : 1), k); if (o.cat) { oval(c, 0, 2, 4, 3.2, '#e08b3a'); line(c, -3.4, 3, -6, -1 + sin(s.t / 150), 1.1, '#e08b3a'); circle(c, 0.6, -2, 3, '#f0a050'); for (const d of [-1, 1]) { poly(c, [[0.6 + d * 2.7, -5.8], [0.6 + d * 0.6, -4.4], [0.6 + d * 2.8, -2.6]], '#f0a050'); circle(c, 0.6 + d * 1.1, -2.2, 0.5, INK); } } else { const f = o.gold ? '#ffd84a' : '#eef8ff', z = o.gold ? '#e09a10' : '#a9c8ee'; c.fillStyle = z; c.beginPath(); c.arc(0, -1, 4.2, PI, 0); c.lineTo(4.2, 5); for (let i = 0; i < 4; i++) c.quadraticCurveTo(3.15 - i * 2.1, 3 + (i % 2) * 3.4 + sin(s.t / 90 + i), 2.1 - i * 2.1, 5); c.closePath(); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(-0.5, -1.2, 3.5, PI, 0); c.lineTo(2.6, 3.2); c.lineTo(-4, 3.2); c.closePath(); c.fill(); for (const d of [-1, 1]) oval(c, d * 1.4 + 0.5, -1, 0.85, 1.2, INK); oval(c, 0.5, 1.7, 0.9, 1.1, INK); } c.restore(); };
          c.save(); c.beginPath(); c.rect(x - W, v.t, W * 2, v.h); const g = c.createLinearGradient(x - W, 0, x + W, 0); g.addColorStop(0, 'rgba(255,236,150,.12)'); g.addColorStop(0.5, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,236,150,.12)'); c.fillStyle = g; c.fill(); c.clip(); for (let i = 0; i < 10; i++) circle(c, x - W + hash(i) * W * 2, v.t + ((hash(i + 4) * v.h + s.t / 90) % v.h), 0.3, 'rgba(255,255,255,.7)'); list.forEach(body); c.restore(); for (const d of [-1, 1]) line(c, x + d * W, v.t, x + d * W, v.t + v.h, 0.5, 'rgba(255,240,170,.8)');
          for (const o of list) if (abs(o.x - x) >= W && sin(s.t / 260 + o.p * 5) > -0.2) { const y = o.y + sin(s.t / 260 + o.p) * 2.4 - (o.cat ? 2.2 : 1); for (const d of [-1, 1]) { c.globalAlpha = 0.3; circle(c, o.x + d * 1.5, y, 1.5, o.cat ? '#ffb14a' : o.gold ? '#ffd23e' : '#9fe0ff'); c.globalAlpha = 1; circle(c, o.x + d * 1.5, y, 0.7, o.cat ? '#ffb14a' : o.gold ? '#ffe27a' : '#cfeeff'); } }
          const n = (s.t - net.at) / 240; if (n < 1) { c.globalAlpha = 1 - n; const z = W * (1.3 - 0.3 * ease(n)); for (let i = -2; i <= 2; i++) line(c, x + (i * z) / 2.4, v.t, x + (i * z) / 2.4, v.t + v.h, 0.5, '#fff'); for (let y = v.t; y < v.t + v.h; y += 7) line(c, x - z, y, x + z, y, 0.5, '#fff'); c.globalAlpha = 1; }
        } };
    },
    bot(s, g, r, q) {
      const { list, x, W, net } = g;
      if (r === 0) { const m = s.mem[0]; think(s, 0, LAG[s.lv[0]] * 1.6, () => { const clean = list.filter((o) => !o.cat && !list.some((k) => k.cat && abs(k.x - o.x) < W + 1.5)), o = (clean.length ? clean : list.filter((k) => !k.cat)).sort((u, v) => abs(u.x - x) - abs(v.x - x))[0]; m.o = o; }); if (m.o && list.includes(m.o)) { const to = clamp((m.o.x - 6) / (FW - 12), 0, 1); s.in[0].x += clamp(to - s.in[0].x, -1.6 * q, 1.6 * q); } return; }
      think(s, 1, LAG[s.lv[1]], () => { const got = list.filter((o) => abs(o.x - x) < W); if (got.length && !got.some((o) => o.cat) && s.t > net.ready) s.in[1].taps++; });
    } },

  { id: 'kran', name: 'Turmbau', how: 'Baut mit dem Kran einen Turm bis über die Wolken. Wer genau trifft, bekommt Extrapunkte!', secs: [66, 62, 60, 58, 58], goal: [8, 13, 19, 22, 22],
    roles: [{ name: 'Kran', ctrl: 'lr', how: 'Halte links oder rechts und fahr das Stockwerk über den Turm.' }, { name: 'Loslassen', ctrl: 'knopf', how: 'Tippe, wenn das Stockwerk genau über dem Turm schaukelt.' }],
    make(s) {
      const [A, B] = s.lv, { fx } = s, BW = [19, 17, 15.5, 14.5, 13.56][s.low], BH = 8, tower = [], SW = [5, 7, 8.5, 10, 11.5][B], F = ['#ff5f6d', '#3f8cff', '#ffc93c', '#2fc985', '#9a6cff', '#ff8c3a']; let tx = 12, tv = 0, box1 = null, ready = 0, cam = 0, base = rnd(26, 44), col = 0, swing = 0, streak = 0, wob = 0;
      const topY = () => FH - 5 - tower.length * BH, hang = () => { const a = sin(s.t / [780, 620, 520, 450, 389][B]) * SW + swing; return { x: tx + a, y: 16 + cam, a }; }, aim = () => (tower.length ? tower[tower.length - 1].x : base);
      return { hang, aim, BW, SW, get tx() { return tx; }, get tv() { return tv; }, get free() { return !box1 && s.t > ready; }, get drop() { return (topY() - BH - (16 + cam)) || 0; },
        step(q) {
          tv += (s.in[0].dir * [28, 34, 40, 44, 48][A] - tv) * min(1, 6 * q); swing += (-tv * 0.1 - swing) * min(1, 4 * q); tx = clamp(tx + tv * q, 8, FW - 8); cam += (min(0, topY() - 40) - cam) * min(1, 5 * q); wob *= exp(-q * 2.5);
          const k = s.in[1]; if (k.taps) { k.taps = 0; if (!box1 && s.t > ready) { const h = hang(); box1 = { x: h.x, y: h.y, v: 20, f: F[col % F.length], a: 0 }; s.tone(420); } }
          if (box1) { const o = box1; o.v += 260 * q; o.y += o.v * q; if (o.out) { o.x += o.out * 22 * q; o.a += o.out * 5 * q; if (o.y > topY() + 60) { box1 = null; ready = s.t + 100; } return; }
            const y = topY() - BH / 2; if (o.y >= y) { const d = o.x - aim(), room = tower.length ? BW * 0.62 : BW * 0.7; if (abs(d) < room) { const close = abs(d) < BW * 0.13; if (close && tower.length) o.x = aim(); o.y = y; tower.push({ x: o.x, f: o.f, at: s.t, n: col }); streak = close ? streak + 1 : 0; wob = close ? 0.5 : 1.6; fx.burst(o.x - BW / 2, y + BH / 2 - cam, '#fff', 7, 34); fx.burst(o.x + BW / 2, y + BH / 2 - cam, '#fff', 7, 34); fx.shake(close ? 0.8 : 1.4); if (close) { fx.ring(o.x, y - cam, '#ffd23e', 22); s.tone(700 + streak * 70); } box1 = null; col++; ready = s.t + 140; s.add(o.x, y - cam - 6, close ? (streak > 1 ? `Perfekt x${streak}! +2` : 'Perfekt! +2') : '+1', close ? 2 : 1); } else { o.out = sign(d); o.v = 10; streak = 0; s.bad(o.x, y - cam - 4, 'Daneben!'); } } }
        },
        draw(c, v) {
          const h = clamp(-cam / 110, 0, 1), bot = v.t + v.h; fill(c, v, mixed(['#5db7f2', '#5b7be0', '#2a1f6e', '#0b0828'], h), mixed(['#ffe3b8', '#ffb59a', '#b45fae', '#3a2470'], h)); if (h > 0.45) for (let i = 0; i < 40; i++) { c.globalAlpha = (h - 0.45) * 1.8 * hash(i); circle(c, v.l + hash(i + 9) * v.w, v.t + hash(i + 40) * v.h, 0.35, '#fff'); } c.globalAlpha = 1; circle(c, v.l + v.w * 0.16, 15 - cam * 0.12, 6, '#fff4c9');
          for (const [k, z, f] of [[0.25, 1.5, '#8f86c9'], [0.5, 1, '#5d559c']]) for (let i = -3; i < 16; i++) { const w = 6 + hash(i * z + 2) * 5, u = i * 7.5, r = 14 + hash(i * z) * 20, y = FH - 4 - r - cam * k; if (y > bot || u > v.l + v.w || u + w < v.l) continue; c.fillStyle = f; c.fillRect(u, y, w, r + 60); for (let j = 0; j < 4; j++) if (hash(i * 9 + j) > 0.45) { c.fillStyle = 'rgba(255,226,140,.7)'; c.fillRect(u + 1.4 + (j % 2) * 2.6, y + 2 + j * 3, 1.3, 1.7); } }
          for (let i = 0; i < 6; i++) { const y = -30 - i * 26 - cam * 0.9 + hash(i) * 10, x = v.l + ((hash(i + 3) * v.w + s.t / 300) % (v.w + 20)) - 10; if (y > v.t - 6 && y < bot) { c.globalAlpha = 0.8; oval(c, x, y, 10, 3, '#fff'); oval(c, x + 3, y - 2, 5, 3, '#fff'); c.globalAlpha = 1; } }
          c.save(); c.translate(0, -cam); c.fillStyle = '#3f8a4a'; c.fillRect(v.l, FH - 5, v.w, 200); c.fillStyle = '#58ad5c'; c.fillRect(v.l, FH - 5, v.w, 1.4); box(c, base - BW * 0.7, FH - 6, BW * 1.4, 2.4, 0.6, '#c3c8d8');
          const D = 2.6, floor3 = (x, y, f, a = 0, k = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(2 - k, k); const w = BW / 2, z = BH / 2; poly(c, [[w, -z], [w + D, -z - D], [w + D, z - D], [w, z]], shade(f, 0.6)); poly(c, [[-w, -z], [-w + D, -z - D], [w + D, -z - D], [w, -z]], shade(f, 1.35)); c.fillStyle = f; c.fillRect(-w, -z, BW, BH); c.fillStyle = shade(f, 0.8); c.fillRect(-w, z - 1.1, BW, 1.1); for (let i = 0; i < 3; i++) { const u = -w + BW * (0.12 + i * 0.29); box(c, u, -z + 1.6, BW * 0.19, BH * 0.5, 0.5, '#fff3c4'); c.fillStyle = 'rgba(80,120,190,.5)'; c.fillRect(u, -z + 1.6 + BH * 0.25, BW * 0.19, BH * 0.25); } c.restore(); };
          tower.forEach((o, i) => { const y = FH - 5 - i * BH - BH / 2; if (y - cam > bot + 10) return; const n = tower.length - i, k = i === tower.length - 1 ? 1 - 0.25 * max(0, 1 - (s.t - o.at) / 180) : 1; floor3(o.x + sin(s.t / 130 + i * 0.3) * wob * 0.5 * (i / tower.length), y, o.f, 0, k); if (n === 1 && !box1) { c.globalAlpha = 0.35 + 0.25 * sin(s.t / 160); for (const d of [-1, 1]) line(c, o.x + (d * BW) / 2, y - BH / 2 - 1, o.x + (d * BW) / 2, y - BH / 2 - 11, 0.5, '#fff'); c.globalAlpha = 1; } }); if (!tower.length) { c.globalAlpha = 0.6; poly(c, [[base, FH - 8], [base - 3, FH - 13], [base + 3, FH - 13]].map(([x, y]) => [x, y + sin(s.t / 160)]), '#fff'); c.globalAlpha = 1; } if (box1) floor3(box1.x, box1.y, box1.f, box1.a); c.restore();
          box(c, v.l, 0.6, v.w, 3, 0, '#c98a10'); box(c, v.l, 0.6, v.w, 1.4, 0, '#ffd23e'); for (let i = floor(v.l / 5); i * 5 < v.l + v.w; i++) line(c, i * 5, 3.6, i * 5 + 5, 1, 0.4, '#8a5a08'); box(c, tx - 5, -0.4, 10, 5.4, 1.2, INK); box(c, tx - 4, 0.6, 8, 3, 0.8, '#ff5f6d'); const g = hang(); line(c, tx - 1.5, 5, g.x - 3, g.y - cam - BH / 2 - D / 2, 0.45, INK); line(c, tx + 1.5, 5, g.x + 3 + D / 2, g.y - cam - BH / 2 - D / 2, 0.45, INK); if (!box1) floor3(g.x, g.y - cam, F[col % F.length], g.a * 0.018);
        } };
    },
    bot(s, g, r) {
      if (r === 0) return think(s, 0, LAG[s.lv[0]] * 0.6, () => { const d = g.aim() - g.tx - g.tv * 0.22; s.in[0].dir = abs(d) < 1.6 ? 0 : sign(d); });
      think(s, 1, [90, 70, 55, 45, 37][s.lv[1]], (m) => { const x = g.hang().x + (random() - 0.5) * [6, 5, 4, 3.5, 3.06][s.lv[1]]; if (g.free && abs(x - g.aim()) < g.BW * 0.24 && abs(g.tv) < 12 && s.t > (m.wait ?? 0)) { s.in[1].taps++; m.wait = s.t + 500; } });
    } },
].map((g) => ({ ...g, koop: true }));
