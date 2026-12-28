import { COLORS, BANK, money, parseAmount, newGame, player, transfer, setJail, payBail, undo, ranking } from './bank.js';
import { CardReader, CODES, defaultScale } from './card.js';
import { breakout, fireflies, drawEmil } from './games.js';

const BAIL = 500, PRIZE = 1000, MAX_TRIES = 3;
const app = document.getElementById('app'), toastEl = document.getElementById('toast');

// ---- Speicher ----
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('zapbank.' + k) ?? localStorage.getItem('brettbank.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('zapbank.' + k, JSON.stringify(v)); } catch { /* privater Modus */ } },
};
let game = store.get('game', null);
let scale = store.get('scale', 0) || defaultScale();
const save = () => store.set('game', game);

// ---- Kleine Helfer ----
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') n.style.cssText = v;
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter((x) => x != null && x !== false));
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
    btn('Minispiele üben', practice),
    btn('Karten testen', cardTest), el('small', {}, 'Fanprojekt, nicht mit Hasbro verbunden'))));
  const q = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext('2d');
  cv.width = w * q; cv.height = h * q; c.scale(q, q);
  const k = h / 130;
  c.fillStyle = '#efe9f2'; c.beginPath(); c.ellipse(w / 2, h - 8, w * 0.36, 8, 0, 0, 7); c.fill();
  Object.values(COLORS).forEach((p, i) => { // vier Karten als Fächer hinter Emil
    c.save(); c.translate(w / 2, h - 10); c.rotate((i - 1.5) * 0.5); c.fillStyle = p.bg; c.beginPath(); c.roundRect(-24 * k, -112 * k, 48 * k, 76 * k, 7 * k); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-16 * k, -102 * k, 14 * k, 10 * k); c.restore();
  });
  drawEmil(c, w / 2 - 6 * k, h - 8, k);
}

// ---- Neues Spiel ----
function setup() {
  const old = store.get('names', {});
  const rows = Object.entries(COLORS).map(([color, c], i) => ({ color, c, on: i < 2, name: old[color] || c.name }));
  const facing = el('input', { type: 'checkbox', checked: Math.min(innerWidth, innerHeight) >= 600 });
  const money0 = el('input', { type: 'text', inputMode: 'decimal', value: '15' });
  const go0 = el('input', { type: 'text', inputMode: 'decimal', value: '2' });
  const go = btn('Los geht’s', () => {
    const ps = rows.filter((r) => r.on), s = parseAmount(money0.value.trim(), 'M'), g = parseAmount(go0.value.trim(), 'M');
    if (!s || !g) return toast('Bitte Beträge wie 15 oder 2,5 eingeben');
    store.set('names', { ...old, ...Object.fromEntries(rows.map((r) => [r.color, r.name.trim() || r.c.name])) });
    game = newGame(ps.map((r) => ({ color: r.color, name: r.name.trim() || r.c.name })), { start: s, go: g, facing: facing.checked });
    save(); stayAwake(); table();
    toast(`${game.players[Math.floor(Math.random() * ps.length)].name} fängt an`, 2500);
  }, 'dark');
  const list = rows.map((r) => {
    const t = btn('', () => { r.on = !r.on; draw(); });
    const box = el('div', { className: 'pick', style: paint(r.color) }, t,
      el('input', { type: 'text', value: r.name, maxLength: 14, 'aria-label': `Name für ${r.c.name}`, oninput: (e) => { r.name = e.target.value; } }));
    r.draw = () => { box.classList.toggle('on', r.on); t.textContent = r.on ? 'Dabei' : r.c.name; t.setAttribute('aria-pressed', r.on); };
    return box;
  });
  const draw = () => { rows.forEach((r) => r.draw()); go.disabled = rows.filter((r) => r.on).length < 2; };
  draw();
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Wer spielt mit?'), el('p', {}, 'Tippe auf die Farbe deiner Karte. Zwei bis vier Spieler.'), list,
    el('div', { className: 'row' }, el('label', {}, 'Startgeld in Mio', money0), el('label', {}, 'Geld für „Los“ in Mio', go0)),
    el('label', { className: 'check' }, facing, 'Wir sitzen uns gegenüber (obere Felder drehen)'),
    el('div', { className: 'row' }, btn('Zurück', start), go))));
}

// ---- Spieltisch ----
const isTurned = (color) => {
  const i = game.players.findIndex((p) => p.color === color), n = game.players.length;
  return game.facing && (n === 4 ? i < 2 : i === 0);
};
function table() {
  if (!game) return start();
  show(el('section', { className: `screen table n${game.players.length}` },
    game.players.map((p) => btn([], () => actions(p.color), 'seat' + (isTurned(p.color) ? ' turned' : ''), { style: paint(p.color) })).map((b, i) => {
      const p = game.players[i];
      b.append(el('b', {}, p.name), el('strong', {}, money(p.balance)), el('span', {}, p.jail ? 'im Gefängnis' : 'Tippen für Aktionen'));
      return b;
    }),
    el('div', { className: 'center' },
      btn('Rückgängig', () => { if (undo(game)) { save(); table(); toast('Letzte Buchung zurückgenommen'); } }, '', { disabled: !game.undo.length }),
      btn('Menü', menu, 'dark'))));
}
function menu() {
  const nameOf = (c) => (c === BANK ? 'Bank' : player(game, c)?.name);
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Menü'),
    el('div', { className: 'row' }, btn('Zurück zum Spiel', table, 'dark'), btn('Startseite', start)),
    btn('Spiel beenden und abrechnen', settle),
    el('h2', {}, 'Letzte Buchungen'),
    game.log.length ? el('ul', { className: 'list' }, game.log.slice(-30).reverse().map((l) => el('li', {}, el('span', {}, `${l.why}: ${nameOf(l.from)} an ${nameOf(l.to)}`), el('b', {}, money(l.amount))))) : el('p', {}, 'Noch keine Buchungen.'))));
}

// Farbiges Blatt für einen Spieler, zu ihm gedreht.
function sheet(color, ...kids) {
  show(el('section', { className: 'screen sheet' + (isTurned(color) ? ' turned' : ''), style: paint(color) }, el('div', {}, kids)));
}
function actions(color) {
  const p = player(game, color);
  const pay = (why, to = BANK) => amount(color, why, (n) => settlePay(color, to, n, why));
  sheet(color,
    el('h2', {}, p.name), el('div', { className: 'big' }, money(p.balance)),
    p.jail && el('p', {}, `Du sitzt im Gefängnis. Ausbruchsversuche: ${p.tries} von ${MAX_TRIES}.`),
    el('div', { className: 'acts' },
      btn('Kaufen', () => pay('Kauf')),
      btn('Miete zahlen', () => choose(color, 'An wen zahlst du Miete?', (to) => pay('Miete', to))),
      btn(`Über „Los“: ${money(game.go)}`, () => settlePay(BANK, color, game.go, 'Los')),
      btn('Haus oder Hotel', () => pay('Bauen')),
      btn('Steuer oder Gebühr', () => pay('Gebühr')),
      btn('Geld von der Bank', () => amount(color, 'Von der Bank', (n) => settlePay(BANK, color, n, 'Bank'))),
      btn('Handel bezahlen', () => choose(color, 'An wen zahlst du?', (to) => pay('Handel', to))),
      btn('Ereignisfeld: Duell', () => choose(color, 'Gegen wen spielst du?', (to) => duel(color, to))),
      btn('Gefängnis', () => jail(color))),
    btn('Zurück', table, 'ghost'));
}
function choose(color, title, next) {
  const others = game.players.filter((p) => p.color !== color);
  if (others.length === 1) return next(others[0].color);
  sheet(color, el('h2', {}, title),
    el('div', { className: 'acts' }, others.map((p) => btn(p.name, () => next(p.color), '', { style: `background:${COLORS[p.color].bg};color:${COLORS[p.color].ink};border:3px solid #fff` }))),
    btn('Zurück', () => actions(color), 'ghost'));
}
function amount(color, title, next) {
  let text = '';
  const out = el('div', { className: 'big', 'aria-live': 'polite' }, '0');
  const press = (k) => {
    if (k === '⌫') text = text.slice(0, -1);
    else if (k === ',') { if (!text.includes(',')) text = (text || '0') + ','; }
    else if (text.replace(',', '').length < 6) text = text === '0' ? k : text + k;
    out.textContent = text || '0';
  };
  const done = (unit) => {
    const n = parseAmount(text.replace(/,$/, ''), unit);
    if (!n) return toast('Bitte einen gültigen Betrag eingeben');
    next(n);
  };
  sheet(color, el('h2', {}, title), out,
    el('div', { className: 'keys' }, [...'123456789', ',', '0', '⌫'].map((k) => btn(k, () => press(k), '', { 'aria-label': k === '⌫' ? 'Löschen' : k }))),
    el('div', { className: 'units' }, btn('Tausend', () => done('K')), btn('Millionen', () => done('M'))),
    btn('Zurück', () => actions(color), 'ghost'));
}

// ---- Bezahlen mit Karte ----
async function settlePay(from, to, n, why, apply = () => transfer(game, from, to, n, why)) {
  const who = from === BANK ? to : from, p = player(game, who);
  if (from !== BANK && p.balance < n) {
    beep(200, 150); toast(`Das reicht nicht: ${p.name} hat ${money(p.balance)}`, 2500); return actions(who);
  }
  const ok = await askCard({ expect: who, title: from === BANK ? 'Karte auflegen zum Kassieren' : 'Karte auflegen zum Bezahlen', sub: money(n) });
  if (!ok) return actions(who);
  if (apply()) { save(); beep(520, 780); table(); toast(from === BANK ? `${p.name} bekommt ${money(n)}` : `${p.name} zahlt ${money(n)}`); } else table();
}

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

// ---- Minispiele ----
async function duel(a, b) {
  show();
  const r = await fireflies(app, [player(game, b), player(game, a)]); // b oben, a unten
  if (r < 0) { table(); return toast('Gleichstand, niemand bekommt etwas', 2500); }
  settlePay(BANK, r === 0 ? b : a, PRIZE, 'Duell');
}
function jail(color) {
  const p = player(game, color);
  if (!p.jail) {
    return sheet(color, el('h2', {}, 'Ab ins Gefängnis?'), el('p', {}, 'Stell deine Figur ins Gefängnis. Geld für „Los“ gibt es nicht.'),
      btn('Ja, ich sitze', () => { setJail(game, color, true); save(); table(); }), btn('Zurück', () => actions(color), 'ghost'));
  }
  const free = (t) => { setJail(game, color, false); save(); beep(520, 660, 780); table(); toast(t); };
  sheet(color, el('h2', {}, 'Wie kommst du raus?'),
    p.tries >= MAX_TRIES && el('p', {}, 'Drei Versuche sind verbraucht. Jetzt hilft nur noch die Kaution.'),
    el('div', { className: 'acts' },
      btn('Ausbruch versuchen', async () => {
        show();
        if (await breakout(app)) return free(`${p.name} ist frei`);
        setJail(game, color, true, p.tries + 1); save(); table(); toast('Nächste Runde wieder');
      }, '', { disabled: p.tries >= MAX_TRIES }),
      btn('Pasch gewürfelt', () => free(`${p.name} ist frei`), '', { disabled: p.tries >= MAX_TRIES }),
      btn(`Kaution: ${money(BAIL)}`, () => settlePay(color, BANK, BAIL, 'Kaution', () => payBail(game, color, BAIL)))),
    btn('Zurück', () => actions(color), 'ghost'));
}
function practice() {
  const play = async (run) => { show(); await run(); practice(); };
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Minispiele üben'),
    el('p', {}, 'Nachtwache: Schleich mit Emil zum Tor. Halte den Bildschirm gedrückt und lass los, sobald die Eule die Augen öffnet.'),
    btn('Nachtwache spielen', () => play(() => breakout(app)), 'dark'),
    el('p', {}, 'Glühwürmchen: Zwei Spieler, jeder auf seiner Seite. Wer in 20 Sekunden mehr fängt, gewinnt. Wespen kosten einen Punkt.'),
    btn('Glühwürmchen spielen', () => play(() => fireflies(app, [{ name: 'Lila', color: 'lila' }, { name: 'Orange', color: 'orange' }])), 'dark'),
    btn('Zurück', start))));
}

// ---- Abrechnung ----
function settle() {
  const inputs = game.players.map((p) => ({ p, i: el('input', { type: 'text', inputMode: 'decimal', placeholder: '0', 'aria-label': `Besitz von ${p.name} in Mio` }) }));
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Was gehört wem?'), el('p', {}, 'Zählt den Wert eurer Straßen, Häuser und Hotels zusammen, in Millionen.'),
    inputs.map(({ p, i }) => el('label', { className: 'pick on', style: paint(p.color) }, el('span', { style: 'flex:1' }, `${p.name} (${money(p.balance)})`), el('span', { style: 'flex:1' }, i))),
    el('div', { className: 'row' }, btn('Zurück', menu), btn('Sieger zeigen', () => {
      const assets = {};
      for (const { p, i } of inputs) {
        const v = i.value.trim(); if (!v || v === '0') continue;
        const n = parseAmount(v, 'M'); if (!n) return toast('Bitte Beträge wie 4 oder 2,5 eingeben');
        assets[p.color] = n;
      }
      const list = ranking(game, assets), top = list.filter((p) => p.total === list[0].total);
      beep(520, 660, 780, 1040);
      show(el('section', { className: 'screen sheet', style: paint(list[0].color) }, el('div', {},
        el('p', {}, top.length > 1 ? 'Gleichstand' : 'Gewonnen hat'), el('h1', {}, top.map((p) => p.name).join(' und ')),
        el('ul', { className: 'list' }, list.map((p, n) => el('li', {}, el('span', {}, `${n + 1}. ${p.name}`), el('b', {}, money(p.total))))),
        btn('Neues Spiel', () => { game = null; save(); setup(); }), btn('Doch weiterspielen', table, 'ghost'))));
    }, 'dark')))));
}

start();
if ('serviceWorker' in navigator && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
