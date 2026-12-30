// Ablauf aller Minispiele. Drei Arten:
// allein: eine Arena auf dem ganzen Bildschirm.
// Duell mit zwei Arenen: Der Bildschirm wird quer zur langen Seite geteilt, jede Hälfte hat ihre eigene Stufe und Drehung.
// Gemeinsames Feld (shared): beide spielen auf einer Fläche, allein geht es gegen Emil.
// Koop (koop): zwei Aufgaben, ein Ziel, siehe koop.js. roles sagt, wer welche Aufgabe hat. Allein übernimmt Emil die andere.
import { COLORS } from './bank.js';
import { TAU, abs, min, max, box, NEON, sharpness, tooSoon } from './draw.js';
import { CALM } from './games.js';
import { STIMME } from './stimmspiele.js';
import { NEIGUNG } from './neigungsspiele.js';
import { AUSBRUCH } from './ausbruch.js';
import { ARCADE } from './arcade.js';
import { MODERN as M1 } from './modern.js';
import { MODERN2 } from './modern2.js';
import { MODERN3 } from './modern3.js';
import { PHYSIK } from './physikspiele.js';
import { KOOP, koopView } from './koop.js';
import { OLYMPIA } from './olympia.js';

export const LEVELS = ['sehr leicht', 'leicht', 'mittel', 'knifflig'];
export const levelOf = (age) => (age <= 5 ? 0 : age <= 8 ? 1 : age <= 13 ? 2 : 3);
const MODERN = [...MODERN3, ...MODERN2, ...M1];
export const GAMES = [...CALM, ...ARCADE, ...MODERN, ...PHYSIK, AUSBRUCH, ...STIMME, ...NEIGUNG];
export { CALM, ARCADE, MODERN, PHYSIK, AUSBRUCH, STIMME, NEIGUNG, KOOP, OLYMPIA };
export const wide = () => innerWidth > innerHeight;
const secsOf = (g, l) => (Array.isArray(g.secs) ? g.secs[l] : g.secs);

const label = (c, s, x, y, size, f, fit) => { c.font = `800 ${size}px Rubik, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y, fit); };

// players: ein Spieler oder zwei (der erste sitzt oben oder links). rots: Drehung je Spieler in Vierteldrehungen.
// Ergebnis: allein und im Koop { win, score }, im Duell { winner: 0, 1 oder -1 }
export function play(root, game, players, { rots = players.length === 2 ? [2, 0] : [0], tone = () => {}, ease = 1, haste = 1, rush = 1, mic = null, tilt = null, open = false, probe = false, roles = [0, 1], bots = [], face, stop = {} } = {}) { // stop: { paused, gone } hält das Spiel an oder bricht es ab
  return new Promise((resolve) => {
    const cv = document.createElement('canvas'); cv.className = 'stage'; root.append(cv);
    const c = cv.getContext('2d'), duel = players.length === 2, lvs = players.map((p) => levelOf(p.age)), TIME = max(...lvs.map((l) => secsOf(game, l))) * 1000 * haste;
    const LIMIT = TIME * (probe ? 0.5 : 1); // Proberunde: gleiches Spiel, halb so lang
    const me = { W: 0, H: 0, t: -3000, end: null, tone, c, game, duel, lvs, players, rots, TIME, LIMIT, probe, ease, rush, mic, tilt, open, roles, bots, face, finish(e) { if (!me.end) { me.end = { at: me.t, ...e }; tone(e.win === false ? 150 : 880); } } };
    const view = game.koop ? koopView(me) : game.shared ? sharedView(me) : splitView(me);
    let last = 0, raf, beat = 4;
    const leave = () => { cancelAnimationFrame(raf); for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, up); removeEventListener('resize', fit); cv.remove(); };
    const fit = () => { me.W = cv.clientWidth; me.H = cv.clientHeight; const q = sharpness(me.W, me.H); me.q = q; cv.width = me.W * q; cv.height = me.H * q; view.fit(); };
    fit(); view.begin();
    const held = new Map(), live = () => me.t >= 0 && !me.end;
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = (e) => { e.preventDefault(); const [x, y] = at(e), who = view.who(x, y); held.set(e.pointerId, who); if (live()) view.send('down', who, x, y, e.pointerId); };
    const move = (e) => { const who = held.get(e.pointerId); if (who !== undefined && live()) view.send('move', who, ...at(e), e.pointerId); };
    const up = (e) => { const who = held.get(e.pointerId); held.delete(e.pointerId); if (who !== undefined && live()) view.send('up', who, ...at(e), e.pointerId); };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
    addEventListener('resize', fit);
    const frame = (now) => {
      if (tooSoon(now, last)) { raf = requestAnimationFrame(frame); return; }
      if (stop.gone) { leave(); return resolve(null); }
      let dt = stop.paused ? 0 : min(50, last ? now - last : 16); last = now;
      if (me.t < 0) { me.t += dt; const n = Math.ceil(-me.t / 1000); if (n < beat) { beat = n; tone(440); } } else {
        if (!me.end) dt *= rush; // Stufe Unmöglich: Das ganze Spiel läuft schneller, schnelle Bälle brauchen trotzdem kleine Schritte
        for (; dt > 0; dt -= 17) { const d = min(17, dt); me.t += d; if (live()) view.step(d); }
        if (me.t >= LIMIT && !me.end) { if (probe) me.finish({ probe, winner: -1, s: 'Probe vorbei!' }); else view.timeUp(); }
      }
      c.setTransform(me.q, 0, 0, me.q, 0, 0); view.draw();
      if (me.end && me.t - me.end.at > 1900) {
        leave(); return resolve(duel && !game.koop ? { winner: me.end.winner } : { win: me.end.win, place: me.end.place, score: view.score() });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}

function splitView(me) {
  const { c, game, duel, lvs, tone, TIME, LIMIT } = me;
  const arenas = me.players.map((p, i) => {
    const a = { c, mic: me.mic, tilt: me.tilt, lv: lvs[i], p, rush: me.rush, t: 0, score: 0, fx: [], tone, rot: me.rots[i] || 0, neon: NEON[p.color], goal: duel ? Math.ceil((game.goal[lvs[i]] * TIME) / (secsOf(game, lvs[i]) * 1000)) : Math.ceil(game.goal[lvs[i]] * me.ease) };
    if (me.open) a.goal = 1e9; // Stimmduell nacheinander: so viele Punkte wie möglich
    const pop = (x, y, s, f) => { a.fx.push({ x, y, s, f, at: me.t }); };
    a.text = (s, x, y, size, f = '#fff') => label(c, s, x, y, size, f, a.w * 0.94);
    a.add = (n, x, y, quiet) => {
      if (n < 0 && (a.lv === 0 || !a.score)) pop(x, y, 'Hoppla', '#ffd23e'); else { n = max(n, -a.score); a.score += n; pop(x, y, n < 0 ? `−${-n}` : `+${n}`, n < 0 ? '#ffd23e' : '#fff'); }
      if (n < 0) tone(180); else if (!quiet) tone(660 + min(a.score, 12) * 30);
      // Ruhige Spiele: wer zuerst am eigenen Ziel ist. Arcade (most): wer am Ende mehr hat.
      if (a.score >= a.goal) { if (!duel) a.win(); else if (!game.most) me.finish({ winner: i }); }
    };
    a.ok = (x, y, quiet) => a.add(1, x, y, quiet);
    a.bad = (x, y, s) => { if (a.lv > 0 && a.score > 0) { a.score--; pop(x, y, s || '−1', '#ffd23e'); } else pop(x, y, s || 'Hoppla', '#ffd23e'); tone(180); };
    a.say = (s) => pop(a.w / 2, a.h * 0.3, s, '#fff');
    a.win = (s = 'Geschafft!') => me.finish({ win: true, s }); a.lose = (s = 'Schade!') => me.finish({ win: false, s });
    a.place = (n) => me.finish({ win: n === 1, place: n, s: n === 1 ? 'Gold!' : `${n}. Platz` }); // Olympia
    return a;
  });
  const share = (i) => arenas[i].score / (game.most ? 1 : arenas[i].goal);
  const local = (a, x, y) => { const dx = x - a.cx, dy = y - a.cy, [lx, ly] = [[dx, dy], [dy, -dx], [-dx, -dy], [-dy, dx]][a.rot]; return { x: (lx + a.pw / 2) / a.k, y: (ly + a.ph / 2) / a.k }; };
  return {
    fit() {
      const { W, H } = me, side = duel && W > H, n = duel ? 2 : 1, rw = side ? W / n : W, rh = side ? H : H / n;
      arenas.forEach((a, i) => {
        a.cx = side ? rw * (i + 0.5) : W / 2; a.cy = side ? H / 2 : rh * (i + 0.5); [a.pw, a.ph] = a.rot % 2 ? [rh, rw] : [rw, rh]; Object.assign(a, { rw, rh });
        // unit: Das Spiel rechnet in Hundertsteln der kurzen Seite statt in Pixeln.
        const u = min(a.pw, a.ph) / 100; a.k = game.unit ? u : 1; a.w = a.pw / a.k; a.h = a.ph / a.k; a.u = u / a.k; a.size = max(18 / a.k, a.u * 5.5); a.top = a.size * 1.9 + a.u * 1.4;
      });
    },
    begin() { for (const a of arenas) a.g = game.make(a); },
    who: (x, y) => (duel ? (me.W > me.H ? +(x >= me.W / 2) : +(y >= me.H / 2)) : 0),
    send(kind, i, x, y, id) { const a = arenas[i]; a.g[kind]?.({ ...local(a, x, y), id }); },
    step(d) { for (const a of arenas) { a.t = me.t; a.g.step?.(d); } },
    timeUp() { if (game.olympia) return arenas[0].place(arenas[0].score || 4); me.finish(duel ? { winner: abs(share(0) - share(1)) < 0.02 ? -1 : share(0) > share(1) ? 0 : 1 } : me.open ? { win: true, s: `${arenas[0].score} Punkte!` } : { win: false, s: 'Zeit ist um!' }); },
    score: () => arenas[0].score,
    draw() {
      for (const a of arenas) {
        a.fx = a.fx.filter((f) => me.t - f.at < 800);
        c.save(); c.beginPath(); c.rect(a.cx - a.rw / 2, a.cy - a.rh / 2, a.rw, a.rh); c.clip();
        c.translate(a.cx, a.cy); c.rotate((a.rot * TAU) / 4); c.translate(-a.pw / 2, -a.ph / 2); c.scale(a.k, a.k); c.save(); a.g.draw(); c.restore();
        for (const f of a.fx) { const q = (me.t - f.at) / 800, x = min(a.w * 0.85, max(a.w * 0.15, f.x)), y = max(a.h * 0.16, f.y - q * a.u * 14); c.globalAlpha = max(0, 1 - q); c.lineJoin = 'round'; c.font = `800 ${a.u * 8}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#1b1420'; c.lineWidth = a.u * 2; c.strokeText(f.s, x, y); a.text(f.s, x, y, a.u * 8, f.f); c.globalAlpha = 1; }
        const col = COLORS[a.p.color], h = a.size * 1.9, left = max(0, 1 - max(0, me.t) / LIMIT); box(c, 0, 0, a.w, h, 0, col.bg);
        a.text(`${a.p.name}: ${game.count ? game.count(a) : a.score}${game.count || (duel && game.most) || me.open ? '' : ` von ${a.goal}`}`, a.w / 2, a.size, a.size, col.ink);
        c.fillStyle = '#1b1420'; c.fillRect(0, h, a.w, a.u * 1.4); c.fillStyle = '#ffd23e'; c.fillRect((a.w * (1 - left)) / 2, h, a.w * left, a.u * 1.4);
        if (me.t < 0 || me.end) { c.fillStyle = 'rgba(27,20,32,.6)'; c.fillRect(0, a.top, a.w, a.h); const e = me.end; a.text(e ? (duel && !e.probe ? (e.winner < 0 ? 'Gleichstand!' : arenas[e.winner] === a ? 'Gewonnen!' : 'Knapp daneben') : e.s) : String(Math.ceil(-me.t / 1000)), a.w / 2, a.h * 0.55, a.u * (e ? 13 : 28)); if (me.probe && !e) a.text('Proberunde', a.w / 2, a.h * 0.55 + a.u * 21, a.u * 8, '#ffd23e'); }
        c.restore();
      }
      if (duel) { c.fillStyle = '#1b1420'; if (me.W > me.H) c.fillRect(me.W / 2 - 2, 0, 4, me.H); else c.fillRect(0, me.H / 2 - 2, me.W, 4); }
    },
  };
}

// Gemeinsames Feld: x läuft immer entlang der langen Seite von Spieler 0 zu Spieler 1, die Breite ist 100.
function sharedView(me) {
  const { c, game, duel, tone, LIMIT } = me, ps = duel ? me.players : [{ name: 'Emil', color: me.players[0].color === 'orange' ? 'blau' : 'orange' }, me.players[0]];
  const rots = duel ? me.rots : [me.rots[0], me.rots[0]], lv = duel ? me.lvs : [me.lvs[0], me.lvs[0]];
  const s = { c, B: 100, L: 150, t: 0, ps, lv, ai: !duel, score: [0, 0], neon: ps.map((p) => NEON[p.color]), tone, to: game.to };
  let base = 0, flip = false; // allein sitzt der Spieler möglichst an seinem Ende
  s.text = (str, x, y, size, f, i) => { c.save(); c.translate(x, y); c.rotate((rots[i] * TAU) / 4 - base); label(c, str, 0, 0, size, f); c.restore(); };
  const over = (i) => me.finish(duel ? { winner: i } : { win: i === 1, s: i === 1 ? 'Gewonnen!' : i < 0 ? 'Gleichstand!' : 'Emil gewinnt!' });
  s.point = (i) => { if (me.end) return; s.score[i]++; tone(i === 1 || duel ? 780 : 220); if (game.balls ? s.score[0] + s.score[1] >= game.balls : s.score[i] >= s.to) over(game.balls ? +(s.score[1] > s.score[0]) : i); };
  const into = (x, y) => { if (flip) { x = me.W - x; y = me.H - y; } return me.W > me.H ? { x: x / s.k, y: y / s.k } : { x: y / s.k, y: (me.W - x) / s.k }; };
  return {
    fit() { flip = !duel && rots[0] === (me.W > me.H ? 1 : 2); s.k = min(me.W, me.H) / 100; s.L = max(me.W, me.H) / s.k; base = (me.W > me.H ? 0 : TAU / 4) + (flip ? TAU / 2 : 0); },
    begin() { s.g = game.make(s); },
    who: (x, y) => (duel ? +(into(x, y).x >= s.L / 2) : 1),
    send(kind, i, x, y, id) { s.g[kind]?.({ ...into(x, y), id }, i); },
    step(d) { s.t = me.t; s.g.step(d); },
    timeUp() { const [a, b] = s.score; over(a === b ? -1 : a > b ? 0 : 1); },
    score: () => s.score[1],
    draw() {
      c.save(); if (flip) { c.translate(me.W, me.H); c.rotate(Math.PI); } if (me.W > me.H) c.scale(s.k, s.k); else c.transform(0, s.k, -s.k, 0, me.W, 0);
      c.save(); s.g.draw(); c.restore();
      const left = max(0, 1 - max(0, me.t) / LIMIT), w = s.L * left; c.fillStyle = '#ffd23e'; for (const y of [0, 99]) c.fillRect((s.L - w) / 2, y, w, 1);
      for (const i of [0, 1]) { c.globalAlpha = 0.55; s.text(String(s.score[i]), s.L / 2 + (i ? 9 : -9), 50, 13, s.neon[i], i); c.globalAlpha = 1; }
      if (me.t < 0 || me.end) {
        c.fillStyle = 'rgba(15,10,25,.55)'; c.fillRect(0, 0, s.L, 100); const e = me.end;
        for (const i of duel ? [0, 1] : [1]) s.text(e ? (duel && !e.probe ? (e.winner < 0 ? 'Gleichstand!' : e.winner === i ? 'Gewonnen!' : 'Knapp daneben') : e.s) : String(Math.ceil(-me.t / 1000)), s.L * (duel ? 0.24 + i * 0.52 : 0.5), 50, e ? 9 : 24, '#fff', i);
        if (me.probe && !e) for (const i of duel ? [0, 1] : [1]) { const [x, y] = [[0, 17], [-17, 0], [0, -17], [17, 0]][(rots[i] + (me.W > me.H ? 0 : 3) + (flip ? 2 : 0)) % 4]; s.text('Proberunde', s.L * (duel ? 0.24 + i * 0.52 : 0.5) + x, 50 + y, 7, '#ffd23e', i); }
      }
      c.restore();
    },
  };
}
