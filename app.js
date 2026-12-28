import * as B from './bank.js';
import { CardReader, CODES, defaultScale } from './card.js';
import { GAMES, LEVELS, levelOf, play, drawEmil } from './games.js';

const VERSION = 4; // immer zusammen mit CACHE in sw.js erhöhen
const { COLORS, BANK, FIELDS, GROUPS, MAX_TRIES, money, parseAmount, player, current } = B;
const BAIL = 500, PRIZE = 1000, UNIT = 100, ADULT = 30;
const app = document.getElementById('app'), toastEl = document.getElementById('toast');

// ---- Speicher ----
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('zapbank.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('zapbank.' + k, JSON.stringify(v)); } catch { /* privater Modus */ } },
};
let game = store.get('game', null);
if (game?.v !== 2) game = null; // Spielstände der ersten Fassung passen nicht mehr
// Was auf den Besitzkarten steht, gibt man einmal ein. Danach weiß es die App.
const board = { fields: {}, house: {}, station: [], tax: {}, ...store.get('board', {}) };
let scale = store.get('scale', 0) || defaultScale();
const save = () => store.set('game', game);
const saveBoard = () => store.set('board', board);
const nameOf = (i) => board.fields[i]?.name || FIELDS[i].name;
const info = (i) => (board.fields[i] ??= { rent: [] });

// ---- Kleine Helfer ----
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') n.style.cssText = v;
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return n;
}
const btn = (text, onclick, cls = '', more = {}) => el('button', { type: 'button', className: cls, onclick, ...more }, text);
const paint = (color) => `--bg:${COLORS[color].bg};--fg:${COLORS[color].ink}`;
const show = (...nodes) => { toastEl.classList.remove('on'); app.replaceChildren(...nodes); };
let toastTimer;
function toast(text, ms = 1500) {
  toastEl.textContent = text; toastEl.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
}
let audio;
function beep(...notes) {
  try {
    audio ??= new AudioContext(); audio.resume();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * 0.1;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.16, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.18);
    });
  } catch { /* ohne Ton weiter */ }
}
// Quaken: ein tiefer, schnarrender Ton in zwei kurzen Stößen
function croak(f) {
  try {
    audio ??= new AudioContext(); audio.resume();
    [0, 0.17].forEach((d, i) => {
      const at = audio.currentTime + d, end = at + (i ? 0.24 : 0.13), o = audio.createOscillator(), rattle = audio.createOscillator(), depth = audio.createGain(), am = audio.createGain(), band = audio.createBiquadFilter(), g = audio.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.85, at); o.frequency.linearRampToValueAtTime(f * (i ? 1.25 : 1.05), end);
      rattle.type = 'square'; rattle.frequency.value = 38; depth.gain.value = 0.5; am.gain.value = 0.5; rattle.connect(depth).connect(am.gain);
      band.type = 'bandpass'; band.frequency.value = f * 4; band.Q.value = 1.4;
      g.gain.setValueAtTime(0.001, at); g.gain.linearRampToValueAtTime(0.7, at + 0.02); g.gain.setValueAtTime(0.7, end - 0.05); g.gain.linearRampToValueAtTime(0.001, end);
      o.connect(am).connect(band).connect(g).connect(audio.destination); for (const n of [o, rattle]) { n.start(at); n.stop(end); }
    });
  } catch { /* ohne Ton weiter */ }
}
// Kurze Ansage für Kinder, die noch nicht lesen
function speak(text) {
  try { const s = new SpeechSynthesisUtterance(text); s.lang = 'de-DE'; s.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(s); } catch { /* ohne Stimme weiter */ }
}
const sound = (v, kind) => (kind === 'quak' ? croak(v) : kind === 'say' ? speak(v) : beep(v));
const stayAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && game) stayAwake(); });

// ---- Startseite ----
function start() {
  const cv = el('canvas');
  show(el('section', { className: 'screen start' }, el('div', {},
    cv, el('h1', {}, 'ZapBank'),
    el('p', {}, 'Inoffizielle Begleit-App für die Monopoly Zapped Edition'),
    game && btn('Weiterspielen', table, 'dark'),
    btn('Neues Spiel', setup, game ? '' : 'dark'),
    btn('20 Minispiele üben', practice),
    btn('Karten testen', cardTest), fresh && btn('Neue Version laden', restart), el('small', {}, `Fanprojekt, nicht mit Hasbro verbunden. Version ${VERSION}`))));
  const q = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext('2d');
  cv.width = w * q; cv.height = h * q; c.scale(q, q);
  const k = h / 130;
  c.fillStyle = '#efe9f2'; c.beginPath(); c.ellipse(w / 2, h - 8, w * 0.36, 8, 0, 0, 7); c.fill();
  Object.values(COLORS).forEach((p, i) => { // vier Karten als Fächer hinter Emil
    c.save(); c.translate(w / 2, h - 10); c.rotate((i - 1.5) * 0.5); c.fillStyle = p.bg; c.beginPath(); c.roundRect(-24 * k, -112 * k, 48 * k, 76 * k, 7 * k); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-16 * k, -102 * k, 14 * k, 10 * k); c.restore();
  });
  drawEmil(c, w / 2 - 6 * k, h - 8, k);
  offerUpdate();
}

// ---- Neues Spiel ----
function setup() {
  const old = store.get('people', {});
  const rows = Object.entries(COLORS).map(([color, c], i) => ({ color, c, on: old[color]?.on ?? i < 2, name: old[color]?.name || c.name, age: old[color]?.age || '' }));
  const facing = el('input', { type: 'checkbox', checked: Math.min(innerWidth, innerHeight) >= 600 });
  const money0 = el('input', { type: 'text', inputMode: 'decimal', value: '15' });
  const go0 = el('input', { type: 'text', inputMode: 'decimal', value: '2' });
  const go = btn('Los geht’s', () => {
    const ps = rows.filter((r) => r.on), s = parseAmount(money0.value.trim(), 'M'), g = parseAmount(go0.value.trim(), 'M');
    if (!s || !g) return toast('Bitte Beträge wie 15 oder 2,5 eingeben');
    if (ps.some((r) => r.age && !(+r.age >= 1 && +r.age <= 120))) return toast('Bitte das Alter in Jahren eingeben');
    store.set('people', Object.fromEntries(rows.map((r) => [r.color, { on: r.on, name: r.name.trim(), age: +r.age || '' }])));
    game = B.newGame(ps.map((r) => ({ color: r.color, name: r.name.trim() || r.c.name, age: +r.age || ADULT })), { start: s, go: g, facing: facing.checked, first: Math.floor(Math.random() * ps.length) });
    note = ''; save(); stayAwake(); table();
    toast(`${current(game).name} fängt an`, 2500);
  }, 'dark');
  const list = rows.map((r) => {
    const t = btn('', () => { r.on = !r.on; draw(); });
    const level = el('small');
    const age = () => { level.textContent = `Minispiele: ${LEVELS[levelOf(+r.age || ADULT)]}`; };
    const box = el('div', { className: 'pick', style: paint(r.color) }, t,
      el('div', { className: 'who' },
        el('input', { type: 'text', value: r.name, maxLength: 14, 'aria-label': `Name für ${r.c.name}`, oninput: (e) => { r.name = e.target.value; } }),
        el('input', { type: 'text', inputMode: 'numeric', value: r.age, maxLength: 3, placeholder: 'Alter', 'aria-label': `Alter für ${r.c.name}`, oninput: (e) => { r.age = e.target.value.trim(); age(); } }), level));
    age();
    r.draw = () => { box.classList.toggle('on', r.on); t.textContent = r.on ? 'Dabei' : r.c.name; t.setAttribute('aria-pressed', r.on); };
    return box;
  });
  const draw = () => { rows.forEach((r) => r.draw()); go.disabled = rows.filter((r) => r.on).length < 2; };
  draw();
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Wer spielt mit?'), el('p', {}, 'Tippe auf die Farbe deiner Karte. Zwei bis vier Spieler. Das Alter bestimmt, wie schwer die Minispiele sind. Ohne Alter spielst du wie ein Erwachsener.'), list,
    el('div', { className: 'row' }, el('label', {}, 'Startgeld in Mio', money0), el('label', {}, 'Geld für „Los“ in Mio', go0)),
    el('label', { className: 'check' }, facing, 'Wir sitzen uns gegenüber (obere Felder drehen)'),
    el('div', { className: 'row' }, btn('Zurück', start), go))));
}

// ---- Spieltisch ----
const isTurned = (color) => {
  if (!game) return false;
  const i = game.players.findIndex((p) => p.color === color), n = game.players.length;
  return game.facing && (n === 4 ? i < 2 : i === 0);
};
const where = (p) => (p.out ? 'ausgeschieden' : p.jail ? 'im Gefängnis' : p.pos === B.JAIL ? 'nur zu Besuch' : nameOf(p.pos));
function table() {
  if (!game) return start();
  const cv = el('canvas', { className: 'ring', role: 'img', 'aria-label': 'Rundkurs mit allen Figuren' }), me = current(game);
  const seats = game.players.map((p) => el('button', {
    type: 'button', className: 'seat' + (isTurned(p.color) ? ' turned' : '') + (p === me ? ' now' : ''), style: paint(p.color), disabled: p.out,
    onclick: () => (p === me ? turn() : actions(p.color)),
  }, el('b', {}, p.name), el('strong', {}, money(p.balance)), el('span', {}, where(p)), p === me && el('em', {}, 'Du bist dran')));
  const mid = el('div', { className: 'mid' },
    btn('Rückgängig', () => { if (B.undo(game)) { note = ''; save(); table(); toast('Letzter Schritt zurückgenommen'); } }, '', { disabled: !game.undo.length }),
    cv, btn('Menü', menu, 'dark'));
  const top = game.players.length === 4 ? 2 : 1;
  show(el('section', { className: `screen table n${game.players.length}` }, seats.slice(0, top), mid, seats.slice(top)));
  drawRing(cv);
  offerUpdate();
}
// Rundkurs: außen die 40 Felder, innen ein Streifen in der Farbe des Besitzers, darauf die Figuren
function drawRing(cv) {
  const q = Math.min(devicePixelRatio || 1, 2), s = cv.clientWidth, c = cv.getContext('2d'), R = s / 2, step = (Math.PI * 2) / 40;
  cv.width = cv.height = s * q; c.scale(q, q); c.translate(R, R);
  const at = (i) => i * step + Math.PI / 2;
  const arc = (i, r, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, at(i) - step * 0.44, at(i) + step * 0.44); c.stroke(); };
  const plain = { L: '#ffd23e', E: '#1b1420', T: '#c9bfd0', J: '#6b5f73', F: '#e3dae8', X: '#6b5f73' };
  FIELDS.forEach((f) => {
    arc(f.i, R * 0.88, R * 0.17, f.own ? GROUPS[f.t][1] : plain[f.t]);
    const o = game.props[f.i]; if (o) arc(f.i, R * 0.74, R * 0.06, COLORS[o.owner].bg);
    if (f.t === 'E' || f.t === 'L') { c.fillStyle = f.t === 'E' ? '#fff' : '#1b1420'; c.font = `800 ${R * 0.13}px Rubik,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f.t === 'E' ? '?' : 'L', Math.cos(at(f.i)) * R * 0.88, Math.sin(at(f.i)) * R * 0.88); }
  });
  B.alive(game).forEach((p) => {
    const same = B.alive(game).filter((x) => x.pos === p.pos), r = R * (0.6 - same.indexOf(p) * 0.15), me = p === current(game), z = R * (me ? 0.095 : 0.07);
    const x = Math.cos(at(p.pos)) * r, y = Math.sin(at(p.pos)) * r;
    c.fillStyle = '#1b1420'; c.beginPath(); c.arc(x, y, z + R * 0.025, 0, 7); c.fill(); c.fillStyle = COLORS[p.color].bg; c.beginPath(); c.arc(x, y, z, 0, 7); c.fill();
  });
}
function menu() {
  const who = (c) => (c === BANK ? 'Bank' : player(game, c)?.name);
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Menü'),
    el('div', { className: 'row' }, btn('Zurück zum Spiel', table, 'dark'), btn('Startseite', start)),
    btn('Spiel beenden und Sieger zeigen', finish),
    el('h2', {}, 'Letzte Buchungen'),
    game.log.length ? el('ul', { className: 'list' }, game.log.slice(-30).reverse().map((l) => el('li', {}, el('span', {}, `${l.why}: ${who(l.from)} an ${who(l.to)}`), el('b', {}, money(l.amount))))) : el('p', {}, 'Noch keine Buchungen.'))));
}

// ---- Blätter: ein Bildschirm in der Farbe eines Spielers, zu ihm gedreht ----
function sheet(color, ...kids) {
  show(el('section', { className: 'screen sheet' + (isTurned(color) ? ' turned' : ''), style: paint(color) }, el('div', {}, kids)));
}
const tile = (i) => el('div', { className: 'tile', style: `--c:${FIELDS[i].own ? GROUPS[FIELDS[i].t][1] : '#1b1420'}` }, nameOf(i));
const colorBtn = (p, onclick) => btn(p.name, onclick, 'colored', { style: paint(p.color) });
// Eine Frage mit mehreren Antworten. options: [Text, Wert, Klasse]
const ask = (color, kids, options) => new Promise((ok) => sheet(color, kids, options.map(([t, v, cls]) => btn(t, () => ok(v), cls))));
const tell = (color, title, ...kids) => ask(color, [el('h2', {}, title), ...kids], [['Weiter', true, 'main']]);
const P = (t) => el('p', {}, t);

function pickPlayer(color, title) {
  const others = B.alive(game).filter((p) => p.color !== color);
  if (others.length === 1) return Promise.resolve(others[0].color);
  return new Promise((ok) => sheet(color, el('h2', {}, title), el('div', { className: 'acts' }, others.map((p) => colorBtn(p, () => ok(p.color)))), btn('Zurück', () => ok(null), 'ghost')));
}
function amount(color, title, sub) {
  return new Promise((ok) => {
    let text = '';
    const out = el('div', { className: 'big', 'aria-live': 'polite' }, '0');
    const press = (k) => {
      if (k === '⌫') text = text.slice(0, -1);
      else if (k === ',') { if (!text.includes(',')) text = (text || '0') + ','; }
      else if (text.replace(',', '').length < 6) text = text === '0' ? k : text + k;
      out.textContent = text || '0';
    };
    const done = (unit) => { const n = parseAmount(text.replace(/,$/, ''), unit); n ? ok(n) : toast('Bitte einen gültigen Betrag eingeben'); };
    sheet(color, el('h2', {}, title), sub && P(sub), out,
      el('div', { className: 'keys' }, [...'123456789', ',', '0', '⌫'].map((k) => btn(k, () => press(k), '', { 'aria-label': k === '⌫' ? 'Löschen' : k }))),
      el('div', { className: 'units' }, btn('Tausend', () => done('K')), btn('Millionen', () => done('M'))),
      btn('Zurück', () => ok(null), 'ghost'));
  });
}
// Wert von einer Besitzkarte: bekannt oder einmal erfragen
const ONCE = 'Das fragt die App nur dieses eine Mal.';
async function learn(color, obj, key, title) {
  if (obj[key]) return obj[key];
  const n = await amount(color, title, ONCE);
  if (n) { obj[key] = n; saveBoard(); }
  return n;
}
const priceOf = (color, i) => learn(color, info(i), 'price', `Kaufpreis von ${nameOf(i)}?`);
const houseCost = (color, i) => learn(color, board.house, FIELDS[i].t, `Was kostet ein Haus bei ${GROUPS[FIELDS[i].t][0]}?`);

// ---- Karten ----
function scanScreen(color, turned, title, sub, ...buttons) {
  const narrow = innerWidth / scale < 110, flat = innerHeight / scale < 110;
  const px = (mm) => mm * scale;
  const ghost = (side, arrow) => {
    const across = px(54), deep = px(side === 't' || side === 'b' ? Math.min(48, innerHeight / scale * 0.26) : 48);
    const size = side === 't' || side === 'b' ? `width:${across}px;height:${deep}px;margin-left:${-across / 2}px` : `width:${deep}px;height:${across}px;margin-top:${-across / 2}px`;
    return el('div', { className: 'cardmark ' + side, style: size }, arrow);
  };
  const hint = el('p', { role: 'status' }, 'Karte nur halb auflegen, Pfeil nach innen. Der Silberstreifen bleibt neben dem Bildschirm.');
  const box = el('section', { className: 'screen scan' + (narrow ? ' narrow' : ''), style: paint(color) },
    !narrow && [ghost('l', '▶'), ghost('r', '◀')], !flat && [ghost('t', '▼'), ghost('b', '▲')],
    el('div', { className: turned ? 'turned' : '' }, el('h2', {}, title), sub && el('div', { className: 'big', style: 'font-size:clamp(28px,6vmin,56px)' }, sub), hint, buttons));
  const dots = [];
  show(box);
  return {
    hint,
    points(list) {
      while (dots.length < list.length) { const d = el('div', { className: 'dot' }); dots.push(d); box.append(d); }
      dots.forEach((d, i) => { const p = list[i]; d.hidden = !p; if (p) { d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; } });
    },
  };
}
const HINTS = { again: 'Nicht erkannt. Kurz abheben und das Pfeil-Ende fester andrücken.', corner: 'Bitte weiter weg von der Ecke auflegen.' };

function askCard({ expect, title, sub }) {
  return new Promise((resolve) => {
    let reader;
    const end = (v) => { reader.stop(); resolve(v); };
    const ui = scanScreen(expect, isTurned(expect), title, sub, btn('Ohne Karte bestätigen', () => end(true)), btn('Abbrechen', () => end(false)));
    reader = new CardReader({
      scale, onPoints: ui.points, onHint: (h) => { ui.hint.textContent = HINTS[h]; },
      onCard: (card) => {
        if (card === expect) return end(true);
        beep(200, 150);
        ui.hint.textContent = `Das ist die Karte ${COLORS[card].name}. Gebraucht wird ${COLORS[expect].name}.`;
      },
    });
  });
}

// ---- Karten testen ----
function cardTest() {
  const seen = { blau: 0, lila: 0, gruen: 0, orange: 0 }; let missed = 0, last = [], reader, best = [];
  const score = el('p');
  const draw = () => { score.textContent = Object.entries(seen).map(([k, v]) => `${COLORS[k].name} ${v}`).join(', ') + `. Nicht erkannt: ${missed}`; };
  const leave = (next) => { reader.stop(); next(); };
  const ui = scanScreen('lila', false, 'Karten testen', '', score,
    btn('Maßstab anpassen', () => {
      // Der Abstand der beiden Punkte ist bekannt. Daraus folgt der Maßstab dieses Geräts.
      if (best.length !== 2) return toast('Leg zuerst einmal die blaue Karte auf');
      const d = Math.hypot(best[0].x - best[1].x, best[0].y - best[1].y), s = d / Math.hypot(...CODES.blau);
      if (s < 4 || s > 9) return toast('Das passt nicht zur blauen Karte');
      scale = s; store.set('scale', s); leave(cardTest); toast('Maßstab gespeichert');
    }),
    btn('Ergebnis kopieren', async () => {
      const t = `ZapBank-Kartentest, ${innerWidth}x${innerHeight} @${devicePixelRatio}, ${scale.toFixed(2)} px/mm\n${score.textContent}\n${last.join('\n')}`;
      try { await navigator.clipboard.writeText(t); toast('Kopiert'); } catch { toast('Kopieren ging nicht'); }
    }),
    btn('Fertig', () => leave(start)));
  const note = (t) => { last.push(t + ': ' + best.map((p) => `${Math.round(p.x)}/${Math.round(p.y)}`).join(' ')); last = last.slice(-30); draw(); };
  reader = new CardReader({
    scale, onPoints: (p) => { ui.points(p); if (p.length > 1) best = p; },
    onHint: (h) => { ui.hint.textContent = HINTS[h]; if (h === 'again') { missed++; note('nicht erkannt'); } },
    onCard: (card) => { seen[card]++; beep(520, 780); ui.hint.textContent = `Erkannt: ${COLORS[card].name}`; note(COLORS[card].name); },
  });
  draw();
}

// ---- Zug ----
let note = ''; // was zuletzt passiert ist
const done = (text) => { note = text; B.settleField(game); save(); };

function turn() {
  const p = current(game), c = p.color;
  if (game.phase === 'land') return land();
  if (game.phase === 'bail') {
    return sheet(c, el('h2', {}, 'Drei Versuche sind verbraucht'), P(`Du zahlst jetzt ${money(BAIL)} Kaution und ziehst dann ${game.dice ? `${game.dice[0] + game.dice[1]} Felder` : 'normal'}.`),
      btn('Kaution zahlen', bail, 'main'), extras(c));
  }
  if (game.phase === 'end') {
    return sheet(c, el('h2', {}, note || 'Dein Zug ist fertig'), P(`Dein Guthaben: ${money(p.balance)}`),
      btn('Zug beenden', () => { B.nextTurn(game); note = ''; save(); table(); toast(`${current(game).name} ist dran`); }, 'main'), extras(c));
  }
  if (p.jail) {
    return sheet(c, el('h2', {}, 'Du sitzt im Gefängnis'), P(`Wie kommst du raus? Versuch ${p.tries + 1} von ${MAX_TRIES}.`),
      el('div', { className: 'acts' }, btn('Ausbruch spielen', jailbreak), btn('Auf Pasch würfeln', throwNow), btn(`Kaution: ${money(BAIL)}`, bail)), extras(c));
  }
  sheet(c, el('h2', {}, game.again ? 'Pasch! Noch einmal' : `${p.name}, du bist dran`), note && P(note), el('div', { className: 'big' }, money(p.balance)), P(`Du stehst auf: ${where(p)}`),
    btn('Würfeln', throwNow, 'main'), extras(c));
}
const extras = (c) => el('div', { className: 'pair' }, btn('Besitz und Handel', () => actions(c), 'ghost'), btn('Zum Tisch', table, 'ghost'));

const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const setDie = (d, n) => { d.setAttribute('aria-label', n); [...d.children].forEach((k, i) => { k.className = PIPS[n - 1].includes(i) ? 'on' : ''; }); };
const makeDie = (n) => { const d = el('div', { className: 'die', role: 'img' }, [...Array(9)].map(() => el('i'))); setDie(d, n); return d; };
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
async function throwNow() {
  const p = current(game), c = p.color, dice = B.throwDice(game), r = B.roll(game, dice);
  save(); // zuerst speichern, damit Neuladen nichts ändert
  const ds = [makeDie(1), makeDie(6)], box = el('div', { className: 'dice roll' }, ds);
  sheet(c, box, P('Die Würfel rollen …'));
  for (let i = 0; i < 9; i++) { ds.forEach((d) => setDie(d, 1 + Math.floor(Math.random() * 6))); beep(200 + i * 25); await wait(90); }
  const show2 = () => el('div', { className: 'dice' }, dice.map(makeDie)), n = dice[0] + dice[1];
  note = '';
  if (r === 'arrest') { await tell(c, 'Dritter Pasch!', show2(), P('Das ging zu schnell. Stell deine Figur ins Gefängnis.')); note = 'Du sitzt im Gefängnis'; }
  else if (r === 'stay') { await tell(c, 'Kein Pasch', show2(), P('Du bleibst noch im Gefängnis.')); note = 'Nächste Runde wieder'; }
  else if (r === 'bail') await tell(c, 'Wieder kein Pasch', show2(), P('Jetzt hilft nur noch die Kaution.'));
  else await moved(c, n, show2());
  turn();
}
const moved = (c, n, dice) => tell(c, `Zieh ${n} Felder weiter`, dice, P('Deine Figur kommt auf:'), tile(current(game).pos), game.passed && P(`Du bist über „Los“ gekommen: ${money(game.go)} sind schon auf deinem Konto.`));

async function bail() {
  const forced = game.phase === 'bail', c = current(game).color, n = game.dice ? game.dice[0] + game.dice[1] : 0;
  if (!(await must(c, BANK, BAIL, () => B.payBail(game, BAIL)))) return;
  if (forced && n) await moved(c, n); else note = 'Du bist frei';
  turn();
}
async function jailbreak() {
  const p = current(game), r = await runGame(GAMES[0], [p]);
  B.escape(game, r.win); note = r.win ? 'Emil und du seid frei! Würfle normal weiter.' : 'Nächste Runde wieder'; save();
  if (r.win) beep(520, 660, 780);
  turn();
}

// Bezahlen, das sein muss. Fehlt Geld, kann man Besitz zu Geld machen oder aufgeben.
async function must(color, to, n, apply) {
  const p = player(game, color);
  if (p.balance < n) {
    const a = await ask(color, [el('h2', {}, 'Dein Geld reicht nicht'), P(`Du brauchst ${money(n)} und hast ${money(p.balance)}. Verkaufe Häuser, nimm Hypotheken auf oder handle mit den anderen.`)],
      [['Besitz ansehen', 'props', 'main'], ['Handeln', 'trade'], ['Ich bin pleite', 'out', 'ghost'], ['Zurück', '', 'ghost']]);
    if (a === 'props') holdings(color, turn); else if (a === 'trade') deal(color, turn); else if (a === 'out') broke(color, to); else table();
    return false;
  }
  if (!(await askCard({ expect: color, title: 'Karte auflegen zum Bezahlen', sub: money(n) }))) { turn(); return false; }
  if (!apply()) { turn(); return false; }
  save(); beep(520, 780);
  return true;
}
async function broke(color, to) {
  if (!(await ask(color, [el('h2', {}, 'Wirklich aufgeben?'), P(to === BANK ? 'Dein Besitz geht zurück an die Bank.' : `Dein Geld und dein Besitz gehen an ${player(game, to).name}.`)], [['Nein, zurück', false, 'main'], ['Ja, ich bin pleite', true, 'ghost']]))) return turn();
  B.bankrupt(game, color, to); game.event = null; save();
  if (B.alive(game).length === 1) return finish();
  B.nextTurn(game); note = ''; save(); table(); toast(`${player(game, color).name} ist raus`);
}

async function land() {
  const l = B.landing(game), i = l.f.i, c = current(game).color, p = current(game);
  if (l.kind === 'free') return offer(c, i);
  if (l.kind === 'event') return event(c);
  if (l.kind === 'arrest') { await tell(c, 'Ab ins Gefängnis!', P('Stell deine Figur ins Gefängnis. Geld für „Los“ gibt es dabei nicht.')); B.goToJail(game); note = 'Du sitzt im Gefängnis'; save(); return turn(); }
  if (l.kind === 'rent') return rent(c, i, l.owner);
  if (l.kind === 'tax') {
    const n = await learn(c, board.tax, i, 'Wie viel steht auf dem Steuerfeld?');
    if (!n) return table();
    const a = await ask(c, [el('h2', {}, 'Steuern sind fällig'), el('div', { className: 'big' }, money(n))], [['Bezahlen', 1, 'main'], ['Betrag ändern', 2, 'ghost'], ['Zum Tisch', 0, 'ghost']]);
    if (a === 2) { delete board.tax[i]; return land(); }
    if (!a) return table();
    if (await must(c, BANK, n, () => B.transfer(game, c, BANK, n, 'Steuer', () => B.settleField(game)))) { note = `Du hast ${money(n)} Steuern gezahlt`; turn(); }
    return;
  }
  done({ mine: 'Hier gehört alles dir', mortgaged: 'Hier liegt eine Hypothek, du zahlst nichts' }[l.kind] || `${nameOf(p.pos)}: Hier passiert nichts`);
  turn();
}

async function offer(c, i) {
  const known = info(i).price, name = nameOf(i);
  const a = await ask(c, [el('h2', {}, 'Dieses Feld ist noch frei'), tile(i), P(known ? `Es kostet ${money(known)}. Du hast ${money(player(game, c).balance)}.` : 'Such die Besitzkarte heraus. Der Preis steht darauf.')],
    [[known ? `Kaufen für ${money(known)}` : 'Kaufen', 'buy', 'main'], ['Versteigern', 'auction'], ['Nicht kaufen', 'no', 'ghost'], ['Feld benennen', 'name', 'ghost'], ['Zum Tisch', '', 'ghost']]);
  if (a === 'no') { done(`${name} bleibt frei`); return turn(); }
  if (a === 'name') { await rename(c, i); return turn(); }
  if (a === 'auction') return auction(i);
  if (!a) return table();
  const n = await priceOf(c, i);
  if (!n) return turn();
  if (player(game, c).balance < n) { toast('Dafür reicht dein Geld nicht', 2500); return turn(); }
  if (await askCard({ expect: c, title: 'Karte auflegen zum Kaufen', sub: money(n) }) && B.buy(game, c, i, n)) { beep(520, 780); done(`Nimm dir die Besitzkarte ${name}`); }
  turn();
}
function rename(color, i) {
  return new Promise((ok) => {
    const t = el('input', { type: 'text', value: board.fields[i]?.name || '', maxLength: 22, placeholder: FIELDS[i].name, 'aria-label': 'Name des Feldes' });
    sheet(color, el('h2', {}, 'Wie heißt das Feld?'), P('Schreib den Namen von deiner Besitzkarte ab, wenn du magst.'), t,
      btn('Speichern', () => { info(i).name = t.value.trim(); saveBoard(); ok(); }, 'main'), btn('Zurück', () => ok(), 'ghost'));
  });
}
const housesText = (n) => (n === 5 ? 'mit Hotel' : n ? `mit ${n} ${n === 1 ? 'Haus' : 'Häusern'}` : 'ohne Haus');
async function rent(c, i, owner) {
  const r = B.rentRule(game, i), o = player(game, owner);
  let n, why, list, slot;
  if (r.dice) {
    n = (r.dice === 2 ? game.dice[0] + game.dice[1] : game.dice[0]) * UNIT;
    why = r.dice === 2 ? 'Beide Würfel zusammen, mal 100 Tsd' : 'Der erste Würfel, mal 100 Tsd';
  } else {
    slot = r.slot; list = FIELDS[i].street ? (info(i).rent ??= []) : board.station;
    const text = FIELDS[i].street ? housesText(slot) : `bei ${slot + 1} ${slot ? 'Bahnhöfen' : 'Bahnhof'}`;
    n = await learn(c, list, slot, `Miete für ${nameOf(i)} ${text}?`);
    if (!n) return table();
    n *= r.factor; why = r.factor > 1 ? 'Doppelte Miete, denn die ganze Farbe gehört zusammen' : `Miete ${text}`;
  }
  const a = await ask(c, [el('h2', {}, `Miete an ${o.name}`), tile(i), el('div', { className: 'big' }, money(n)), P(why)], [['Bezahlen', 1, 'main'], list && ['Betrag ändern', 2, 'ghost'], ['Zum Tisch', 0, 'ghost']].filter(Boolean));
  if (a === 2) { delete list[slot]; return rent(c, i, owner); }
  if (!a) return table();
  if (await must(c, owner, n, () => B.transfer(game, c, owner, n, 'Miete', () => B.settleField(game)))) { note = `${o.name} hat ${money(n)} Miete bekommen`; turn(); }
}

// ---- Versteigerung: wer zuletzt bietet, bekommt das Feld ----
function auction(i) {
  const all = B.alive(game), pace = Math.min(...all.map((p) => p.age)) <= 8 ? 9 : 6;
  let bid = 0, lead = null, left = 12, timer;
  const big = el('strong'), sub = el('span');
  const draw = () => { big.textContent = bid ? money(bid) : nameOf(i); sub.textContent = `${lead ? `${lead.name} führt.` : 'Wer bietet?'} Noch ${left} s`; seats.forEach((s) => s.draw()); };
  const seats = all.map((p) => {
    const bs = [100, 500].map((n) => btn(`+${n} Tsd`, () => { bid += n; lead = p; left = pace; beep(400 + Math.min(bid / 10, 500)); draw(); }));
    const box = el('div', { className: 'seat' + (isTurned(p.color) ? ' turned' : ''), style: paint(p.color) }, el('b', {}, p.name), el('span', {}, `Guthaben ${money(p.balance)}`), el('div', { className: 'pair' }, bs));
    return { box, draw() { box.classList.toggle('now', p === lead); bs.forEach((b, k) => { b.disabled = p === lead || p.balance < bid + [100, 500][k]; }); } };
  });
  const top = all.length === 4 ? 2 : 1;
  show(el('section', { className: `screen table n${all.length}` }, seats.slice(0, top).map((s) => s.box),
    el('div', { className: 'mid gavel' }, btn('Abbrechen', () => { clearInterval(timer); turn(); }), el('div', {}, big, sub)), seats.slice(top).map((s) => s.box)));
  draw();
  timer = setInterval(async () => {
    left--; draw(); if (left <= 3 && left > 0) beep(300);
    if (left > 0) return;
    clearInterval(timer);
    if (!lead) { done('Niemand hat geboten, das Feld bleibt frei'); return turn(); }
    beep(520, 660, 780);
    if (await askCard({ expect: lead.color, title: `${lead.name} bekommt ${nameOf(i)}`, sub: money(bid) }) && B.buy(game, lead.color, i, bid, 'Versteigerung')) done(`${lead.name} bekommt die Besitzkarte ${nameOf(i)}`);
    turn();
  }, 1000);
}

// ---- Ereignisfelder ----
const EVENTS = {
  bonus: ['Emil hat etwas gefunden. Hilfst du ihm, teilt er mit dir.', 'Auf dem Markt gibt es einen Preis zu gewinnen.', 'Die Nachbarin braucht flinke Hände und zahlt gut.'],
  bill: ['Emil hat aus Versehen eine Scheibe zerbrochen. Gewinnst du, ist alles vergessen.', 'Der Eiswagen will sein Geld. Gewinnst du, geht es aufs Haus.', 'Dein Dach ist undicht. Gewinnst du, hilft die ganze Straße umsonst.'],
  duel: ['Such dir jemanden aus und spielt gegeneinander.', 'Das ganze Viertel schaut zu: Zeit für ein Duell!'],
};
const any = (l) => l[Math.floor(Math.random() * l.length)];
// Kürzlich gespielte Spiele kommen erst später wieder dran.
function freshGame() {
  const recent = store.get('recent', []), g = any(GAMES.filter((x) => !x.solo && !recent.includes(x.id)));
  store.set('recent', [...recent, g.id].slice(-12));
  return g.id;
}
async function event(c) {
  if (!game.event) {
    const x = Math.random(), kind = x < 0.5 ? 'duel' : x < 0.82 ? 'bonus' : 'bill';
    game.event = { kind, text: any(EVENTS[kind]), id: freshGame(), n: kind === 'duel' ? PRIZE : any(kind === 'bonus' ? [500, 800, 1000, 1500] : [300, 500, 800]) }; save();
  }
  const e = game.event, p = player(game, c), g = GAMES.find((x) => x.id === e.id);
  const end = (text) => { game.event = null; done(text); turn(); };
  const win = (who, why) => { B.transfer(game, BANK, who, e.n, why, () => { game.event = null; B.settleField(game); }); note = `${player(game, who).name} gewinnt ${money(e.n)}`; save(); beep(520, 660, 780, 1040); turn(); };
  if (!e.lost) {
    const title = { duel: 'Duell!', bonus: 'Glück gehabt!', bill: 'Oh je, eine Rechnung!' }[e.kind];
    const prize = { duel: `Der Sieger bekommt ${money(e.n)}.`, bonus: `Zu gewinnen: ${money(e.n)}`, bill: `Verlierst du, zahlst du ${money(e.n)}.` }[e.kind];
    if (!(await ask(c, [el('h2', {}, title), P(e.text), el('div', { className: 'big small' }, g.name), P(prize)], [['Spielen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
    if (e.kind === 'duel') {
      const other = await pickPlayer(c, 'Gegen wen spielst du?');
      if (!other) return turn();
      const flip = isTurned(c) && !isTurned(other), pair = [player(game, flip ? c : other), player(game, flip ? other : c)];
      const { winner } = await runGame(g, pair);
      return winner < 0 ? end('Gleichstand, niemand bekommt etwas') : win(pair[winner].color, 'Duell');
    }
    const r = await runGame(g, [p]);
    if (e.kind === 'bonus') return r.win ? win(c, 'Gewinn') : end('Diesmal gibt es leider nichts');
    if (r.win) { beep(520, 660, 780); return end('Geschafft, die Rechnung ist erledigt'); }
    e.lost = true; save();
  }
  if (!(await ask(c, [el('h2', {}, 'Die Rechnung ist fällig'), el('div', { className: 'big' }, money(e.n))], [['Bezahlen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
  if (await must(c, BANK, e.n, () => B.transfer(game, c, BANK, e.n, 'Rechnung', () => { game.event = null; B.settleField(game); }))) { note = 'Die Rechnung ist bezahlt'; turn(); }
}

// ---- Minispiele starten: erst erklären, dann zählen, dann spielen ----
async function runGame(g, players) {
  await new Promise((ok) => {
    let missing = players.length;
    const card = (p, turned) => {
      const b = btn('Bereit', () => { b.disabled = true; b.textContent = 'Gleich geht es los'; beep(520); if (!--missing) ok(); }, 'main');
      return el('div', { className: 'intro' + (turned ? ' turned' : ''), style: paint(p.color) }, el('div', {}, el('h2', {}, g.name), P(g.how), el('small', {}, `${p.name}, ${LEVELS[levelOf(p.age)]}${players.length === 1 ? `, Ziel: ${g.solo ? 'das Tor' : `${g.goal[levelOf(p.age)]} Punkte`}` : '. Wer zuerst am Ziel ist, gewinnt.'}`), b));
    };
    show(el('section', { className: 'screen versus' }, players.length === 2 ? [card(players[0], true), card(players[1], false)] : card(players[0], isTurned(players[0].color))));
  });
  show();
  const r = await play(app, g, players, { turned: isTurned(players[0].color), tone: sound });
  return r;
}
function practice() {
  const s = store.get('practice', { a: 3, b: 3, duel: false }), AGES = [4, 7, 11, ADULT];
  const set = (k, v) => { s[k] = v; store.set('practice', s); practice(); };
  const levels = (k, label) => el('div', {}, P(label), el('div', { className: 'row levels' }, LEVELS.map((n, i) => btn(n, () => set(k, i), s[k] === i ? 'dark' : '', { 'aria-pressed': s[k] === i }))));
  const run = async (g) => {
    const ps = [{ name: 'Lila', color: 'lila', age: AGES[s.b] }, { name: 'Orange', color: 'orange', age: AGES[s.a] }], keep = game; game = null;
    try { await runGame(g, s.duel && !g.solo ? ps : [ps[1]]); } finally { game = keep; }
    practice();
  };
  const top = document.querySelector('.page')?.scrollTop || 0;
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Minispiele üben'),
    el('div', { className: 'row' }, btn('Allein', () => set('duel', false), s.duel ? '' : 'dark'), btn('Zu zweit', () => set('duel', true), s.duel ? 'dark' : '')),
    levels('a', s.duel ? 'Stufe unten' : 'Stufe'), s.duel && levels('b', 'Stufe oben'),
    el('div', { className: 'gamelist' }, GAMES.map((g) => btn(g.solo && s.duel ? `${g.name} (allein)` : g.name, () => run(g)))),
    btn('Zurück', start))));
  document.querySelector('.page').scrollTop = top;
}

// ---- Besitz, Handel, Korrekturen ----
function actions(color) {
  const p = player(game, color), back = () => (p === current(game) ? turn() : table()), here = () => actions(color);
  sheet(color, el('h2', {}, p.name), el('div', { className: 'big' }, money(p.balance)), P(`Steht auf: ${where(p)}`),
    el('div', { className: 'acts' }, btn('Besitz und Häuser', () => holdings(color, here)), btn('Handeln', () => deal(color, here)), btn('Guthaben korrigieren', () => fix(color)), btn('Figur versetzen', () => place(color))),
    btn('Zurück', back, 'ghost'));
}
async function fix(color) {
  const p = player(game, color), to = await ask(color, [el('h2', {}, 'Guthaben korrigieren'), P(money(p.balance))], [['Geld von der Bank', 'in'], ['Geld an die Bank', 'out'], ['Geld an Mitspieler', 'give'], ['Zurück', '', 'ghost']]);
  if (!to) return actions(color);
  const other = to === 'give' ? await pickPlayer(color, 'Wer bekommt das Geld?') : BANK, n = other && (await amount(color, 'Wie viel?'));
  if (n) { if (B.transfer(game, to === 'in' ? BANK : color, to === 'in' ? color : other, n, 'Korrektur')) { save(); beep(520); } else { actions(color); return toast('Das reicht nicht'); } }
  actions(color);
}
function place(color) {
  const p = player(game, color), go = (d) => { p.pos = (p.pos + d + 40) % 40; p.jail = false; p.tries = 0; game.event = null; save(); place(color); };
  sheet(color, el('h2', {}, 'Figur versetzen'), P('Falls Brett und App nicht zusammenpassen.'), tile(p.pos),
    el('div', { className: 'pair' }, btn('Zurück ein Feld', () => go(-1)), btn('Vor ein Feld', () => go(1))),
    btn(p.jail ? 'Sitzt im Gefängnis' : 'Ins Gefängnis setzen', () => { Object.assign(p, { pos: B.JAIL, jail: true, tries: 0 }); save(); place(color); }, '', { disabled: p.jail }),
    btn('Fertig', () => actions(color), 'main'));
}
function holdings(color, back) {
  const list = B.propsOf(game, color);
  sheet(color, el('h2', {}, 'Besitz'), !list.length && P('Noch keine Besitzkarten.'),
    el('div', { className: 'deeds' }, list.map((i) => { const o = game.props[i]; return btn([nameOf(i), el('small', {}, o.mort ? 'Hypothek' : o.houses ? housesText(o.houses).slice(4) : B.ownsGroup(game, color, i) && FIELDS[i].street ? 'Farbe komplett' : '')], () => deed(color, i, back), 'deed', { style: `--c:${GROUPS[FIELDS[i].t][1]}` }); })),
    btn('Zurück', back, 'ghost'));
}
async function deed(color, i, back) {
  const o = game.props[i], f = FIELDS[i], cost = board.house[f.t], full = B.ownsGroup(game, color, i), p = player(game, color);
  const again = () => deed(color, i, back);
  const a = await ask(color, [tile(i), P(o.mort ? 'Auf diesem Feld liegt eine Hypothek.' : f.street ? `Das Feld steht ${housesText(o.houses)} da.${full ? '' : ' Bauen geht erst, wenn dir die ganze Farbe gehört.'}` : 'Hier kann man nicht bauen.')],
    [B.canBuild(game, i) && [`${o.houses === 4 ? 'Hotel' : 'Haus'} bauen${cost ? ` für ${money(cost)}` : ''}`, 'build', 'main'], B.canSell(game, i) && [`${o.houses === 5 ? 'Hotel' : 'Haus'} verkaufen${cost ? ` für ${money(Math.floor(cost / 2))}` : ''}`, 'sell'],
      !o.mort && !B.groupBuilt(game, i) && ['Hypothek aufnehmen', 'mort'], o.mort && ['Hypothek auslösen', 'redeem'], ['Feld benennen', 'name', 'ghost'], ['Werte neu eingeben', 'reset', 'ghost'], ['Zurück', '', 'ghost']].filter(Boolean));
  if (!a) return holdings(color, back);
  if (a === 'name') await rename(color, i);
  if (a === 'reset') { board.fields[i] = { name: board.fields[i]?.name, rent: [] }; delete board.house[f.t]; if (f.t === 'S') board.station = []; saveBoard(); toast('Die App fragt beim nächsten Mal neu', 2500); }
  const paid = async (n, run, text) => {
    if (!n) return;
    if (p.balance < n) return toast('Dafür reicht dein Geld nicht', 2500);
    if (await askCard({ expect: color, title: 'Karte auflegen zum Bezahlen', sub: money(n) }) && run()) { save(); beep(520, 780); if (text) await tell(color, text); }
  };
  if (a === 'build') { const n = await houseCost(color, i); await paid(n, () => B.build(game, i, n), o.houses === 4 ? `Stell ein Hotel auf ${nameOf(i)} und nimm die vier Häuser weg` : `Stell ein Haus auf ${nameOf(i)}`); }
  if (a === 'sell') { const n = await houseCost(color, i); if (n && B.sell(game, i, n)) { save(); beep(520); await tell(color, o.houses === 5 ? 'Nimm das Hotel weg und stell vier Häuser hin' : 'Nimm ein Haus vom Brett'); } }
  if (a === 'mort') { const n = await learn(color, info(i), 'mort', `Hypothekenwert von ${nameOf(i)}?`); if (n && B.mortgage(game, i, n)) { save(); beep(520); await tell(color, 'Dreh die Besitzkarte um', P(`${money(n)} sind auf deinem Konto.`)); } }
  if (a === 'redeem') { const n = await learn(color, info(i), 'unmort', `Was kostet das Auslösen von ${nameOf(i)}?`); await paid(n, () => B.redeem(game, i, n), 'Dreh die Besitzkarte wieder nach vorn'); }
  again();
}
async function deal(a, back) {
  const b = await pickPlayer(a, 'Mit wem handelst du?');
  if (!b) return back();
  const A = player(game, a), Z = player(game, b), give = { [a]: new Set(), [b]: new Set() }; let cash = 0;
  const side = (p) => {
    const own = B.propsOf(game, p.color).filter((i) => !B.groupBuilt(game, i));
    return el('div', {}, P(`${p.name} gibt`), own.length ? el('div', { className: 'deeds' }, own.map((i) => {
      const k = btn(nameOf(i), () => { const s = give[p.color]; s.has(i) ? s.delete(i) : s.add(i); k.classList.toggle('sel', s.has(i)); k.setAttribute('aria-pressed', s.has(i)); }, 'deed' + (give[p.color].has(i) ? ' sel' : ''), { style: `--c:${GROUPS[FIELDS[i].t][1]}` }); return k;
    })) : P('keine freien Besitzkarten'));
  };
  const text = () => (cash ? `${(cash > 0 ? A : Z).name} zahlt ${money(Math.abs(cash))} dazu` : 'Ohne Geld');
  for (;;) {
    const r = await ask(a, [el('h2', {}, `Handel mit ${Z.name}`), side(A), side(Z), P(text())], [[`${A.name} zahlt etwas dazu`, 'a'], [`${Z.name} zahlt etwas dazu`, 'b'], ['Vorschlag zeigen', 'ok', 'main'], ['Abbrechen', '', 'ghost']]);
    if (!r) return back();
    if (r !== 'ok') { cash = ((await amount(a, 'Wie viel kommt dazu?')) || 0) * (r === 'a' ? 1 : -1); continue; }
    const [x, y] = [[...give[a]], [...give[b]]], names = (l) => l.map(nameOf).join(', ') || 'nichts';
    if (!x.length && !y.length && !cash) { toast('Wählt erst etwas aus'); continue; }
    if ((cash > 0 ? A : Z).balance < Math.abs(cash)) { toast('Dafür reicht das Geld nicht'); continue; }
    if (await ask(b, [el('h2', {}, `${Z.name}, bist du einverstanden?`), P(`Du bekommst: ${names(x)}`), P(`Du gibst: ${names(y)}`), P(text())], [['Einverstanden', true, 'main'], ['Nein', false, 'ghost']])) {
      if (B.trade(game, a, b, x, y, cash)) { save(); beep(520, 780); await tell(a, 'Abgemacht!', P('Tauscht jetzt die Besitzkarten.')); }
      return back();
    }
  }
}

// ---- Ende ----
function finish() {
  const list = B.ranking(game, board), top = list.filter((p) => !p.out && p.total === list[0].total);
  beep(520, 660, 780, 1040);
  sheet(list[0].color, P(top.length > 1 ? 'Gleichstand' : 'Gewonnen hat'), el('h1', {}, top.map((p) => p.name).join(' und ')),
    P('Gezählt werden Guthaben, Besitzkarten, Häuser und Hotels.'),
    el('ul', { className: 'list' }, list.map((p, n) => el('li', {}, el('span', {}, `${n + 1}. ${p.name}`), el('b', {}, p.out ? 'pleite' : money(p.total))))),
    btn('Neues Spiel', () => { game = null; save(); if (fresh) start(); else setup(); }, 'main'), B.alive(game).length > 1 && btn('Doch weiterspielen', table, 'ghost'));
}

// ---- Neue Version ----
// Die neue Fassung lädt im Hintergrund und wartet. Am Spieltisch gibt es nur einen Hinweis,
// auf der Startseite ein Angebot. Neu gestartet wird erst, wenn jemand darauf tippt.
let fresh = null, told = false, asked = false;
function popup(title, text, ...buttons) {
  document.querySelector('.popup')?.remove();
  const close = (then) => () => { box.remove(); then?.(); };
  const box = el('div', { className: 'popup', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', {}, el('h2', {}, title), P(text), buttons.map(([t, then, cls]) => btn(t, close(then), cls))));
  document.body.append(box); box.querySelector('button').focus();
}
function restart() {
  toast('Neue Version wird geladen …', 8000);
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  fresh.postMessage('jetzt');
}
function offerUpdate() {
  if (!fresh) return;
  if (document.querySelector('.start')) {
    if (asked) return;
    asked = true;
    popup('Neue Version', `Es gibt eine neue Version von ZapBank. Dafür startet die App kurz neu.${game ? ' Euer Spielstand bleibt erhalten.' : ''}`, ['Jetzt neu starten', restart, 'dark'], ['Später']);
  } else if (document.querySelector('.ring') && !told) {
    told = true;
    popup('Neue Version', 'Es gibt eine neue Version von ZapBank. Spielt ruhig weiter: Ihr könnt sie nach der Partie auf der Startseite laden.', ['Alles klar', null, 'dark']);
  }
}
async function watchUpdates() {
  const sw = navigator.serviceWorker, reg = await sw.register('sw.js', { updateViaCache: 'none' });
  const ready = (w) => { if (w && sw.controller) { fresh = w; asked = told = false; if (document.querySelector('.start')) start(); else offerUpdate(); } };
  const follow = (w) => w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); });
  ready(reg.waiting); follow(reg.installing);
  reg.addEventListener('updatefound', () => follow(reg.installing));
  let last = Date.now();
  const check = () => { if (!document.hidden && navigator.onLine && Date.now() - last > 60_000) { last = Date.now(); reg.update().catch(() => {}); } };
  document.addEventListener('visibilitychange', check); addEventListener('online', check); setInterval(check, 15 * 60_000);
}

start();
if (store.get('version', VERSION) < VERSION) toast(`ZapBank ist jetzt auf Version ${VERSION}`, 3000);
store.set('version', VERSION);
if ('serviceWorker' in navigator && window.top === window) watchUpdates().catch(() => {});
