// Koop-Spiele: Zwei Leute, zwei verschiedene Aufgaben, ein gemeinsames Ziel. Beide sehen dieselbe Welt, jeder in seiner Hälfte und zu sich gedreht.
// Ein Spiel kennt nur s.in[Rolle], egal ob ein Mensch oder Emil steuert. Das Feld ist immer 70 breit und 60 hoch.
import { drawEmil } from './games.js';
import { TAU, sin, cos, abs, min, max, hypot, floor, random, circle, oval, box, poly, line, rnd, pick, NEON } from './draw.js';

const { atan2, PI, exp, sign } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const FW = 70, FH = 60;
const COL = { blau: '#1d5fbf', lila: '#8e2c86', gruen: '#1f7a3a', orange: '#f08a24' }, INK = '#1b1420';
const text = (c, t, x, y, size, f, room) => { c.font = `800 ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y, room); };

// Bedienung. ctrl: wisch, lr (links und rechts), ud (hoch und runter), knopf, zug (Schieber)
function control(kind, k) { // k: Eingabe der Rolle
  const held = new Map(), where = (p) => (kind === 'lr' ? (p.x < 0.5 ? -1 : 1) : kind === 'ud' ? (p.y < 0.5 ? -1 : 1) : 0);
  const sum = () => { const l = [...held.values()]; k.dir = l.length ? where(l[l.length - 1]) : 0; k.hold = l.length > 0; };
  return {
    down(p, id) { held.set(id, p); k.taps++; if (kind === 'zug') k.x = clamp(p.x, 0, 1); sum(); },
    move(p, id) { const o = held.get(id); if (!o) return; k.swipe += hypot(p.x - o.x, p.y - o.y) * 100; held.set(id, p); if (kind === 'zug') k.x = clamp(p.x, 0, 1); sum(); },
    up(id) { held.delete(id); sum(); },
    draw(c, w, h, f, t) {
      const key = (x, y, a, b, on) => { box(c, x, y + 1, a, b, 4, 'rgba(0,0,0,.4)'); box(c, x, y + (on ? 1 : 0), a, b, 4, on ? '#fff' : f); }, arrow = (x, y, r, turn, on) => { c.save(); c.translate(x, y); c.rotate(turn); poly(c, [[0, -r], [r * 0.9, r * 0.7], [-r * 0.9, r * 0.7]], on ? INK : '#fff'); c.restore(); };
      const r = min(w, h) * 0.2;
      if (kind === 'lr') for (const d of [-1, 1]) { const x = d < 0 ? 1 : w / 2 + 1; key(x, 1, w / 2 - 2, h - 3, k.dir === d); arrow(x + w / 4 - 1, h / 2, r, (d * PI) / 2, k.dir === d); }
      else if (kind === 'ud') for (const d of [-1, 1]) { const y = d < 0 ? 1 : h / 2 + 1; key(1, y, w - 2, h / 2 - 3, k.dir === d); arrow(w / 2, y + h / 4 - 1, r * 0.8, d < 0 ? 0 : PI, k.dir === d); }
      else if (kind === 'knopf') { key(1, 1, w - 2, h - 3, k.hold); circle(c, w / 2, h / 2, r * 1.1, k.hold ? INK : '#fff'); circle(c, w / 2, h / 2, r * 0.75, f); }
      else if (kind === 'zug') { box(c, 1, 1, w - 2, h - 3, 4, 'rgba(255,255,255,.12)'); box(c, 5, h / 2 - 1.5, w - 10, 3, 1.5, 'rgba(255,255,255,.5)'); const x = 5 + k.x * (w - 10); circle(c, x, h / 2, r * 1.2, f); for (const d of [-1, 1]) arrow(x + d * r * 0.5, h / 2, r * 0.32, (d * PI) / 2); }
      else { box(c, 1, 1, w - 2, h - 3, 4, k.hold ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.14)'); for (let i = 0; i < 3; i++) { c.globalAlpha = 0.35 + 0.65 * max(0, sin(t / 130 - i)); arrow(w / 2, h * (0.72 - i * 0.22), r * 0.6, 0); } c.globalAlpha = 1; }
    },
  };
}

// Ansicht für play(): eine oder zwei Hälften, dieselbe Welt
export function koopView(me) {
  const { c, game, tone, players, lvs } = me, roles = players.length === 2 ? me.roles : [me.roles[0]], low = min(...lvs);
  const lv = [0, 1].map((r) => lvs[roles.indexOf(r)] ?? lvs[0]), ins = [0, 1].map(() => ({ dir: 0, hold: false, taps: 0, swipe: 0, x: 0.5 })), ctrl = ins.map((k, r) => control(game.roles[r].ctrl, k)), bits = [], notes = [], own = [0, 1].map((r) => (roles.includes(r) ? COL[players[roles.indexOf(r)].color] : '#6d6072'));
  const s = { c, lv, low, own, in: ins, t: 0, score: 0, goal: Math.ceil(game.goal[low] * (me.ease ?? 1)), tone, ai: [0, 1].map((r) => !roles.includes(r) || !!me.bots?.includes(roles.indexOf(r))), mem: [{}, {}],
    add(x, y, t = '+1') { if (s.score >= s.goal) return; s.score++; tone(660 + s.score * 30); s.say(x, y, t); if (s.score >= s.goal) s.win(); }, bad(x, y, t) { tone(170); s.say(x, y, t); },
    say(x, y, t) { notes.push({ x, y, t, at: s.t }); }, win(t = 'Zusammen geschafft!') { me.finish({ win: true, s: t }); }, lose(t = 'Schade!') { me.finish({ win: false, s: t }); },
    burst(x, y, f, n = 12, v = 26) { for (let i = 0; i < n && bits.length < 200; i++) { const a = rnd(0, TAU), q = rnd(0.2, 1) * v; bits.push({ x, y, vx: cos(a) * q, vy: sin(a) * q, f, q: 1 }); } } };
  const arenas = players.map((p, i) => ({ p, role: roles[i], rot: me.rots[i] || 0 })), g = game.make(s);
  const place = (a) => { // Feld und Bedienung in der Hälfte, hochkant untereinander, quer nebeneinander
    const top = min(a.w, a.h) * 0.1, H = a.h - top, side = a.w > H * 1.05; Object.assign(a, { top, side });
    a.k = side ? min((H - 2) / FH, (a.w * 0.66) / FW) : min((a.w - 2) / FW, (H * 0.7) / FH); const fw = FW * a.k, fh = FH * a.k;
    a.f = side ? { x: 1, y: top + (H - fh) / 2 } : { x: (a.w - fw) / 2, y: top + 1 };
    a.b = side ? { x: fw + 4, y: top + 2, w: min(a.w - fw - 6, 60), h: H - 5 } : { x: 2, y: top + fh + 3, w: a.w - 4, h: min(H - fh - 5, 62) };
    const rest = side ? a.w - fw - 6 - a.b.w : H - fh - 5 - a.b.h; for (const o of [a.f, a.b]) o[side ? 'x' : 'y'] += rest / 2; // auf dem Handy in die Mitte rücken
  };
  const local = (a, x, y) => { const dx = x - a.cx, dy = y - a.cy, [lx, ly] = [[dx, dy], [dy, -dx], [-dx, -dy], [-dy, dx]][a.rot]; return { x: ((lx + a.pw / 2) / a.u - a.b.x) / a.b.w, y: ((ly + a.ph / 2) / a.u - a.b.y) / a.b.h }; };
  return {
    fit() { const { W, H } = me, n = arenas.length, land = n === 2 && W > H, rw = land ? W / 2 : W, rh = land || n === 1 ? H : H / 2; arenas.forEach((a, i) => { a.cx = land ? rw * (i + 0.5) : W / 2; a.cy = land || n === 1 ? H / 2 : rh * (i + 0.5); [a.pw, a.ph] = a.rot % 2 ? [rh, rw] : [rw, rh]; a.rw = rw; a.rh = rh; a.u = min(a.pw, a.ph) / 100; a.w = a.pw / a.u; a.h = a.ph / a.u; place(a); }); },
    begin() {}, who: (x, y) => (arenas.length === 1 ? 0 : me.W > me.H ? +(x >= me.W / 2) : +(y >= me.H / 2)),
    send(kind, i, x, y, id) { const a = arenas[i], p = local(a, x, y), k = ctrl[a.role]; if (kind === 'down') { if (p.x > -0.08 && p.x < 1.08 && p.y > -0.12 && p.y < 1.15) k.down(p, id); } else if (kind === 'move') k.move(p, id); else k.up(id); },
    step(d) { s.t = me.t; for (const r of [0, 1]) if (s.ai[r]) game.bot(s, g, r, d / 1000); g.step(d / 1000); for (let i = bits.length; i--;) { const b = bits[i]; b.x += (b.vx * d) / 1000; b.y += (b.vy * d) / 1000; b.q -= d / 600; if (b.q <= 0) bits.splice(i, 1); } },
    timeUp() { s.lose('Zeit ist um!'); }, score: () => s.score,
    draw() {
      const left = max(0, 1 - max(0, me.t) / me.LIMIT);
      for (const a of arenas) {
        c.save(); c.beginPath(); c.rect(a.cx - a.rw / 2, a.cy - a.rh / 2, a.rw, a.rh); c.clip(); c.translate(a.cx, a.cy); c.rotate((a.rot * TAU) / 4); c.translate(-a.pw / 2, -a.ph / 2); c.scale(a.u, a.u); c.fillStyle = INK; c.fillRect(0, 0, a.w, a.h);
        c.save(); c.translate(a.f.x, a.f.y); c.scale(a.k, a.k); c.beginPath(); c.roundRect(0, 0, FW, FH, 2); c.clip(); c.save(); g.draw(c, a.role); c.restore();
        for (const b of bits) { c.globalAlpha = b.q; circle(c, b.x, b.y, 0.4 + b.q * 0.6, b.f); } c.globalAlpha = 1;
        for (const n of notes) { const q = (s.t - n.at) / 900; if (q > 1) continue; c.globalAlpha = 1 - q; c.lineWidth = 1.2; c.lineJoin = 'round'; c.strokeStyle = INK; c.font = '800 5px Rubik, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const x = clamp(n.x, 14, FW - 14), y = clamp(n.y - q * 7, 6, FH - 4); c.strokeText(n.t, x, y); c.fillStyle = '#fff'; c.fillText(n.t, x, y); } c.globalAlpha = 1;
        if (me.t < 0 || me.end) { c.fillStyle = 'rgba(27,20,32,.62)'; c.fillRect(0, 0, FW, FH); if (me.end) text(c, me.end.s, FW / 2, FH / 2, 7, '#fff', FW - 4); else { text(c, String(Math.ceil(-me.t / 1000)), FW / 2, FH * 0.42, 20, '#fff'); text(c, me.probe ? 'Proberunde' : game.roles[a.role].name, FW / 2, FH * 0.72, 6, '#ffd23e', FW - 4); } } c.restore();
        box(c, 0, 0, a.w, a.top - 1.5, 0, COL[a.p.color]); const ink = a.p.color === 'orange' ? INK : '#fff'; text(c, `${game.roles[a.role].name}: ${game.count ? game.count(s) : `${s.score} von ${s.goal}`}`, a.w / 2, a.top * 0.42, a.top * 0.55, ink, a.w - 4); c.fillStyle = '#ffd23e'; c.fillRect((a.w * (1 - left)) / 2, a.top - 1.5, a.w * left, 1.5);
        c.save(); c.translate(a.b.x, a.b.y); ctrl[a.role].draw(c, a.b.w, a.b.h, NEON[a.p.color], me.t); c.restore(); c.restore();
      }
      if (arenas.length === 2) { c.fillStyle = INK; if (me.W > me.H) c.fillRect(me.W / 2 - 2, 0, 4, me.H); else c.fillRect(0, me.H / 2 - 2, me.W, 4); }
      while (notes[0] && s.t - notes[0].at > 900) notes.shift();
    },
    peek: () => ({ s, g }),
  };
}
// Emil denkt nur alle paar Zehntelsekunden neu, je nach Stufe
const think = (s, r, every, f) => { const m = s.mem[r]; if ((m.next ?? 0) > s.t) return; m.next = s.t + every * rnd(0.7, 1.3); f(m); };
const LAG = [420, 320, 240, 180];

export const KOOP = [
  { id: 'gipfel', name: 'Gipfelstürmer', how: 'Klettert zusammen bis zur Fahne!', secs: [70, 65, 60, 60], goal: [180, 240, 300, 360], count: (s) => `${floor(s.score)} von ${s.goal} m`,
    roles: [{ name: 'Klettern', ctrl: 'wisch', how: 'Wische so schnell du kannst, dann klettert Emil hoch.' }, { name: 'Lenken', ctrl: 'lr', how: 'Halte links oder rechts. Lenk Emil durch die Lücken und weg von den Steinen.' }],
    make(s) {
      const [A, B] = s.lv, GAP = [24, 20, 17, 15][B], RATE = [70, 110, 150, 190][A], VM = 12, ledges = [], stones = [], b = { x: FW / 2, y: 0, e: 0, hurt: 0, step: 0, stuck: false }; let next = 5000;
      for (let y = 26, x = FW / 2; y < s.goal - 8; y += rnd(22, 30)) { x = clamp(x + rnd(-1, 1) * [22, 28, 34, 38][B], GAP / 2 + 3, FW - GAP / 2 - 3); ledges.push({ y, x }); }
      const Y = (y) => FH * 0.62 - (y - b.y), free = (o) => abs(b.x - o.x) < GAP / 2 - 2.5;
      return { b, ledges, stones, GAP, RATE,
        step(q) {
          const k = s.in[0]; b.e += (k.swipe * VM) / (RATE * 0.35); k.swipe = 0; b.e *= exp(-q / 0.35); if (s.t < b.hurt) return; const old = b.y, v = b.e < 1 ? -1.2 : min(VM, b.e); b.x = clamp(b.x + s.in[1].dir * [24, 27, 30, 32][B] * q, 4, FW - 4); b.y = max(0, b.y + v * q); b.step += abs(v) * q; b.stuck = false;
          for (const o of ledges) if (!free(o)) { if (old <= o.y - 5 && b.y > o.y - 5) { b.y = o.y - 5; b.stuck = true; } else if (old >= o.y + 4 && b.y < o.y + 4) b.y = o.y + 4; else if (b.y > o.y - 5 && b.y < o.y + 4) b.x = clamp(b.x, o.x - GAP / 2 + 2.6, o.x + GAP / 2 - 2.6); }
          if (s.t > next) { next = s.t + [5200, 4200, 3300, 2700][B] * rnd(0.8, 1.2); stones.push({ x: clamp(b.x + rnd(-14, 14), 4, FW - 4), y: b.y + 46, r: rnd(2.4, 3.4), a: 0 }); }
          for (let i = stones.length; i--;) { const o = stones[i]; o.y -= [17, 21, 25, 29][B] * q; o.a += q * 4; if (hypot(o.x - b.x, o.y - b.y) < o.r + 3) { stones.splice(i, 1); b.hurt = s.t + 700; b.e = 0; b.y = max(0, b.y - 5); s.bad(b.x, Y(b.y), 'Autsch!'); s.burst(b.x, Y(b.y), '#c9b8a0'); } else if (o.y < b.y - 30) stones.splice(i, 1); }
          s.score = b.y; if (b.y >= s.goal) { s.score = s.goal; s.tone(990); s.win('Gipfel erreicht!'); }
        },
        draw(c) {
          const h = b.y / s.goal; c.fillStyle = h > 0.6 ? '#5a6fae' : '#7f96b8'; c.fillRect(0, 0, FW, FH); for (let i = -1; i < 9; i++) { const y = ((i * 9 + b.y * 1) % 72) - 6; c.fillStyle = 'rgba(40,30,50,.13)'; for (let j = 0; j < 5; j++) poly(c, [[j * 16 + ((i & 1) * 8) - 4, y], [j * 16 + 8 + ((i & 1) * 8), y - 3], [j * 16 + 12 + ((i & 1) * 8), y + 4], [j * 16 + ((i & 1) * 8), y + 5]], 'rgba(40,30,50,.13)'); }
          for (const o of ledges) { const y = Y(o.y); if (y < -6 || y > FH + 6) continue; for (const [x, w] of [[-2, o.x - GAP / 2 + 2], [o.x + GAP / 2, FW]]) { box(c, x, y - 2, w, 5, 1.5, '#4b3a55'); box(c, x, y - 2.6, w, 1.8, 0.9, '#f3f6fa'); } }
          const top = Y(s.goal); if (top > -12) { box(c, 14, top + 4, 42, 60, 3, '#e9eff6'); line(c, FW / 2 + 8, top + 4, FW / 2 + 8, top - 9, 0.9, INK); poly(c, [[FW / 2 + 8, top - 9], [FW / 2 + 18, top - 6 + sin(s.t / 150)], [FW / 2 + 8, top - 3]], '#e2473a'); }
          for (const o of stones) { const y = Y(o.y); if (y < 2) poly(c, [[o.x, 5], [o.x - 2.4, 1], [o.x + 2.4, 1]], '#ffd23e'); circle(c, o.x, y, o.r, '#6d6072'); circle(c, o.x + cos(o.a) * o.r * 0.4, y + sin(o.a) * o.r * 0.4, o.r * 0.35, '#8d8094'); }
          c.save(); c.translate(b.x, Y(b.y)); if (s.t < b.hurt) c.rotate(sin(s.t / 50) * 0.3); const w = sin(b.step * 1.6) * 1.8; for (const d of [-1, 1]) line(c, 0, -1, d * 3.6, -4 + d * w, 1.2, '#4c4a55'); drawEmil(c, 0, 4.4, 0.115, b.step * 2, s.t < b.hurt); c.restore();
        } };
    },
    bot(s, g, r, q) {
      if (r === 0) { const k = s.in[0]; k.hold = true; k.swipe += g.RATE * [0.75, 0.85, 0.95, 1.05][s.lv[0]] * q; return; }
      think(s, 1, LAG[s.lv[1]], () => { const { b } = g, o = g.ledges.find((l) => l.y > b.y - 3), st = g.stones.find((k) => k.y > b.y && k.y - b.y < 26 && abs(k.x - b.x) < k.r + 5); let to = o ? o.x : FW / 2; if (st && !(o && o.y - b.y < 6)) to = b.x + (b.x < st.x ? -9 : 9); s.in[1].dir = abs(to - b.x) < 2.5 ? 0 : sign(to - b.x); });
      if (s.in[1].dir) { const o = g.ledges.find((l) => l.y > g.b.y - 3); if (o && abs(o.x - g.b.x) < 1.2 && !g.stones.some((k) => k.y > g.b.y && k.y - g.b.y < 26)) s.in[1].dir = 0; }
    } },

  { id: 'floss', name: 'Wildwasser', how: 'Paddelt das Boot durch die Felsen bis ins Ziel!', secs: [60, 55, 55, 55], goal: [250, 330, 400, 460], count: (s) => `${floor(s.score)} von ${s.goal} m`,
    roles: [{ name: 'Linkes Paddel', ctrl: 'knopf', how: 'Tippen paddelt links, dann dreht das Boot nach rechts. Paddelt ihr beide, fährt es geradeaus.' }, { name: 'Rechtes Paddel', ctrl: 'knopf', how: 'Tippen paddelt rechts, dann dreht das Boot nach links. Paddelt ihr beide, fährt es geradeaus.' }],
    make(s) {
      const b = { x: FW / 2, y: 0, v: 4, a: 0, w: 0, hit: 0, pad: [-1e9, -1e9] }, rocks = [], GAP = [30, 25, 21, 18][s.low]; let mid = FW / 2;
      for (let y = 34; y < s.goal - 10; y += [34, 31, 28, 26][s.low]) { mid = clamp(mid + rnd(-1, 1) * [14, 20, 24, 27][s.low], GAP / 2 + 8, FW - GAP / 2 - 8); for (const d of [-1, 1]) { const x = mid + d * (GAP / 2 + 5); if (x > 6 && x < FW - 6) rocks.push({ x, y: y + rnd(-3, 3), r: rnd(4, 5.4) }); } rocks.push({ gate: true, x: mid, y, r: 0 }); }
      const Y = (y) => FH * 0.74 - (y - b.y), bank = (y) => 5 + sin(y / 17) * 2.5;
      return { b, rocks, GAP,
        step(q) {
          for (const r of [0, 1]) { const k = s.in[r]; if (k.taps) { const n = min(k.taps, 2); k.taps = 0; b.v += 4.2 * n; b.w += (r ? -1 : 1) * 0.75 * n; b.pad[r] = s.t; s.tone(r ? 330 : 290); } }
          b.v += (4 - b.v) * min(1, 0.9 * q); b.v = min(b.v, 17); b.w *= exp(-q / 0.28); b.a = clamp(b.a + b.w * q * 2.4, -1.15, 1.15); b.a *= exp(-q / 2.6); b.x += sin(b.a) * b.v * 1.5 * q; b.y += cos(b.a) * b.v * q;
          const e = bank(b.y) + 3; if (b.x < e || b.x > FW - e) { b.x = clamp(b.x, e, FW - e); b.a *= 0.6; b.v *= 0.97; }
          for (const o of rocks) if (!o.gate) { const dx = b.x - o.x, dy = b.y - o.y, d = hypot(dx, dy) || 0.1, over = o.r + 3 - d; if (over > 0) { b.x += (dx / d) * over; b.y += (dy / d) * over; if (s.t > b.hit) { b.hit = s.t + 900; b.v = 1; b.a = clamp(-b.a * 0.4 + sign(dx) * 0.35, -1, 1); b.y = max(0, b.y - 4); s.bad(b.x, Y(b.y) - 6, 'Rums!'); s.burst(b.x, Y(b.y), '#fff'); } } }
          s.score = b.y; if (b.y >= s.goal) { s.score = s.goal; s.tone(990); s.win('Ziel erreicht!'); }
        },
        draw(c) {
          c.fillStyle = '#2f9ec4'; c.fillRect(0, 0, FW, FH); for (let i = 0; i < 16; i++) { const y = ((i * 19.7 + b.y + s.t / 200) % 66) - 3; line(c, (i * 31) % 60 + 5, y, ((i * 31) % 60) + 9 + (i % 3) * 2, y, 0.5, 'rgba(255,255,255,.35)'); }
          for (const d of [0, 1]) { const pts = [[d ? FW + 2 : -2, -4]]; for (let y = -4; y <= FH + 4; y += 4) { const w = bank(b.y + FH * 0.74 - y); pts.push([d ? FW - w : w, y]); } pts.push([d ? FW + 2 : -2, FH + 4]); poly(c, pts, '#4f9a4a'); }
          const top = Y(s.goal); if (top > -8) for (let i = 0; i < 14; i++) for (const j of [0, 1]) { c.fillStyle = (i + j) % 2 ? '#fff' : INK; c.fillRect(i * 5, top + j * 2.5, 5, 2.5); }
          for (const o of rocks) { const y = Y(o.y); if (o.gate || y < -8 || y > FH + 8) continue; oval(c, o.x, y + 1.4, o.r * 1.25, o.r, 'rgba(255,255,255,.55)'); circle(c, o.x, y, o.r, '#6d6072'); circle(c, o.x - o.r * 0.3, y - o.r * 0.3, o.r * 0.45, '#8d8094'); }
          c.save(); c.translate(b.x, Y(b.y)); c.rotate(b.a + (s.t < b.hit ? sin(s.t / 40) * 0.15 : 0)); oval(c, 0, 0.8, 3.7, 6.6, 'rgba(0,40,60,.3)'); poly(c, [[0, -7], [3.2, -2.5], [3.2, 4.5], [1.8, 6], [-1.8, 6], [-3.2, 4.5], [-3.2, -2.5]], '#e2473a'); poly(c, [[0, -5], [2, -2], [2, 4.4], [-2, 4.4], [-2, -2]], '#8f1f16');
          for (const r of [0, 1]) { const d = r ? 1 : -1, p = clamp((s.t - b.pad[r]) / 260, 0, 1), y = -3 + p * 6; line(c, d * 1.5, 0, d * 7, y, 0.8, '#e5bd7d'); oval(c, d * 7.4, y, 1.5, 2.3, '#fff'); oval(c, d * 7.4, y, 1.1, 1.9, s.own[r]); } drawEmil(c, 0, 3.4, 0.07); c.restore();
        } };
    },
    bot(s, g, r) {
      const { b } = g, o = g.rocks.find((k) => k.gate && k.y > b.y + 2), tx = o ? o.x : FW / 2, dy = max(9, (o?.y ?? b.y + 30) - b.y), want = clamp(atan2(tx - b.x, dy * 1.4) * 1.25, -0.9, 0.9), err = want - b.a - b.w * 0.25;
      think(s, r, [330, 270, 220, 185][s.lv[r]], () => { const my = r ? -err : err; if (my > 0.1 || (abs(err) <= 0.1 && b.v < 13)) s.in[r].taps++; });
    } },

  { id: 'waage', name: 'Kugelbalken', how: 'Hebt die Kugel zusammen ins leuchtende Loch. Alle anderen Löcher sind Fallen!', secs: [85, 80, 80, 80], goal: [2, 2, 3, 4],
    roles: [{ name: 'Linkes Ende', ctrl: 'ud', how: 'Halte hoch oder runter und bewege das linke Ende des Balkens.' }, { name: 'Rechtes Ende', ctrl: 'ud', how: 'Halte hoch oder runter und bewege das rechte Ende des Balkens.' }],
    make(s) {
      const X0 = 5, X1 = 65, HR = [4.4, 3.9, 3.6, 3.4][s.low], R = 2, e = [54, 54], b = { x: FW / 2, v: 0 }; let holes = [], goal = 0, fall = 0, dead = null;
      const lay = () => { holes = []; const n = [3, 4, 6, 8][s.low]; for (let k = 0; k < 400 && holes.length < n; k++) { const h = { x: rnd(10, 60), y: rnd(9, 42) }; if (holes.every((o) => hypot(o.x - h.x, o.y - h.y) > HR * 2 + 7)) holes.push(h); } const up = holes.map((h, i) => [h.y, i]).sort((p, q) => p[0] - q[0]); goal = up[floor(random() * min(3, up.length))][1]; }, home = () => { e[0] = e[1] = 54; b.x = FW / 2; b.v = 0; }; lay();
      const at = (x) => e[0] + ((e[1] - e[0]) * (x - X0)) / (X1 - X0);
      return { b, e, at, HR, get holes() { return holes; }, get goal() { return goal; }, get fall() { return fall; },
        step(q) {
          if (fall) { if (s.t > fall) { fall = 0; if (dead === goal) lay(); home(); } return; }
          for (const r of [0, 1]) { const to = clamp(e[r] + s.in[r].dir * [11, 13, 14, 15][s.lv[r]] * q, 5, 55); if (abs(to - e[1 - r]) <= 15 || abs(to - e[1 - r]) < abs(e[r] - e[1 - r])) e[r] = to; }
          const tilt = (e[1] - e[0]) / (X1 - X0); b.v += tilt * [75, 85, 95, 105][s.low] * q; b.v *= 1 - 0.75 * q; b.x += b.v * q; if (b.x < X0 + R || b.x > X1 - R) { b.x = clamp(b.x, X0 + R, X1 - R); b.v *= -0.35; }
          const y = at(b.x) - R - 0.6, i = holes.findIndex((h, n) => hypot(h.x - b.x, h.y - y) < HR * (n === goal ? 0.95 : 0.55)); if (i >= 0) { dead = i; b.x = holes[i].x; fall = s.t + 900; if (i === goal) { s.burst(holes[i].x, holes[i].y, '#ffd23e', 18); s.add(holes[i].x, holes[i].y, 'Drin!'); } else s.bad(holes[i].x, holes[i].y, 'Falsches Loch!'); }
        },
        draw(c) {
          c.fillStyle = '#7a4a20'; c.fillRect(0, 0, FW, FH); box(c, 2, 2, FW - 4, FH - 4, 2, '#e5bd7d'); for (let k = 1; k < 8; k++) line(c, 2, k * 7.5, FW - 2, k * 7.5 + sin(k * 3) * 0.7, 0.25, 'rgba(120,70,20,.22)');
          holes.forEach((h, i) => { if (i === goal) { c.globalAlpha = 0.5 + 0.3 * sin(s.t / 180); circle(c, h.x, h.y, HR * 1.7, '#ffd23e'); c.globalAlpha = 1; circle(c, h.x, h.y, HR * 1.2, '#37b24d'); } else circle(c, h.x, h.y, HR * 1.12, '#b88847'); circle(c, h.x, h.y, HR, INK); });
          line(c, X0, e[0] + 0.8, X1, e[1] + 0.8, 1.9, 'rgba(60,30,5,.35)'); line(c, X0, e[0], X1, e[1], 1.7, '#8f9aa6'); line(c, X0, e[0] - 0.4, X1, e[1] - 0.4, 0.5, '#fff'); for (const [x, y, f] of [[X0, e[0], s.own[0]], [X1, e[1], s.own[1]]]) { line(c, x, 3, x, FH - 3, 0.6, 'rgba(60,30,5,.4)'); circle(c, x, y, 2.4, f); circle(c, x, y, 1, '#fff'); }
          const h = holes[dead], q = fall ? max(0, 1 - (900 - (fall - s.t)) / 350) : 1, x = b.x, y = fall ? h.y : at(b.x) - R - 0.6; if (q > 0) { circle(c, x, y, R * q, '#c9d3de'); circle(c, x - 0.6 * q, y - 0.7 * q, 0.6 * q, '#fff'); }
        } };
    },
    bot(s, g, r) {
      think(s, r, [200, 160, 130, 110][s.lv[r]], () => {
        const { b, e, holes, HR } = g, h = holes[g.goal], y = g.at(b.x) - 2.6, N = 5, block = (x, v) => holes.some((o, i) => i !== g.goal && hypot(o.x - x, o.y - v) < HR + 2.6);
        // kurzer Weg über ein Raster an den Fallen vorbei
        const key = (i, j) => j * 13 + i, sx = clamp(Math.round((b.x - 5) / N), 0, 12), sy = clamp(Math.round(y / N), 0, 11), gx = clamp(Math.round((h.x - 5) / N), 0, 12), gy = clamp(Math.round(h.y / N), 0, 11), from = { [key(gx, gy)]: -1 }, q = [[gx, gy]];
        for (const [i, j] of q) { if (i === sx && j === sy) break; for (const [u, v] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) { const m = i + u, n = j + v; if (m < 0 || n < 0 || m > 12 || n > 11 || from[key(m, n)] !== undefined || (block(m * N + 5, n * N) && !(m === sx && n === sy))) continue; from[key(m, n)] = [i, j]; q.push([m, n]); } }
        let w = from[key(sx, sy)]; const near = hypot(h.x - b.x, h.y - y) < 8 || !w || w === -1, tx = near ? h.x : w[0] * N + 5, ty = near ? h.y : w[1] * N, tilt = clamp((tx - b.x) * 0.5 - b.v * 0.75, -9, 9), lift = abs(tx - b.x) > 3.2 && !near ? y : ty, goal = lift + 2.6 + (r ? 1 : -1) * tilt * (r ? (65 - b.x) / 60 : (b.x - 5) / 60) * 1; s.in[r].dir = abs(goal - e[r]) < 0.7 ? 0 : sign(goal - e[r]);
      });
    } },

  { id: 'geister', name: 'Geisterlicht', how: 'Findet die Geister im Dunkeln und fangt sie. Die Kätzchen bitte nicht!', secs: [55, 52, 50, 48], goal: [10, 14, 18, 22],
    roles: [{ name: 'Lampe', ctrl: 'zug', how: 'Zieh den Schieber und leuchte die Geister an. Ihre Augen blitzen im Dunkeln.' }, { name: 'Netz', ctrl: 'knopf', how: 'Tippe, wenn ein Geist im Licht ist. Ist ein Kätzchen im Licht, warte!' }],
    make(s) {
      const [A, B] = s.lv, W = [10, 8.5, 7.5, 6.5][A], list = [], net = { at: -1e9, ready: 0, hit: false }; let x = FW / 2, next = 0, still = 0;
      const spawn = () => { const cat = random() < [0.15, 0.22, 0.3, 0.34][B] && list.some((o) => !o.cat); let u = rnd(8, 62); for (let k = 0; k < 20 && abs(u - x) < W + 5; k++) u = rnd(8, 62); list.push({ cat, x: u, y: rnd(14, 48), v: rnd(3, [6, 9, 12, 15][A]) * pick([-1, 1]), p: rnd(0, TAU), born: s.t, life: cat ? 7000 : 13000 }); };
      // Vor einer stehenden Lampe drehen Geister um, sie muss also wirklich suchen
      return { list, net, W, get x() { return x; },
        step(q) {
          const go = (6 + s.in[0].x * (FW - 12) - x) * min(1, 14 * q); x += go; still = abs(go) > 0.05 ? 0 : still + q; if (s.t > next && list.length < 4) { next = s.t + [1300, 1100, 950, 800][s.low]; spawn(); }
          for (let i = list.length; i--;) { const o = list[i], lit = abs(o.x - x) < W; if (still > 0.4 && !o.cat && !lit && abs(o.x - x) < W + 3 && sign(o.v) === sign(x - o.x)) o.v *= -1; o.x += o.v * q * (lit && !o.cat ? 0.35 : 1); if (o.x < 6 || o.x > FW - 6) { o.x = clamp(o.x, 6, FW - 6); o.v *= -1; } if (s.t - o.born > o.life) list.splice(i, 1); }
          const k = s.in[1]; if (k.taps) { k.taps = 0; if (s.t > net.ready) { net.at = s.t; net.ready = s.t + [350, 450, 550, 600][B]; const got = list.filter((o) => abs(o.x - x) < W); if (!got.length) s.tone(220); else if (got.some((o) => o.cat)) { const o = got.find((v) => v.cat); if (B) s.score = max(0, s.score - 1); s.bad(o.x, o.y, B ? 'Miau! −1' : 'Miau!'); net.ready = s.t + 1000; list.splice(list.indexOf(o), 1); } else for (const o of got) { s.burst(o.x, o.y, '#bfe9ff', 14); s.add(o.x, o.y); list.splice(list.indexOf(o), 1); } } }
        },
        draw(c) {
          c.fillStyle = '#120d24'; c.fillRect(0, 0, FW, FH); c.fillStyle = '#1d1636'; for (const [u, v, w, h] of [[4, 34, 14, 22], [24, 40, 20, 16], [50, 30, 14, 26]]) c.fillRect(u, v, w, h); box(c, 30, 8, 11, 14, 5, '#2b2350'); circle(c, 37, 13, 2.2, '#e9e4c8'); c.fillStyle = '#0c0819'; c.fillRect(0, 55, FW, 5);
          const body = (o) => { const y = o.y + sin(s.t / 350 + o.p) * 2; c.save(); c.translate(o.x, y); if (o.cat) { oval(c, 0, 2, 4, 3.2, '#e08b3a'); circle(c, 0, -2, 3, '#f0a050'); for (const d of [-1, 1]) { poly(c, [[d * 2.7, -5.8], [d * 0.6, -4.4], [d * 2.8, -2.6]], '#f0a050'); circle(c, d * 1.1, -2.2, 0.5, INK); line(c, d * 1, -1, d * 3.6, -0.7, 0.2, '#fff'); } } else { c.fillStyle = '#e9f6ff'; c.beginPath(); c.arc(0, -1, 4, PI, 0); c.lineTo(4, 5); for (let i = 0; i < 4; i++) c.quadraticCurveTo(3 - i * 2, 3 + (i % 2) * 3, 2 - i * 2, 5); c.closePath(); c.fill(); for (const d of [-1, 1]) oval(c, d * 1.4, -1, 0.8, 1.1, INK); oval(c, 0, 1.6, 0.8, 0.9, INK); } c.restore(); };
          c.save(); c.beginPath(); c.moveTo(x - 2, FH); c.lineTo(x - W, 0); c.lineTo(x + W, 0); c.lineTo(x + 2, FH); c.rect(x - W, 0, W * 2, FH); c.fillStyle = 'rgba(255,236,150,.32)'; c.beginPath(); c.roundRect(x - W, -4, W * 2, FH + 4, 4); c.fill(); c.clip(); list.forEach(body); c.restore();
          for (const o of list) if (abs(o.x - x) >= W && sin(s.t / 260 + o.p * 5) > -0.2) { const y = o.y + sin(s.t / 350 + o.p) * 2 - (o.cat ? 2.2 : 1); for (const d of [-1, 1]) circle(c, o.x + d * 1.3, y, 0.6, o.cat ? '#ffb14a' : '#9fe0ff'); }
          const n = (s.t - net.at) / 260; if (n < 1) { c.globalAlpha = 1 - n; c.strokeStyle = '#fff'; c.lineWidth = 0.6; for (let i = -2; i <= 2; i++) { line(c, x + (i * W) / 2.4, 2, x + (i * W) / 2.4, FH - 4, 0.5, '#fff'); line(c, x - W, FH / 2 + i * 11, x + W, FH / 2 + i * 11, 0.5, '#fff'); } c.globalAlpha = 1; }
        } };
    },
    bot(s, g, r, q) {
      const { list, x, W, net } = g;
      if (r === 0) { const m = s.mem[0]; think(s, 0, LAG[s.lv[0]] * 1.6, () => { const clean = list.filter((o) => !o.cat && !list.some((k) => k.cat && abs(k.x - o.x) < W + 1.5)), o = (clean.length ? clean : list.filter((k) => !k.cat)).sort((u, v) => abs(u.x - x) - abs(v.x - x))[0]; m.o = o; }); if (m.o && list.includes(m.o)) { const to = clamp((m.o.x - 6) / (FW - 12), 0, 1); s.in[0].x += clamp(to - s.in[0].x, -1.3 * q, 1.3 * q); } return; }
      think(s, 1, LAG[s.lv[1]], () => { const got = list.filter((o) => abs(o.x - x) < W); if (got.length && !got.some((o) => o.cat) && s.t > net.ready) s.in[1].taps++; });
    } },

  { id: 'kran', name: 'Turmbau', how: 'Baut mit dem Kran einen hohen Turm. Die Kiste schaukelt am Seil!', secs: [70, 65, 62, 60], goal: [6, 9, 11, 13],
    roles: [{ name: 'Kran', ctrl: 'lr', how: 'Halte links oder rechts und fahr die Kiste über den Turm.' }, { name: 'Loslassen', ctrl: 'knopf', how: 'Tippe, wenn die Kiste genau über dem Turm schaukelt.' }],
    make(s) {
      const [A, B] = s.lv, BW = [17, 15, 13, 12][s.low], BH = 7, tower = [], SW = [4, 6, 7.5, 9][B], F = ['#e2473a', '#1d5fbf', '#ffd23e', '#37b24d', '#8e6cff', '#ff8c1a']; let tx = 12, tv = 0, box1 = null, ready = 0, cam = 0, base = rnd(26, 44), col = 0, swing = 0;
      const topY = () => FH - 6 - tower.length * BH, hang = () => { const a = sin(s.t / [900, 760, 650, 560][B]) * SW + swing; return { x: tx + a, y: 17 + cam, a }; }, aim = () => (tower.length ? tower[tower.length - 1].x : base);
      return { hang, aim, BW, SW, get tx() { return tx; }, get tv() { return tv; }, get free() { return !box1 && s.t > ready; }, get drop() { return (topY() - BH - (17 + cam)) || 0; },
        step(q) {
          tv += (s.in[0].dir * [17, 20, 23, 25][A] - tv) * min(1, 4 * q); swing += (-tv * 0.12 - swing) * min(1, 3 * q); tx = clamp(tx + tv * q, 8, FW - 8); cam += (min(0, topY() - 38) - cam) * min(1, 3 * q);
          const k = s.in[1]; if (k.taps) { k.taps = 0; if (!box1 && s.t > ready) { const h = hang(); box1 = { x: h.x, y: h.y, v: 0, f: F[col % F.length], a: 0 }; s.tone(420); } }
          if (box1) { const o = box1; o.v += 130 * q; o.y += o.v * q; if (o.out) { o.x += o.out * 16 * q; o.a += o.out * 4 * q; if (o.y > FH + 12 + cam + 20) { box1 = null; ready = s.t + 250; } return; }
            const y = topY() - BH / 2; if (o.y >= y) { const d = o.x - aim(), room = tower.length ? BW * 0.62 : BW * 0.7; if (abs(d) < room) { o.y = y; tower.push({ x: o.x, f: o.f }); const close = abs(d) < BW * 0.12; s.burst(o.x, y + BH / 2 - cam, '#fff', close ? 16 : 6); box1 = null; col++; ready = s.t + 350; s.add(o.x, y - cam - 4, close ? 'Perfekt!' : '+1'); } else { o.out = sign(d); o.v = 10; s.bad(o.x, y - cam - 4, 'Daneben!'); } } }
        },
        draw(c) {
          c.fillStyle = '#8fd0ee'; c.fillRect(0, 0, FW, FH); for (let i = 0; i < 4; i++) oval(c, (i * 23 + 9) % FW, 12 + ((i * 17) % 26) - cam * 0.3, 8, 2.6, 'rgba(255,255,255,.7)'); c.save(); c.translate(0, -cam);
          c.fillStyle = '#5a9a4a'; c.fillRect(0, FH - 6, FW, 80); box(c, base - BW * 0.7, FH - 6.8, BW * 1.4, 2, 0.6, '#8f9aa6'); const crate = (x, y, f, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); box(c, -BW / 2, -BH / 2, BW, BH, 0.8, INK); box(c, -BW / 2 + 0.5, -BH / 2 + 0.5, BW - 1, BH - 1, 0.6, f); line(c, -BW / 2 + 1.4, -BH / 2 + 1.6, BW / 2 - 1.4, BH / 2 - 1.6, 0.6, 'rgba(255,255,255,.55)'); c.restore(); };
          tower.forEach((o, i) => crate(o.x, FH - 6 - i * BH - BH / 2, o.f)); const g = aim(), y = topY(); c.setLineDash([1.2, 1.2]); for (const d of [-1, 1]) line(c, g + (d * BW) / 2, y - 1, g + (d * BW) / 2, y - 5, 0.4, 'rgba(27,20,32,.5)'); c.setLineDash([]); if (box1) crate(box1.x, box1.y, box1.f, box1.a); c.restore();
          c.fillStyle = '#ffd23e'; c.fillRect(0, 2, FW, 2.6); for (let i = 0; i < 14; i++) line(c, i * 5, 4.6, i * 5 + 5, 2, 0.4, '#a86c08'); box(c, tx - 4, 1.4, 8, 4.2, 1, INK); const h = hang(); line(c, tx, 5, h.x, h.y - cam - BH / 2, 0.5, INK); if (!box1) crate(h.x, h.y - cam, F[col % F.length], h.a * 0.02);
        } };
    },
    bot(s, g, r) {
      if (r === 0) return think(s, 0, LAG[s.lv[0]] * 0.8, () => { const d = g.aim() - g.tx - g.tv * 0.3; s.in[0].dir = abs(d) < 1.6 ? 0 : sign(d); });
      think(s, 1, [90, 70, 55, 45][s.lv[1]], (m) => { const x = g.hang().x + (random() - 0.5) * [6, 5, 4, 3.5][s.lv[1]]; if (g.free && abs(x - g.aim()) < g.BW * 0.24 && abs(g.tv) < 8 && s.t > (m.wait ?? 0)) { s.in[1].taps++; m.wait = s.t + 700; } });
    } },
].map((g) => ({ ...g, koop: true }));
