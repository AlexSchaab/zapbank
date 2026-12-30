import * as B from './bank.js';
import { CardReader, CODES, defaultScale } from './card.js';
import { drawEmil } from './games.js';
import { along, drawEdge, geometry, turned } from './rand.js';
import { guess, openMic } from './stimme.js';
import { RUFE, RUNDE, padsFor, playAll as startAll, seatsFor } from './runde.js';
import { sneeze, toot } from './laute.js';
import { GAMES, CALM, ARCADE, MODERN, PHYSIK, AUSBRUCH, STIMME, NEIGUNG, KOOP, OLYMPIA, LEVELS, levelOf, play as startPlay, wide, IMPOSSIBLE } from './play.js';
import { ladderOf } from './stimmspiele.js';
import { opening } from './auftakt.js';
import { LIMIT, distance, drawSig, enough, flyAway, matches, signPad, valid } from './scheck.js';
import { hasTilt, openTilt } from './neigung.js';

const VERSION = 45; // immer zusammen mit CACHE in sw.js erhöhen
const { COLORS, CARDS, EXTRA, BANK, FIELDS, GROUPS, MAX_TRIES, money, parseAmount, player, current } = B;
const BAIL = 500, PRIZE = 1000, UNIT = 100, ADULT = 30;
const app = document.getElementById('app'), toastEl = document.getElementById('toast');

// ---- Speicher ----
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('zapbank.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('zapbank.' + k, JSON.stringify(v)); } catch { /* privater Modus */ } },
};
let game = store.get('game', null);
if (game?.v !== 2) game = null; // Spielstände der ersten Fassung passen nicht mehr
if (game && !game.mem) Object.assign(game, { mem: true, played: [...new Set([...(game.played || []), ...store.get('recent', [])])] }); // Ältere Partien kennen ihre gespielten Minispiele noch nicht vollständig
// Was auf den Besitzkarten steht, gibt man einmal ein. Danach weiß es die App.
const board = { fields: {}, house: {}, station: [], price: {}, ...store.get('board', {}) };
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
  toastEl.textContent = text; toastEl.className = `on ${game && app.querySelector('.table,.sheet,.scan') ? face(current(game).color) : ''}`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
}
let audio, quiet;
// Ein laufender AudioContext hält die Tonausgabe wach und kostet auch in der Stille Akku. Darum schläft er kurz nach dem letzten Ton ein.
function wakeSound(ms = 5000) {
  audio ??= new AudioContext(); audio.resume(); clearTimeout(quiet); quiet = setTimeout(() => audio.suspend().catch(() => {}), ms);
  return audio;
}
function beep(...notes) {
  try {
    wakeSound();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * 0.1;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.16, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.18);
    });
  } catch { /* ohne Ton weiter */ }
}
// Kasse: kurzes Rattern, dann die Glocke
function kaching() {
  try {
    wakeSound(); const now = audio.currentTime;
    const noise = audio.createBuffer(1, audio.sampleRate * 0.06, audio.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    [0, 0.07].forEach((at, i) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = i ? 3800 : 2200; f.Q.value = 1.2; g.gain.value = 0.9; n.connect(f).connect(g).connect(audio.destination); n.start(now + at); });
    [[0.13, 1], [0.24, 0.8]].forEach(([at, v]) => [[2093, 0.16, 0.9], [2637, 0.1, 0.7], [4186, 0.09, 0.55], [5588, 0.05, 0.35], [7040, 0.03, 0.2]].forEach(([f, a, len]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = now + at; o.frequency.value = f * (v < 1 ? 1.122 : 1); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
    }));
  } catch { /* ohne Ton weiter */ }
}
// Quaken: ein tiefer, schnarrender Ton in zwei kurzen Stößen
function croak(f) {
  try {
    wakeSound();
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
const noise = (make) => { try { wakeSound(); const g = audio.createGain(); g.gain.value = 0.8; g.connect(audio.destination); make(audio, g, audio.currentTime + 0.02); } catch { /* ohne Ton weiter */ } };
const sound = (v, kind) => (kind === 'quak' ? croak(v) : kind === 'hatschi' ? noise(sneeze) : kind === 'pups' ? noise(toot) : kind === 'say' ? speak(v) : beep(v));
// Während der Partie bleibt der Bildschirm an, er ist aber der größte Verbraucher. Fasst fünf Minuten lang niemand das Gerät an, darf es einschlafen.
let lock = null, idle, asking = false;
async function stayAwake() {
  clearTimeout(idle); idle = setTimeout(() => { lock?.release().catch(() => {}); lock = null; }, 5 * 60_000);
  if (asking || (lock && !lock.released) || !navigator.wakeLock) return;
  asking = true; try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } asking = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && game) stayAwake(); });
addEventListener('pointerdown', () => { if (game) stayAwake(); }, true);

// ---- Startseite ----
function start() {
  frame?.settle(); // hier darf man das Gerät noch andersherum hinlegen
  const cv = el('canvas', { onclick: overture }); // Emil antippen spielt den Auftakt noch einmal
  show(el('section', { className: 'screen start' }, el('div', {},
    cv, el('h1', {}, 'ZapBank'),
    el('p', {}, 'Inoffizielle Begleit-App für die Monopoly Zapped Edition'),
    game && btn('Weiterspielen', table, 'dark'),
    btn('Neues Spiel', setup, game ? '' : 'dark'),
    btn('119 Minispiele üben', practice),
    btn('Karten und Unterschrift testen', cardTest), fresh && fits() && btn(`Version ${fresh.version} laden`, () => update(false)), el('small', { className: 'about' }, 'Fanprojekt, nicht mit Hasbro verbunden · ', el('b', {}, `Version ${VERSION}`)), !fresh && search && btn('Nach Updates suchen', search, 'small'))));
  const q = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext('2d');
  cv.width = w * q; cv.height = h * q; c.scale(q, q);
  const k = h / 130;
  c.fillStyle = '#efe9f2'; c.beginPath(); c.ellipse(w / 2, h - 8, w * 0.36, 8, 0, 0, 7); c.fill();
  CARDS.map((k) => COLORS[k]).forEach((p, i) => { // vier Karten als Fächer hinter Emil
    c.save(); c.translate(w / 2, h - 10); c.rotate((i - 1.5) * 0.5); c.fillStyle = p.bg; c.beginPath(); c.roundRect(-24 * k, -112 * k, 48 * k, 76 * k, 7 * k); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-16 * k, -102 * k, 14 * k, 10 * k); c.restore();
  });
  drawEmil(c, w / 2 - 6 * k, h - 8, k);
  offerUpdate();
}

// ---- Sitzplätze ----
// Seiten im Uhrzeigersinn: 0 unten, 1 links, 2 oben, 3 rechts. Das ist zugleich die Drehung des Textes in Vierteln.
// at ist die Stelle an der Kante von 0 bis 1. Dreht das Gerät die Anzeige, wandern die Plätze mit.
const frame = location.hash === '#spiel' && window.parent !== window ? window.parent.rahmen : null; // hält das Querformat fest
// Drehung ab Hochformat, für den Neigungssensor
const upright = () => frame?.upright?.() ?? (typeof window.orientation === 'number' ? (window.orientation + 360) % 360 : screen.orientation?.angle ?? 0);
const angleNow = () => frame?.angle() ?? screen.orientation?.angle ?? 0;
function seatOf(p) {
  if (!game?.fixed || !p?.seat) return null;
  let { side, at } = p.seat;
  for (let k = (((angleNow() - game.angle) / 90) % 4 + 4) % 4; k > 0; k--) { if (side % 2 === 0) at = 1 - at; side = (side + 3) % 4; }
  return { side, at };
}
const turnOf = (color) => (game ? seatOf(player(game, color))?.side ?? 0 : 0); // beim Üben gibt es kein Spiel
const face = (color) => `r${game ? turnOf(color) : 0}`;
// Reihenfolge rund um den Tisch, im Uhrzeigersinn ab oben links
const around = ({ side, at }) => [2 + 1 - at, 3 + 1 - at, at, 1 + at][side];

// ---- Zusatzfunktionen: beim Start und im Menü an- und ausschaltbar, die letzte Wahl wird gemerkt ----
const OPTIONS = [
  ['casino', 'Casino mit Leveln', 'Vor dem Würfeln darf jeder einmal zocken. Wer gewinnt, steigt auf.', false],
  ['los', 'Casino bei „Los“', 'Statt des Casinos mit Leveln: Wer über „Los“ kommt, nimmt sein Geld oder zockt mit einem freien Einsatz bis 5 Millionen.', false],
  ['sonder', 'Sonderereignisse', 'Ab und zu spielen nach einem Zug alle gleichzeitig, und es geht um etwas. Das macht die Partie schneller.', true],
  ['minis', 'Minispiele auf Ereignisfeldern', 'Aus: Emil bringt dort einfach Geld oder eine Rechnung.', true],
  ['koop', 'Koop-Spiele', 'Ab und zu löst du auf einem Ereignisfeld eine Aufgabe zusammen mit jemandem. Schafft ihr es, bekommen beide Geld. Allein hilft dir Emil.', true],
  ['olympia', 'Olympia', 'Auf Ereignisfeldern und Frei Parken trittst du manchmal gegen drei Computer an. Der Sieger zahlt nichts, der Letzte richtig viel.', true],
  ['stimme', 'Spiele mit der Stimme', 'Rufen und Töne machen. Klappt nur, wenn die anderen dabei leise sind. Das Mikrofon hört nur in diesen Spielen zu, nichts verlässt das Gerät.', false],
  ['neigung', 'Spiele mit Neigung', 'Nur wenn jemand allein spielt: Du nimmst das Gerät in die Hand und kippst es. Danach legst du es zurück aufs Brett.', true],
  ['endspurt', 'Endspurt', 'Ist die gewählte Spielzeit um, geht es um immer mehr Geld, bis jemand gewinnt.', true],
  ['gluck', 'Glücksfeld Frei Parken', 'Wer hinten liegt, kann viel gewinnen. Wer führt, muss um seinen Besitz spielen.', true],
  ['rand', 'Brett am Bildschirmrand', 'Das Gerät liegt in der Brettmitte und zeigt auf die echten Felder.', true],
];
if (!store.get('leise', false)) { const o = store.get('options', null); if (o) store.set('options', { ...o, stimme: false }); store.set('leise', true); } // Seit Version 24 sind Stimmspiele von Haus aus aus, einmalig auch bei gemerkter Auswahl
const lastOptions = () => Object.fromEntries(OPTIONS.map(([k, , , d]) => [k, store.get('options', {})[k] ?? d]));
const opt = (k) => game.options?.[k] ?? OPTIONS.find((o) => o[0] === k)[3];
const switches = (values, change) => el('div', { className: 'opts' }, OPTIONS.map(([k, name, text]) => el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: values[k], 'data-opt': k, onchange: (e) => { values[k] = e.target.checked; const other = { casino: 'los', los: 'casino' }[k]; if (other && values[k]) { values[other] = false; e.target.closest('.opts').querySelector(`[data-opt=${other}]`).checked = false; } store.set('options', { ...values }); change?.(k); } }), el('span', {}, el('b', {}, name), el('small', {}, text)))));

// ---- Lage auf dem echten Brett ----
let aim = null; // Feld, auf das der Pfeil zeigt, wenn es nicht das eigene ist
const lageNow = () => { const l = store.get('lage', null); return l?.size && (!game || (game.fixed && opt('rand'))) ? turned(l, angleNow()) : null; };
const geo = (l) => geometry(l, innerWidth, innerHeight, scale);
const edge = () => el('canvas', { className: 'rand', 'aria-hidden': 'true' });
const colorOfPlayer = (c) => COLORS[c].bg;
const paintEdge = (cv, l, more) => drawEdge(cv, geo(l), { props: game?.props, owner: colorOfPlayer, ...more });
// Das Brett am Rand: alle Figuren, und ein Pfeil auf das Feld dessen, der gerade dran ist
function rim(color, size) {
  const l = lageNow(), p = game && current(game); if (!l || !p) return null;
  const cv = edge(), i = aim ?? p.pos;
  paintEdge(cv, l, { tokens: B.alive(game).filter((k) => k !== p || color !== p.color).map((k) => ({ i: k.pos, color: COLORS[k.color].bg })), arrow: color === p.color ? { i, color: COLORS[p.color].bg, size } : null }); return cv;
}
// Einmal einstellen: Gerät in die Mitte legen, Brett drehen, Größe und Versatz anpassen
function align(next) {
  const l = lageNow() || { size: 47.5, rot: 0, dx: 0, dy: 0 }; l.angle = angleNow();
  const cv = edge(), size = el('strong'), warn = P(''), label = el('p', { role: 'status' }); let run = null, tour = 0;
  const draw = () => {
    size.textContent = `${String(l.size).replace('.', ',')} cm`; warn.textContent = l.size * 7.5 < Math.max(innerWidth, innerHeight) / scale + 17 ? 'Achtung: So groß wäre das Gerät, dass es Felder verdeckt.' : '';
    paintEdge(cv, l, { props: {}, arrow: { i: run ? tour : 0, color: run ? '#1d5fbf' : '#d8322f' } });
    label.textContent = run ? nameOf(tour) : 'Der rote Pfeil muss auf „Los“ zeigen.';
  };
  const stop = () => { clearInterval(run); run = null; };
  const grow = (n) => { l.size = Math.min(80, Math.max(25, l.size + n)); draw(); };
  const test = btn('Alle Felder abfahren', () => { if (run) stop(); else { tour = 0; run = setInterval(() => { if (!cv.isConnected) return stop(); tour = (tour + 1) % 40; if (!tour) stop(); draw(); }, 700); } draw(); });
  let grab = null;
  const box = el('section', { className: 'screen align',
    onpointerdown: (e) => { if (!e.target.closest('.panel')) { grab = [e.clientX, e.clientY, l.dx, l.dy]; box.setPointerCapture(e.pointerId); } },
    onpointermove: (e) => { if (grab) { l.dx = Math.max(-60, Math.min(60, grab[2] + (e.clientX - grab[0]) / scale)); l.dy = Math.max(-60, Math.min(60, grab[3] + (e.clientY - grab[1]) / scale)); draw(); } },
    onpointerup: () => { grab = null; }, onpointercancel: () => { grab = null; } },
  el('div', { className: 'panel' }, el('h2', {}, 'Gerät in die Brettmitte legen'), label, btn('Brett weiterdrehen', () => { l.rot = (l.rot + 1) % 4; draw(); }),
    P('Wie lang ist eine Kante deines Bretts?'), el('div', { className: 'row step' }, btn('−', () => grow(-0.5), '', { 'aria-label': 'Kleiner' }), size, btn('+', () => grow(0.5), '', { 'aria-label': 'Größer' })), warn,
    P('Die Felder am Rand sollen zu den echten Feldern daneben passen. Zieh sie auf der weißen Fläche mit dem Finger zurecht.'), test,
    el('div', { className: 'row' }, btn('Ohne Brett', () => { stop(); game.options = { ...lastOptions(), ...game.options, rand: false }; store.set('options', game.options); save(); next(); }), btn('Fertig', () => { stop(); store.set('lage', l); next(); }, 'dark'))));
  show(box, cv); draw();
}

// ---- Neues Spiel ----
function setup() {
  let speed = B.TEMPO[store.get('tempo', 0)] ? store.get('tempo', 0) : 0;
  const old = store.get('people', {}), SEATS = [{ side: 2, at: 0.5 }, { side: 0, at: 0.5 }, { side: 1, at: 0.5 }, { side: 3, at: 0.5 }, { side: 0, at: 0.8 }, { side: 2, at: 0.2 }];
  let six = store.get('sechs', false); // Experiment: zwei weitere Spieler ohne Karte
  const rows = Object.entries(COLORS).map(([color, c], i) => ({ color, c, extra: EXTRA.includes(color), sig: valid(old[color]?.sig) ? old[color].sig : null, on: old[color]?.on ?? i < 2, name: old[color]?.name || c.name, age: old[color]?.age || '', seat: old[color]?.seat || SEATS[i] }));
  const active = () => rows.filter((r) => r.on && (six || !r.extra));
  let fixed = store.get('fixed', Math.min(innerWidth, innerHeight) >= 600), chosen = active()[0] || rows[0];
  const money0 = el('input', { type: 'text', inputMode: 'decimal', value: store.get('money', ['15', '2'])[0] });
  const go0 = el('input', { type: 'text', inputMode: 'decimal', value: store.get('money', ['15', '2'])[1] }), options = lastOptions();
  const go = btn('Los geht’s', async () => {
    const ps = active(), s = parseAmount(money0.value.trim(), 'M'), g = parseAmount(go0.value.trim(), 'M');
    if (!s || !g) return toast('Bitte Beträge wie 15 oder 2,5 eingeben');
    if (ps.some((r) => r.age && !(+r.age >= 1 && +r.age <= 120))) return toast('Bitte das Alter in Jahren eingeben');
    for (const r of ps) if (r.extra && !r.sig && !(await r.sign())) return; // ohne Unterschrift kein Scheck
    store.set('people', Object.fromEntries(rows.map((r) => [r.color, { on: r.on, name: r.name.trim(), age: +r.age || '', seat: r.seat, ...(r.sig && { sig: r.sig }) }]))); store.set('fixed', fixed); store.set('money', [money0.value.trim(), go0.value.trim()]);
    if (fixed) ps.sort((a, b) => around(a.seat) - around(b.seat));
    game = B.newGame(ps.map((r) => ({ color: r.color, name: r.name.trim() || r.c.name, age: +r.age || ADULT, seat: r.seat, sig: r.extra ? r.sig : null })), { start: s, go: g, fixed, angle: angleNow(), options, tempo: speed, first: Math.floor(Math.random() * ps.length) }); Object.assign(game, { mem: true, played: [], clock: 0 });
    note = ''; save(); stayAwake();
    const go2 = () => { table(); toast(`${current(game).name} fängt an`, 2500); };
    if (fixed && options.rand && !store.get('lage', null)?.size && Math.min(innerWidth, innerHeight) >= 600) align(go2); else go2();
  }, 'dark');
  // Kleines Bild des Geräts: Namen an den Rand ziehen, oder erst den Namen und dann den Rand antippen
  let grab = null;
  const place = (e) => {
    const b = device.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, d = [1 - y, x, y, 1 - x], side = d.indexOf(Math.min(...d));
    chosen.seat = { side, at: Math.min(0.95, Math.max(0.05, side % 2 ? y : x)) }; drawPlan();
  };
  const device = el('div', { className: 'device', style: `aspect-ratio:${innerWidth}/${innerHeight};width:min(100%,${Math.round((300 * innerWidth) / innerHeight)}px)`,
    onpointerdown: (e) => { const c = e.target.closest('.chip'); if (c) { chosen = rows.find((r) => r.color === c.dataset.color); grab = e; drawPlan(); } else place(e); device.setPointerCapture(e.pointerId); },
    onpointermove: (e) => { if (grab && Math.hypot(e.clientX - grab.clientX, e.clientY - grab.clientY) > 8) place(e); }, onpointerup: () => { grab = null; }, onpointercancel: () => { grab = null; } });
  const plan = el('div', { className: 'plan' }, P('Wer sitzt wo? Zieh jeden Namen an den Rand, an dem er sitzt. Text und Karte richten sich danach, das Gerät bleibt einfach liegen.'), device);
  const lies = btn('Gerät liegt in der Mitte', () => { fixed = true; draw(); }), moves = btn('Wir geben es herum', () => { fixed = false; draw(); });
  const list = rows.map((r) => {
    const t = btn('', () => { r.on = !r.on; if (r.on) chosen = r; else if (chosen === r) chosen = active()[0] || r; draw(); });
    const level = el('small');
    const age = () => { level.textContent = `Minispiele: ${LEVELS[levelOf(+r.age || ADULT)]}`; };
    const box = el('div', { className: 'pick', style: paint(r.color) }, t,
      el('div', { className: 'who' },
        el('input', { type: 'text', value: r.name, maxLength: 14, 'aria-label': `Name für ${r.c.name}`, oninput: (e) => { r.name = e.target.value; drawPlan(); } }),
        el('input', { type: 'text', inputMode: 'numeric', value: r.age, maxLength: 3, placeholder: 'Alter', 'aria-label': `Alter für ${r.c.name}`, oninput: (e) => { r.age = e.target.value.trim(); age(); } }), level));
    if (r.extra) {
      const cv = el('canvas', { ariaHidden: 'true' }), text = el('span'), b = btn([cv, text], () => r.sign(), 'signed'); box.append(b);
      r.sign = async () => { const s = await askSignature(r.name.trim() || r.c.name, r.color); if (s) { r.sig = s; r.draw(); } return s; };
      r.mark = () => { text.textContent = r.sig ? 'Neu unterschreiben' : 'Unterschrift eingeben'; cv.hidden = !r.sig; if (!r.sig) return; const c = cv.getContext('2d'); cv.width = 240; cv.height = 80; drawSig(c, r.sig, 240, '#1b2a6b', 4); };
    }
    age();
    r.draw = () => { box.hidden = r.extra && !six; r.mark?.(); box.classList.toggle('on', r.on); t.textContent = r.on ? 'Dabei' : r.c.name; t.setAttribute('aria-pressed', r.on); };
    return box;
  });
  const drawPlan = () => device.replaceChildren(el('span', {}, 'Bildschirm'), ...active().map((r) => {
    const { side } = r.seat, same = active().filter((k) => k.seat.side === side).sort((a, b) => a.seat.at - b.seat.at), at = ((same.indexOf(r) + 0.5) / same.length) * 100;
    const b = btn(r.name.trim() || r.c.name, () => { chosen = r; }, `chip s${side}${r === chosen ? ' sel' : ''}`, { style: `${paint(r.color)};${side % 2 ? 'top' : 'left'}:${at}%`, 'aria-pressed': r === chosen }); b.dataset.color = r.color; return b;
  }));
  // Zahnrad: wie schnell die Partie vorbei sein soll
  const gear = btn('', () => { tempo.hidden = !tempo.hidden; gear.setAttribute('aria-expanded', String(!tempo.hidden)); }, 'gear', { ariaExpanded: 'false' }), tempo = el('div', { className: 'tempo', hidden: true });
  const lasts = (t) => { const q = Math.round(t.mins[Math.max(2, active().length)] / 15), h = Math.floor(q / 4), part = ['', '¼', '½', '¾'][q % 4]; return `etwa ${h}${part} ${q === 4 ? 'Stunde' : 'Stunden'}`; };
  const drawTempo = () => {
    gear.replaceChildren(el('span', { ariaHidden: 'true' }, '⚙\uFE0E'), el('span', {}, el('b', {}, `Tempo: ${B.TEMPO[speed].name}`), el('small', {}, lasts(B.TEMPO[speed]))));
    tempo.replaceChildren(P('Wie schnell soll das Spiel vorbei sein? Je schneller, desto härter werden Sonderereignisse, Ereignisfelder, Steuern und Mieten. Die Minispiele selbst bleiben gleich schwer.'),
      ...B.TEMPO.map((t, i) => btn([el('b', {}, t.name), el('span', {}, lasts(t)), el('small', {}, t.text)], () => { speed = i; store.set('tempo', i); drawTempo(); }, i === speed ? 'dark' : '', { ariaPressed: String(i === speed) })),
      el('small', {}, 'Die Zeiten sind aus simulierten Partien geschätzt, bis nur noch einer übrig ist.'));
  };
  const intro = P(''), crowd = el('label', { className: 'check six' }, el('input', { type: 'checkbox', checked: six, onchange: (e) => {
    six = e.target.checked; store.set('sechs', six); if (six && !rows.some((r) => r.extra && r.on)) rows.forEach((r) => { if (r.extra) r.on = true; }); if (!active().includes(chosen)) chosen = active()[0] || rows[0]; draw();
  } }), el('span', {}, el('b', {}, '6-Spieler-Modus ', el('em', {}, 'Experiment')), el('small', {}, 'Zwei Spieler mehr, Rot und Türkis. Für sie gibt es keine Bankkarte: Sie zahlen mit Schecks und unterschreiben auf dem Bildschirm. Ab fünf Spielern wird die Partie härter, damit sie nicht ewig dauert.')));
  const draw = () => { drawTempo(); rows.forEach((r) => r.draw()); intro.textContent = `Tippe auf die Farbe deiner Karte. Zwei bis ${six ? 'sechs' : 'vier'} Spieler. Das Alter bestimmt, wie schwer die Minispiele sind. Ohne Alter spielst du wie ein Erwachsener.`; go.disabled = active().length < 2; plan.hidden = !fixed; lies.classList.toggle('dark', fixed); moves.classList.toggle('dark', !fixed); drawPlan(); };
  draw();
  show(el('section', { className: 'screen page' }, el('div', {},
    el('header', { className: 'top' }, el('h2', {}, 'Wer spielt mit?'), gear), tempo, intro, el('div', { className: 'opts' }, crowd), list,
    el('div', { className: 'row' }, lies, moves), plan,
    el('h2', {}, 'Was ist dabei?'), switches(options),
    el('div', { className: 'row' }, el('label', {}, 'Startgeld in Mio', money0), el('label', {}, 'Geld für „Los“ in Mio', go0)),
    el('div', { className: 'row' }, btn('Zurück', start), go))));
}

// ---- Spieltisch ----
const where = (p) => (p.out ? 'ausgeschieden' : p.jail ? 'im Gefängnis' : p.pos === B.JAIL ? 'nur zu Besuch' : nameOf(p.pos));
function table() {
  if (!game) return start();
  const me = current(game), around = rim(me.color, 0.55), cv = around ? null : el('canvas', { className: 'ring', role: 'img', 'aria-label': 'Spielbrett mit allen Figuren' });
  const box = layout(game.players, (p) => el('button', {
    type: 'button', className: 'seat' + (p === me ? ' now' : ''), style: paint(p.color), disabled: p.out, onclick: () => (p === me || game.party ? turn() : actions(p.color)),
  }, el('div', {}, el('b', {}, p.name), el('strong', {}, money(p.balance)), el('span', {}, where(p) + (opt('casino') && !p.out ? `, Casino-Level ${B.casinoOf(p).level}` : '')), p === me && el('em', {}, 'Du bist dran'))),
  el('div', { className: 'mid', id: 'mitte' },
    btn('Rückgängig', () => { const { played, clock, told, warned } = game; if (B.undo(game)) { Object.assign(game, { played, clock, told, warned }); // was schon war, bleibt: gespielte Spiele und die Uhr
      note = ''; save(); table(); toast('Letzter Schritt zurückgenommen'); } }, '', { disabled: !game.undo.length }),
    cv, btn('Menü', menu, 'dark')));
  if (around) { box.classList.add('rim'); show(box, around); } else { show(box); drawBoard(cv); }
  offerUpdate();
}
// Verteilt die Felder der Spieler um die Mitte: an ihre Plätze oder, ohne feste Plätze, oben und unten.
function layout(players, cell, mid) {
  const n = players.length, make = (p) => { const b = cell(p); b.classList.add(face(p.color)); return b; };
  if (!game.fixed) { const top = n > 4 ? 3 : n === 4 ? 2 : 1; return el('section', { className: `screen table n${n}` }, players.slice(0, top).map(make), mid, players.slice(top).map(make)); }
  const strips = [0, 1, 2, 3].map((side) => players.filter((p) => seatOf(p).side === side).sort((a, b) => seatOf(a).at - seatOf(b).at)), has = strips.map((l) => l.length > 0);
  const strip = (side) => has[side] && el('div', { className: `strip s${side}` }, strips[side].map(make));
  const box = el('section', { className: 'screen table fixed' + (has[1] || has[3] ? ' ends' : ''), style: `grid-template-rows:${has[2] ? '1fr' : '0'} ${has[0] || has[2] ? 'auto' : '1fr'} ${has[0] ? '1fr' : '0'};grid-template-columns:${has[1] ? '1fr' : '0'} ${has[1] || has[3] ? 'auto' : '1fr'} ${has[3] ? '1fr' : '0'}` });
  box.append(...[strip(2), strip(1), mid, strip(3), strip(0)].filter(Boolean)); return box;
}
// Spielbrett: 40 Felder im Viereck, „Los“ unten rechts, dann im Uhrzeigersinn. Einheit ist ein Zwölftel der Kante.
function fieldRect(i) {
  const side = Math.floor(i / 10), n = i % 10, a = n ? 10.5 - n : 10.5, w = n ? 1 : 1.5;
  return [[a, 10.5, w, 1.5], [0, a, 1.5, w], [n ? 12 - a - 1 : 0, 0, w, 1.5], [10.5, n ? 12 - a - 1 : 0, 1.5, w]][side];
}
// walk: { from, n, at } zeigt den Weg der Figur, die gerade zieht
function drawBoard(cv, walk) {
  const q = Math.min(devicePixelRatio || 1, 2), s = cv.clientWidth, c = cv.getContext('2d'), z = s / 12;
  cv.width = cv.height = s * q; c.scale(q * z, q * z);
  c.beginPath(); c.roundRect(0.05, 0.05, 11.9, 11.9, 0.84); c.clip(); // runde Ecken, außen bleibt es durchsichtig
  c.fillStyle = '#dcefe0'; c.fillRect(0, 0, 12, 12);
  if (!walk) { // eigenes Muster: Farbstrahlen in den vier Kartenfarben und Emil in der Mitte
    c.save(); c.beginPath(); c.rect(1.5, 1.5, 9, 9); c.clip(); c.globalAlpha = 0.16;
    CARDS.map((k) => COLORS[k]).forEach((p, i) => { for (let k = 0; k < 2; k++) { const g = ((i + k * 4) * Math.PI) / 4 + 0.2; c.fillStyle = p.bg; c.beginPath(); c.moveTo(6, 6); c.arc(6, 6, 8, g, g + Math.PI / 8); c.fill(); } });
    c.globalAlpha = 0.4; drawEmil(c, 5.8, 8, 0.036); c.restore();
  }
  const plain = { L: '#ffd23e', E: '#fff', T: '#fff', J: '#f4b27a', F: '#fff', X: '#f4b27a' }, sign = { L: 'LOS', E: '?', T: '%', F: 'P', X: '!' };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  FIELDS.forEach((f) => {
    const [x, y, w, h] = fieldRect(f.i), side = Math.floor(f.i / 10), o = game.props[f.i];
    c.fillStyle = f.own ? (f.street ? '#fff' : GROUPS[f.t][1]) : plain[f.t]; c.fillRect(x, y, w, h);
    const bar = (at, d, col) => { c.fillStyle = col; c.fillRect(...[[x, y + at, w, d], [x + w - at - d, y, d, h], [x, y + h - at - d, w, d], [x + at, y, d, h]][side]); };
    if (f.street) bar(0, 0.5, GROUPS[f.t][1]);
    if (o) bar(1.08, 0.42, COLORS[o.owner].bg);
    if (o?.houses) { const n = o.houses === 5 ? 1 : o.houses; for (let k = 0; k < n; k++) { const d = o.houses === 5 ? 0.5 : (k + 0.5) / n; c.fillStyle = '#1b1420'; const [hx, hy] = [[x + w * d, y + 0.25], [x + w - 0.25, y + h * d], [x + w * d, y + h - 0.25], [x + 0.25, y + h * d]][side], e = o.houses === 5 ? 0.17 : 0.1; c.fillRect(hx - e - 0.03, hy - e - 0.03, e * 2 + 0.06, e * 2 + 0.06); c.fillStyle = o.houses === 5 ? '#ff5a4a' : '#5ee08a'; c.fillRect(hx - e, hy - e, e * 2, e * 2); } }
    if (f.t === 'J') { c.strokeStyle = '#1b1420'; c.lineWidth = 0.09; c.strokeRect(x + 0.45, y + 0.25, 0.8, 0.8); for (const k of [0.65, 0.85, 1.05]) { c.beginPath(); c.moveTo(x + k, y + 0.25); c.lineTo(x + k, y + 1.05); c.stroke(); } }
    if (sign[f.t]) { c.fillStyle = '#1b1420'; c.font = `800 ${f.t === 'L' ? 0.55 : 0.75}px Rubik,sans-serif`; c.fillText(sign[f.t], x + w / 2, y + h / 2 + 0.04); }
    const step = walk ? (f.i - walk.from + 40) % 40 : 0;
    c.strokeStyle = '#1b1420'; c.lineWidth = 0.05; c.strokeRect(x, y, w, h);
    if (step === walk?.n && step) { c.strokeStyle = '#d8322f'; c.lineWidth = 0.16; c.strokeRect(x + 0.08, y + 0.08, w - 0.16, h - 0.16); }
  });
  if (walk) { c.fillStyle = COLORS[current(game).color].bg; c.globalAlpha = 0.92; c.fillRect(1.5, 1.5, 9, 9); c.globalAlpha = 1; c.strokeStyle = '#1b1420'; c.lineWidth = 0.05;
    // Der Weg läuft als Band innen an den Feldern entlang, damit ihre Farben sichtbar bleiben
    for (let k = 1; k <= walk.n; k++) { const i = (walk.from + k) % 40, [x, y, w, h] = fieldRect(i), r = i % 10 ? [[x, 10.1, w, 0.4], [1.5, y, 0.4, h], [x, 1.5, w, 0.4], [10.1, y, 0.4, h]][Math.floor(i / 10)] : [x ? 10.1 : 1.5, y ? 10.1 : 1.5, 0.4, 0.4]; c.fillStyle = k <= walk.at ? '#ffd23e' : '#fff'; c.fillRect(...r); c.strokeRect(...r); } }
  c.lineWidth = 0.14; c.beginPath(); c.roundRect(0.07, 0.07, 11.86, 11.86, 0.82); c.strokeStyle = '#1b1420'; c.stroke();
  const me = current(game), list = B.alive(game).map((p) => (walk && p === me ? { ...p, pos: (walk.from + walk.at) % 40, me: true } : { ...p, me: p === me }));
  for (const p of [...list.filter((x) => !x.me), ...list.filter((x) => x.me)]) { // wer dran ist, liegt obenauf
    const [x, y, w, h] = fieldRect(p.pos), same = list.filter((k) => k.pos === p.pos), n = same.indexOf(p), off = same.length > 1 ? 0.36 : 0, r = p.me ? 0.52 : 0.4;
    const full = same.length > 4, px = x + w / 2 + (full ? (n % 3 - 1) * 0.4 : off * (n % 2 ? 1 : -1)), py = y + h / 2 + (full ? off * (n > 2 ? 1 : -1) : same.length > 2 ? off * (n > 1 ? 1 : -1) : 0);
    c.fillStyle = p.me ? '#ffd23e' : '#fff'; c.beginPath(); c.arc(px, py, r + 0.12, 0, 7); c.fill(); c.fillStyle = '#1b1420'; c.beginPath(); c.arc(px, py, r + 0.04, 0, 7); c.fill(); c.fillStyle = COLORS[p.color].bg; c.beginPath(); c.arc(px, py, r - 0.04, 0, 7); c.fill();
  }
}
function menu() {
  const who = (c) => (c === BANK ? 'Bank' : player(game, c)?.name);
  show(el('section', { className: 'screen page' }, el('div', {},
    el('h2', {}, 'Menü'),
    el('div', { className: 'row' }, btn('Zurück zum Spiel', table, 'dark'), btn('Startseite', start)),
    game.clock > 0 && P(`Gespielt: ${span(game.clock)} von etwa ${span(B.limitOf(game))}${game.final ? `, Endspurt Stufe ${game.final}` : ''}`),
    btn('Spiel beenden und Sieger zeigen', finish),
    el('h2', {}, 'Was ist dabei?'), switches(game.options = { ...Object.fromEntries(OPTIONS.map(([k]) => [k, opt(k)])) }, (k) => { save(); if (k === 'rand') menu(); }),
    game.fixed && opt('rand') && [el('h2', {}, 'Gerät auf dem Brett'), P('Liegt das Gerät in der Mitte des Bretts, zeigen Pfeile am Rand auf die echten Felder.'), btn(lageNow() ? 'Neu ausrichten' : 'Ausrichten', () => align(table))],
    frame && [el('h2', {}, 'Querformat'), P('Das Bild bleibt im Querformat, auch wenn du das Gerät drehst.'), btn('Sperre ausschalten', () => { store.set('quer', false); reload(); })],
    store.get('quer', true) === false && [el('h2', {}, 'Querformat'), btn('Bild im Querformat festhalten', () => { store.set('quer', true); reload(); })],
    versionPart(),
    btn('Preise und Mieten ändern', () => allValues(current(game).color, menu)),
    el('h2', {}, 'Letzte Buchungen'),
    game.log.length ? el('ul', { className: 'list' }, game.log.slice(-30).reverse().map((l) => el('li', {}, el('span', {}, `${l.why}: ${who(l.from)} an ${who(l.to)}`), el('b', {}, money(l.amount))))) : el('p', {}, 'Noch keine Buchungen.'))));
}

// ---- Blätter: ein Bildschirm in der Farbe eines Spielers, zu ihm gedreht ----
function sheet(color, ...kids) {
  show(el('section', { className: `screen sheet ${face(color)}`, style: paint(color) }, el('div', {}, kids)), rim(color) || '');
  if (app.children[1]) app.firstChild.classList.add('rim');
}
const tile = (i) => el('div', { className: 'tile', style: `--c:${FIELDS[i].own ? GROUPS[FIELDS[i].t][1] : '#1b1420'}` }, nameOf(i));
const colorBtn = (p, onclick) => btn(p.name, onclick, 'colored', { style: paint(p.color) });
// Eine Frage mit mehreren Antworten. options: [Text, Wert, Klasse]
const ask = (color, kids, options) => new Promise((ok) => sheet(color, kids, options.map(([t, v, cls, more]) => btn(t, () => ok(v), cls, more))));
const tell = (color, title, ...kids) => ask(color, [el('h2', {}, title), ...kids], [['Weiter', true, 'main']]);
const P = (t) => el('p', {}, t);
// Guthaben, wo Geld ausgegeben wird. Mit Preis auch, was danach übrig bleibt.
const funds = (color, cost = 0) => {
  const have = player(game, color).balance, rest = have - cost;
  return el('p', { className: 'funds' }, el('span', {}, 'Guthaben ', el('b', {}, money(have))), cost > 0 && el('span', { className: rest < 0 ? 'short' : '' }, rest < 0 ? 'Es fehlen ' : 'Danach ', el('b', {}, money(Math.abs(rest)))));
};

function pickPlayer(color, title, ...more) {
  const others = B.alive(game).filter((p) => p.color !== color);
  if (others.length === 1) return Promise.resolve(others[0].color);
  return new Promise((ok) => sheet(color, el('h2', {}, title), more, el('div', { className: 'acts' }, others.map((p) => colorBtn(p, () => ok(p.color)))), btn('Zurück', () => ok(null), 'ghost')));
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
const priceNow = (i) => board.price[i] || FIELDS[i].price; // vom Spielbrett, außer jemand hat den Betrag geändert
async function changePrice(color, i, title) { const n = await amount(color, title, `Auf dem Spielbrett steht ${money(FIELDS[i].price)}.`); if (n) { board.price[i] = n; saveBoard(); } }
const houseCost = (color, i) => learn(color, board.house, FIELDS[i].t, `Was kostet ein Haus bei ${GROUPS[FIELDS[i].t][0]}?`);

// ---- Karten ----
function scanScreen(color, home, title, sub, ...buttons) {
  const narrow = innerWidth / scale < 110, flat = innerHeight / scale < 110;
  const px = (mm) => mm * scale;
  const ghost = (side, arrow) => {
    const across = px(54), deep = px(side === 't' || side === 'b' ? Math.min(48, innerHeight / scale * 0.26) : 48);
    const size = side === 't' || side === 'b' ? `width:${across}px;height:${deep}px;margin-left:${-across / 2}px` : `width:${deep}px;height:${across}px;margin-top:${-across / 2}px`;
    return el('div', { className: 'cardmark ' + side, style: size }, arrow);
  };
  // Fester Platz: nur ein Feld, direkt vor dem Spieler
  const own = () => { const m = ghost('blrt'[[0, 1, 3, 2].indexOf(home.side)], '▲▶▼◀'[home.side]), along = home.side % 2 ? innerHeight : innerWidth, half = px(27) + 6; m.style[home.side % 2 ? 'top' : 'left'] = `${Math.max(half, Math.min(along - half, home.at * along))}px`; return m; };
  const hint = el('p', { role: 'status' }, 'Karte nur halb auflegen, Pfeil nach innen. Der Silberstreifen bleibt neben dem Bildschirm.');
  const box = el('section', { className: 'screen scan' + (narrow ? ' narrow' : ''), style: paint(color) },
    home ? own() : [!narrow && [ghost('l', '▶'), ghost('r', '◀')], !flat && [ghost('t', '▼'), ghost('b', '▲')]],
    el('div', { className: `r${home?.side ?? 0}${home ? ' own' : ''}` }, el('h2', {}, title), sub && [el('div', { className: 'big', style: 'font-size:clamp(28px,6vmin,56px)' }, sub[0]), sub[1]], hint, buttons));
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

// Sitzen mehrere an einer Seite, liegt das Kartenfeld jeweils vor dem eigenen Abschnitt.
function cardSeat(p) {
  const s = seatOf(p); if (!s) return null;
  const same = game.players.map(seatOf).filter((k) => k.side === s.side).sort((a, b) => a.at - b.at);
  const at = (same.findIndex((k) => k.at === s.at) + 0.5) / same.length, l = lageNow();
  if (!l) return { side: s.side, at };
  // Auf dem Brett: Figuren und Häusern neben dem Bildschirm ausweichen
  const size = s.side % 2 ? innerHeight : innerWidth, near = 37 * scale;
  const busy = along(geo(l), l, s.side).filter(({ i }) => game.props[i]?.houses || B.alive(game).some((k) => k.pos === i)).map((k) => k.at);
  const cost = (v) => busy.filter((b) => Math.abs(b - v * size) < near).length * 10 + Math.abs(v - at);
  return { side: s.side, at: [at, ...Array.from({ length: 13 }, (_, k) => 0.14 + k * 0.06)].sort((a, b) => cost(a) - cost(b))[0] };
}
// ---- Schecks: Spieler ohne Bankkarte unterschreiben auf dem Bildschirm ----
const cheque = (color, pad, title, cost) => el('div', { className: 'cheque', style: `--c:${COLORS[color].bg}` },
  el('div', { className: 'line' }, el('b', {}, 'ZapBank'), el('span', {}, 'Scheck')),
  cost > 0 && el('div', { className: 'line sum' }, el('span', {}, 'Zahlen Sie bitte'), el('strong', {}, money(cost))),
  el('div', { className: 'sign' }, pad.cv), el('small', {}, title));
// Beim Einrichten: Unterschrift hinterlegen. Liefert die Striche oder null
function askSignature(name, color) {
  return new Promise((ok) => {
    const save = btn('Speichern', () => close(pad.sig), 'dark', { disabled: true }), pad = signPad({ onChange: (s) => { save.disabled = !enough(s); } });
    const box = el('div', { className: 'popup', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Unterschrift hinterlegen' }, el('div', { className: 'signing' }, el('h2', {}, `${name}, unterschreib hier`), P('Damit bezahlst du später deine Schecks. Sie muss dann nur grob passen, also mach es dir leicht. Kinder können auch einfach etwas malen.'), cheque(color, pad, `Unterschrift von ${name}`), el('div', { className: 'row' }, btn('Noch einmal', () => pad.clear()), btn('Zurück', () => close(null))), save));
    const close = (v) => { box.remove(); ok(v); }; document.body.append(box);
  });
}
const YOUNG = 1.35; // so viel großzügiger ist der Vergleich bei Kindern
function askCheque({ expect, title, cost }) {
  return new Promise((ok) => {
    const p = player(game, expect), young = levelOf(p.age) < 2 ? YOUNG : 1; let tries = 0, busy = false;
    const say = el('p', { role: 'status' }, 'Unterschreib wie beim Einrichten. Es muss nur grob passen.'), pad = signPad({ turn: seatOf(p)?.side ?? 0, onChange: (s) => { give.disabled = busy || !enough(s); } });
    const paid = async () => { if (busy) return; busy = true; pad.lock(); box.classList.add('sent'); beep(330, 440); setTimeout(() => beep(520, 660, 780, 1040), 700); await flyAway(paper); ok(true); };
    const give = btn('Scheck abgeben', () => {
      if (busy) return; if (!p.sig || matches(p.sig, pad.sig, young * (1 + tries * 0.12))) return paid();
      tries++; beep(200, 150); say.className = 'wrong'; say.textContent = tries < 2 ? 'Das sieht anders aus. Versuch es noch einmal.' : 'Das passt noch nicht. Schau, so sah deine Unterschrift aus.';
      pad.clear(); if (tries > 1 && p.sig) pad.show(p.sig); vouch.hidden = tries < 3; paper.classList.remove('no'); void paper.offsetWidth; paper.classList.add('no');
    }, 'main', { disabled: true });
    const vouch = btn('Der Tisch bestätigt: Das passt', paid, '', { hidden: true }), paper = cheque(expect, pad, `${p.name}, ${title.replace('Karte auflegen ', '')}`, cost);
    sheet(expect, el('h2', {}, title.replace('Karte auflegen', 'Scheck ausstellen')), funds(expect, cost), paper, say, el('div', { className: 'pair' }, btn('Noch einmal', () => { if (!busy) pad.clear(); }, 'ghost'), btn('Abbrechen', () => { if (!busy) ok(false); }, 'ghost')), vouch, give);
    const box = app.querySelector('.sheet');
  });
}
function askCard({ expect, title, cost }) {
  if (EXTRA.includes(expect)) return askCheque({ expect, title, cost });
  return new Promise((resolve) => {
    let reader; const home = cardSeat(player(game, expect));
    const end = (v) => { reader.stop(); resolve(v); }; // Weiter geht es erst, wenn die Karte weg ist. Sonst drückt sie auf dem nächsten Bild Knöpfe.
    const ui = scanScreen(expect, home, title, [money(cost), funds(expect, cost)], btn('Ohne Karte bestätigen', () => end(true)), btn('Abbrechen', () => end(false)));
    reader = new CardReader({
      scale, home: home?.side, expect, onPoints: ui.points, onHint: (h) => { ui.hint.className = ''; ui.hint.textContent = HINTS[h]; },
      onCard: (card) => {
        if (card === expect) { beep(520, 780); ui.hint.className = ''; ui.hint.textContent = 'Erkannt! Nimm die Karte wieder weg.'; return reader.gone().then(() => end(true)); }
        beep(200, 150);
        ui.hint.className = 'wrong'; ui.hint.textContent = `Das war die Karte ${COLORS[card].name}. Bitte die Karte ${COLORS[expect].name} auflegen.`;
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
  const ui = scanScreen('lila', null, 'Karten testen', '', score,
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
    btn('Unterschrift testen', () => leave(signTest)),
    btn('Fertig', () => leave(start)));
  const note = (t) => { last.push(t + ': ' + best.map((p) => `${Math.round(p.x)}/${Math.round(p.y)}`).join(' ')); last = last.slice(-30); draw(); };
  reader = new CardReader({
    scale, onPoints: (p) => { ui.points(p); if (p.length > 1) best = p; },
    onHint: (h) => { ui.hint.textContent = HINTS[h]; if (h === 'again') { missed++; note('nicht erkannt'); } },
    onCard: (card) => { seen[card]++; beep(520, 780); ui.hint.textContent = `Erkannt: ${COLORS[card].name}`; note(COLORS[card].name); },
  });
  draw();
}

// Unterschrift testen: einmal hinterlegen, dann so oft wie gewünscht vergleichen. Berührt keine Partie und speichert nichts.
function signTest() {
  let stored = null, last = null, good = 0, all = 0, busy = false;
  const title = el('h2'), say = el('p', { role: 'status' }), score = P(''), model = el('canvas', { className: 'model', ariaLabel: 'Hinterlegte Unterschrift' });
  const pad = signPad({ onChange: (s) => { go.disabled = busy || !enough(s); } }), paper = cheque('rot', pad, 'Nur ein Test, es wird nichts bezahlt', 1000);
  const go = btn('', () => {
    if (busy) return; const sig = pad.sig;
    if (!stored) { stored = sig; pad.clear(); beep(520); return draw('Gespeichert. Jetzt unterschreib noch einmal, so wie später beim Bezahlen.'); }
    const d = distance(stored, sig), like = Math.max(0, Math.round(100 - (d / LIMIT) * 50)), ok = d < LIMIT, child = d < LIMIT * YOUNG; all++; last = sig; if (ok) good++; // 50 Prozent sind genau die Grenze
    pad.clear(); beep(...(ok ? [520, 780] : [200, 150])); draw(`${ok ? 'Passt!' : 'Passt nicht.'} Ähnlichkeit ${like} Prozent, nötig sind mehr als 50.${!ok && child ? ' Bei einem Kind bis 8 Jahre hätte es gereicht.' : ''}`, ok ? 'good' : 'wrong');
  }, 'main', { disabled: true });
  const fly = btn('Scheck fliegen lassen', async () => { if (busy) return; busy = true; pad.lock(); app.firstChild.classList.add('sent'); beep(330, 440, 520, 660); await flyAway(paper); if (paper.isConnected) signTest(); }, '');
  const anew = btn('Andere Unterschrift', () => { if (!busy) signTest(); }, 'ghost');
  const draw = (text, cls = '') => {
    title.textContent = stored ? 'Unterschreib noch einmal' : 'Unterschrift testen'; go.textContent = stored ? 'Vergleichen' : 'Als Vorlage speichern'; say.textContent = text; say.className = cls; model.hidden = anew.hidden = fly.hidden = !stored; score.textContent = all ? `${good} von ${all} haben gepasst. Unten: blau die Vorlage, pink dein letzter Versuch.` : ''; score.hidden = !all;
    if (stored) { model.width = 360; model.height = 120; const c = model.getContext('2d'); drawSig(c, stored, 360, '#1b2a6b', 5); if (last) drawSig(c, last, 360, '#e0559b', 4); } // Blau die Vorlage, pink der letzte Versuch
  };
  show(el('section', { className: 'screen sheet', style: paint('rot') }, el('div', {}, title, paper, say, score, go, el('div', { className: 'pair' }, btn('Noch einmal', () => { if (!busy) pad.clear(); }, 'ghost'), btn('Zurück', () => { if (!busy) cardTest(); }, 'ghost')), el('div', { className: 'pair' }, anew, fly), model)));
  draw('So unterschreiben Rot und Türkis im 6-Spieler-Modus. Schreib zuerst deine Vorlage.');
}

// ---- Zug ----
let note = ''; // was zuletzt passiert ist
const done = (text) => { note = text; B.settleField(game); save(); };

// ---- Spielzeit und Endspurt ----
// Es zählt nur, solange wirklich gespielt wird: Partie auf dem Bildschirm und in den letzten drei Minuten berührt.
let touched = Date.now(); addEventListener('pointerdown', () => { touched = Date.now(); }, true);
setInterval(() => { if (game?.clock !== undefined && !document.hidden && Date.now() - touched < 180_000 && !app.querySelector('.start')) game.clock += 5000; }, 5000);
const span = (ms) => { const m = Math.max(1, Math.round(ms / 60_000)); return m < 60 ? `${m} Minuten` : `${Math.floor(m / 60)} ${m < 120 ? 'Stunde' : 'Stunden'} ${m % 60 ? `${m % 60} Minuten` : ''}`.trim(); };
// Partien aus älteren Versionen kennen ihre Spielzeit nicht. Dort startet der Endspurt nie von selbst.
async function askSprint() {
  if ((game.count || 0) < 4) { game.clock = 0; save(); return turn(); }
  const c = current(game).color, a = await ask(c, [el('h2', {}, 'Neu: der Endspurt'), P('Dauert eine Partie zu lang, geht es um immer mehr Geld: höhere Mieten, mehr Sonderereignisse, und die Verlierer zahlen an den Sieger. Nach einer Viertel- bis halben Stunde ist meistens Schluss.'), P('Eure Partie läuft schon. Wann soll es losgehen?')], [['In einer halben Stunde', 'halb', 'main'], ['Gleich nach diesem Zug', 'jetzt'], ['Gar nicht', 'nie', 'ghost']]);
  if (a === 'nie') game.options = { ...game.options, endspurt: false };
  game.clock = a === 'jetzt' ? B.limitOf(game) : a === 'halb' ? Math.max(0, B.limitOf(game) - 30 * 60_000) : 0; save(); turn();
}
// Nach jedem Zug: vorwarnen, ankündigen, verschärfen
async function sprint() {
  if (!opt('endspurt') || game.clock === undefined) return; const left = B.limitOf(game) - game.clock, s = game.final || 0;
  if (!s && left > 0 && left < 10 * 60_000 && !game.warned) { game.warned = true; save(); await tell(current(game).color, 'Bald beginnt der Endspurt', P(`Noch etwa ${span(left)}. Danach geht es um immer mehr Geld, bis jemand gewinnt.`)); }
  if (s <= (game.told || 0)) return; const first = !game.told, ko = s >= B.koOf(game) && (game.told || 0) < B.koOf(game), t = B.tempoOf(game), players = B.alive(game), at = players.map(seatOf); game.told = s; save(); if (!first && !ko) return; beep(392, 392, 523, 784);
  await around4(players, at.every(Boolean) ? at : seatsFor(players.length), [el('small', {}, first ? 'Die Spielzeit ist um' : 'Endspurt, Stufe ' + s), el('h2', {}, ko ? 'Jetzt fliegt jemand raus!' : 'Endspurt!')], () => (ko ? [P('Wer bei einem Sonderereignis Letzter wird und am wenigsten besitzt, ist raus.')] : [P(`Mieten mal ${String(1 + s / 2).replace('.', ',')}, mehr Sonderereignisse, und die Verlierer zahlen an den Sieger. Für „Los“ gibt es nichts mehr.`), P('Alle paar Minuten wird es härter.')]), 'Alles klar', true);
}
function turn() {
  const p = current(game), c = p.color;
  if (game.clock === undefined && game.phase === 'roll') return askSprint();
  if (game.party) return special();
  if (game.bet) return gamble();
  if (game.los) return losCasino();
  if (game.phase === 'land') return land();
  if (game.phase === 'bail') {
    return sheet(c, el('h2', {}, 'Drei Versuche sind verbraucht'), P(`Du zahlst jetzt ${money(BAIL)} Kaution und ziehst dann ${game.dice ? `${game.dice[0] + game.dice[1]} Felder` : 'normal'}.`), funds(c, BAIL),
      btn('Kaution zahlen', bail, 'main'), extras(c));
  }
  if (game.phase === 'end') {
    return sheet(c, el('h2', {}, note || 'Dein Zug ist fertig'), P(`Dein Guthaben: ${money(p.balance)}`),
      btn('Zug beenden', async () => { const end = opt('endspurt') ? B.stageOf(game) : 0; if (!opt('endspurt')) game.final = 0; B.nextTurn(game, (opt('sonder') || end) && partyGames().map((g) => g.id), end); note = ''; save(); await sprint(); if (game.party) return special(); table(); toast(`${current(game).name} ist dran`); }, 'main'), extras(c));
  }
  if (p.jail) {
    return sheet(c, el('h2', {}, 'Du sitzt im Gefängnis'), P(`Versuch ${p.tries + 1} von ${MAX_TRIES}: Such dir einen Weg aus. ${p.tries + 1 < MAX_TRIES ? 'Klappt Ausbruch oder Pasch nicht, sitzt du eine Runde länger.' : 'Klappt es diesmal nicht, musst du die Kaution zahlen.'}`), funds(c),
      el('div', { className: 'acts' }, btn('Ausbruch wagen', jailbreak, 'main'), btn('Auf Pasch würfeln', throwNow), btn(`Kaution: ${money(BAIL)}`, bail)), extras(c));
  }
  sheet(c, el('h2', {}, game.again ? 'Pasch! Noch einmal' : `${p.name}, du bist dran`), note && P(note), el('div', { className: 'big' }, money(p.balance)), P(`Du stehst auf: ${where(p)}`), B.rentUp(game) > 1 && P(`${game.final ? `Endspurt, Stufe ${game.final}: ` : ''}Alle Mieten sind gerade mal ${String(B.rentUp(game)).replace('.', ',')}.`),
    btn('Würfeln', throwNow, 'main'), opt('casino') && !game.visited && !game.again && btn(`Erst ins Casino: Level ${B.casinoOf(p).level}`, casino), extras(c));
}
const extras = (c) => [myGroups(c).length > 0 && btn('Häuser bauen', () => builder(c, turn), 'ghost'), el('div', { className: 'pair' }, btn('Besitz und Handel', () => actions(c), 'ghost'), btn('Zum Tisch', table, 'ghost'))];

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
// Der Weg auf dem Brett: Die Figur wandert Feld für Feld zum Ziel.
function moved(c, n, dice) {
  return new Promise((ok) => {
    const l = lageNow(), cv = l ? edge() : el('canvas', { className: 'way' }), walk = { from: game.from, n, at: 0 }, pos = current(game).pos, color = COLORS[c].bg;
    let ahead = l ? 2 : 0, beat = 0; const past = game.passed ? 40 - game.from : 0, bonus = past && el('div', { className: 'los', hidden: true }, game.los ? 'Über „Los“: Casino!' : `„Los“: +${money(game.final ? 0 : game.go)}`); // erst zeigt der Pfeil kurz auf das alte Feld
    const draw = () => (l ? paintEdge(cv, l, { walk, tokens: B.alive(game).filter((k) => k.color !== c).map((k) => ({ i: k.pos, color: COLORS[k.color].bg })), arrow: { i: (walk.from + walk.at) % 40, color, back: walk.at === n ? (Math.floor(beat / 3) % 2) * 14 : 0 } }) : drawBoard(cv, walk));
    const timer = setInterval(() => {
      if (!cv.isConnected) return clearInterval(timer);
      if (ahead) { ahead--; return; }
      if (walk.at < n) { walk.at++; beep(300 + walk.at * 30); if (walk.at === past) { bonus.hidden = false; kaching(); } } else { beat++; if (!l) return clearInterval(timer); }
      draw();
    }, l ? 180 : 130);
    const text = [el('h2', {}, `Zieh ${n} Felder weiter`), dice, P(`Von ${nameOf(walk.from)} nach`), tile(pos), bonus || null, btn('Weiter', () => { clearInterval(timer); ok(); }, 'main')];
    if (l) show(el('section', { className: `screen sheet rim ${face(c)}`, style: paint(c) }, el('div', {}, text)), cv);
    else show(el('section', { className: `screen sheet walk ${face(c)}`, style: paint(c) }, el('div', {}, cv, el('div', { className: 'mitte' }, text))));
    draw();
  });
}
async function bail() {
  const forced = game.phase === 'bail', c = current(game).color, n = game.dice ? game.dice[0] + game.dice[1] : 0;
  if (!(await must(c, BANK, BAIL, () => B.payBail(game, BAIL)))) return;
  if (forced && n) await moved(c, n); else note = 'Du bist frei';
  turn();
}
// ---- Casino: erst der Einsatz, dann gibt die App ein Spiel vor. Je höher der Tisch, desto schwerer. ----
const EASE = [0.7, 0.85, 1, 1, 1, 1], HASTE = [1, 1, 1, 1, 0.9, 0.9], DOWN = [2, 1, 1, 0, 0, 0], ULTRA = 5, AGES = [4, 7, 11, ADULT], CHIPS = ['#1d5fbf', '#1f7a3a', '#b8470f', '#8e2c86', '#1b1420', '#ffc93c'];
function casino() {
  const p = current(game), k = B.casinoOf(p), top = k.level === B.STAKES.length;
  sheet(p.color, el('h2', {}, 'Emils Casino'), el('div', { className: 'steps', role: 'img', 'aria-label': `Level ${k.level} von ${B.STAKES.length}` }, B.STAKES.map((_, i) => el('i', { className: i < k.level ? 'on' : '' }, '★'))),
    P(`Level ${k.level}. ${top ? 'Dir stehen alle Tische offen.' : `Noch ${B.WINS - k.wins} ${B.WINS - k.wins === 1 ? 'Sieg' : 'Siege'} mit ${money(B.STAKES[k.level - 1])} bis Level ${k.level + 1}.`}`),
    top && P('Der Diamant-Tisch ist offen: alles läuft viel schneller als normal, und die Zeit ist knapp. Schaffst du das Unmögliche?'), P('Wähl deinen Einsatz. Gewinnst du das Spiel, bekommst du das Doppelte zurück. Je höher der Einsatz, desto schwerer das Spiel.'), funds(p.color),
    el('div', { className: 'chips' }, B.STAKES.map((n, i) => btn([money(n), el('small', {}, i < k.level ? ['ganz leicht', 'leicht', 'mittel', 'schwer', 'sehr schwer', 'unmöglich'][i] : `ab Level ${i + 1}`)], () => bet(i), i === ULTRA ? 'diamant' : '', { style: `--c:${CHIPS[i]}`, disabled: i >= k.level || p.balance < n }))),
    btn('Lieber nicht', turn, 'ghost'));
  app.firstChild.classList.add('casino');
}
// Am Tisch kann jedes Spiel kommen, das allein geht, auch die Spiele für alle, dann gegen Emil. Der Einsatz regelt nur die Schwierigkeit.
const PARTY = [...RUNDE, ...RUFE], SOLO = [...GAMES, ...NEIGUNG, ...PARTY, ...KOOP, ...OLYMPIA];
const soloPool = () => [...GAMES.filter((g) => opt('stimme') || !STIMME.includes(g)), ...(opt('neigung') && hasTilt() && !stiff ? NEIGUNG : []), ...partyGames(), ...(opt('koop') ? KOOP : [])];
const tableGame = () => draw1(soloPool());
async function bet(table) {
  const c = current(game).color, id = tableGame();
  if (!(await askCard({ expect: c, title: 'Karte auflegen für deinen Einsatz', cost: B.STAKES[table] }))) return casino();
  if (B.placeBet(game, table, id)) { recall(id); save(); kaching(); }
  turn();
}
// Casino bei „Los“: Geld nehmen oder frei setzen. Je höher der Einsatz, desto schwerer. Im Endspurt gibt es kein Geld für „Los“, zocken darf man trotzdem.
const HOW = ['ganz leicht', 'leicht', 'mittel', 'schwer', 'sehr schwer', 'unmöglich'];
async function losCasino() {
  const p = current(game), c = p.color, most = Math.min(B.STAKES[ULTRA], Math.floor(p.balance / 100) * 100), pay = game.final ? 0 : game.go, take = () => { B.takeLos(game); save(); if (pay) kaching(); turn(); };
  if (most < B.STAKES[0]) { await tell(c, 'Du bist über „Los“', el('div', { className: 'big' }, pay ? `+${money(pay)}` : 'Im Endspurt gibt es nichts mehr')); return take(); }
  let n = Math.min(1000, most); const big = el('div', { className: 'big' }), how = el('p', { className: 'stake' }), set = (v) => { n = Math.max(100, Math.min(most, v)); const t = B.tableFor(n); big.textContent = money(n); how.textContent = HOW[t]; how.style.setProperty('--c', CHIPS[t]); how.classList.toggle('ultra', t === ULTRA); range.value = n; go.textContent = `${money(n)} setzen`; };
  const range = el('input', { type: 'range', min: 100, max: most, step: 100, 'aria-label': 'Einsatz', oninput: () => set(+range.value) }), go = btn('Setzen', async () => {
    const id = tableGame(); if (!(await askCard({ expect: c, title: 'Karte auflegen für deinen Einsatz', cost: n }))) return losCasino();
    if (B.betLos(game, n, id)) { recall(id); save(); kaching(); } turn();
  }, 'main');
  sheet(c, el('h2', {}, 'Du bist über „Los“!'), btn(pay ? `${money(pay)} nehmen` : 'Weiter, im Endspurt gibt es kein Geld', take, pay ? 'main' : ''), P(pay ? 'Oder du verzichtest darauf und zockst in Emils Casino. Gewinnst du, bekommst du deinen Einsatz doppelt zurück.' : 'Oder du zockst in Emils Casino. Gewinnst du, bekommst du deinen Einsatz doppelt zurück.'),
    funds(c), big, range, how, el('div', { className: 'row' }, [-500, -100, 100, 500].map((d) => btn(d < 0 ? `−${-d}` : `+${d}`, () => set(n + d), '', { ariaLabel: `${d > 0 ? 'plus' : 'minus'} ${Math.abs(d)} Tausend` })), btn(most === B.STAKES[ULTRA] ? '5 Mio' : 'Alles', () => set(most))), go);
  app.firstChild.classList.add('casino'); set(n);
}
// Diamantenregen nach einem Sieg am höchsten Tisch
function sparkle() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = el('canvas', { className: 'sparkle', ariaHidden: 'true' }), c = cv.getContext('2d'), w = cv.width = innerWidth, h = cv.height = innerHeight, F = ['#fff7c9', '#ffd23e', '#ffae1a', '#d8fbff', '#8ff0ff'], from = performance.now(), bits = Array.from({ length: 170 }, (_, i) => { const a = Math.random() * 7, v = (0.25 + Math.random()) * Math.min(w, h) * 0.95; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - h * 0.25, r: 5 + Math.random() * 13, s: Math.random() * 6, f: F[i % 5], wait: i % 3 * 420 }; });
  document.body.append(cv); beep(1040, 1320, 1560, 2080);
  const frame = (now) => {
    const all = now - from; if (all > 3600) return cv.remove(); c.clearRect(0, 0, w, h);
    for (const wait of [0, 420, 840]) { const q = (all - wait) / 500; if (q > 0 && q < 1) { c.globalAlpha = 1 - q; c.strokeStyle = '#ffe58a'; c.lineWidth = 14 * (1 - q); c.beginPath(); c.arc(w / 2, h / 2, q * Math.max(w, h) * 0.6, 0, 7); c.stroke(); } }
    for (const b of bits) {
      const t = (all - b.wait) / 1000; if (t < 0) continue; const x = w / 2 + b.vx * t, y = h / 2 + b.vy * t + h * 0.55 * t * t, k = Math.abs(Math.cos(t * 5 + b.s)) * 0.8 + 0.2, r = b.r; c.globalAlpha = Math.max(0, Math.min(1, 3 - t));
      c.fillStyle = b.f; c.beginPath(); c.moveTo(x - r * k, y - r * 0.3); c.lineTo(x - r * 0.5 * k, y - r * 0.8); c.lineTo(x + r * 0.5 * k, y - r * 0.8); c.lineTo(x + r * k, y - r * 0.3); c.lineTo(x, y + r); c.closePath(); c.fill(); // geschliffener Diamant
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(x - r * 0.5 * k, y - r * 0.8); c.lineTo(x, y - r * 0.3); c.lineTo(x - r * k, y - r * 0.3); c.closePath(); c.fill();
    }
    requestAnimationFrame(frame);
  }; requestAnimationFrame(frame);
}
async function gamble() {
  if ((!opt('stimme') || deaf) && SOLO.find((x) => x.id === game.bet.id)?.voice) { game.bet.id = tableGame(); save(); }
  const p = current(game), { table, id, n } = game.bet, g = SOLO.find((x) => x.id === id) || GAMES[0];
  const r = await runGame(g, [{ ...p, age: table === ULTRA ? IMPOSSIBLE : AGES[Math.max(0, levelOf(p.age) - DOWN[table])] }], { ease: EASE[table], haste: table === ULTRA ? 1 : HASTE[table], pool: !game.bet.swapped && soloPool(), swapped: (to) => { Object.assign(game.bet, { id: to, swapped: true }); save(); } });
  const up = B.settleBet(game, !!r.win); save();
  if (r.win) { kaching(); beep(520, 660, 780, 1040); if (table === ULTRA) sparkle(); } else beep(300, 220);
  await tell(p.color, r.win ? (table === ULTRA ? 'Unmöglich! Gewonnen!' : 'Gewonnen!') : 'Leider verloren', el('div', { className: 'big' }, r.win ? `+${money(n)}` : `−${money(n)}`), up && P(`Level ${B.casinoOf(p).level}! Du darfst jetzt auch ${money(B.STAKES[B.casinoOf(p).level - 1])} setzen.`));
  note = ''; turn();
}
async function jailbreak() {
  const p = current(game), r = await runGame(AUSBRUCH, [p]);
  B.escape(game, r.win); note = r.win ? 'Emil und du seid frei! Würfle normal weiter.' : 'Erwischt! Du bleibst eine Runde länger'; save();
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
  if (!(await askCard({ expect: color, title: 'Karte auflegen zum Bezahlen', cost: n }))) { turn(); return false; }
  if (!apply()) { turn(); return false; }
  save(); kaching();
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
  if (l.f.t === 'F' && opt('gluck')) return parking(c);
  if (l.kind === 'arrest') { aim = B.JAIL; await tell(c, 'Ab ins Gefängnis!', P('Stell deine Figur ins Gefängnis. Geld für „Los“ gibt es dabei nicht.')); aim = null; B.goToJail(game); note = 'Du sitzt im Gefängnis'; save(); return turn(); }
  if (l.kind === 'rent') return rent(c, i, l.owner);
  if (l.kind === 'tax') {
    const t = B.tempoOf(game), n = B.scaled(priceNow(i), t.tax);
    const a = await ask(c, [el('h2', {}, 'Steuern sind fällig'), el('div', { className: 'big' }, money(n)), t.tax > 1 && P(`Tempo ${t.name}: ${money(priceNow(i))} mal ${String(t.tax).replace('.', ',')}`), funds(c, n)], [['Bezahlen', 1, 'main'], ['Betrag ändern', 2, 'ghost'], ['Zum Tisch', 0, 'ghost']]);
    if (a === 2) { await changePrice(c, i, `Wie hoch ist die ${nameOf(i)}?`); return land(); }
    if (!a) return table();
    if (await must(c, BANK, n, () => B.transfer(game, c, BANK, n, 'Steuer', () => B.settleField(game)))) { note = `Du hast ${money(n)} Steuern gezahlt`; turn(); }
    return;
  }
  done({ mine: 'Hier gehört alles dir', mortgaged: 'Hier liegt eine Hypothek, du zahlst nichts' }[l.kind] || `${nameOf(p.pos)}: Hier passiert nichts`);
  turn();
}

async function offer(c, i) {
  const n = priceNow(i), name = nameOf(i);
  const a = await ask(c, [el('h2', {}, 'Dieses Feld ist noch frei'), tile(i), funds(c, n)],
    [[`Kaufen für ${money(n)}`, 'buy', 'main'], ['Versteigern', 'auction'], ['Nicht kaufen', 'no', 'ghost'], ['Preis ändern', 'price', 'ghost'], ['Feld benennen', 'name', 'ghost'], ['Zum Tisch', '', 'ghost']]);
  if (a === 'no') { done(`${name} bleibt frei`); return turn(); }
  if (a === 'name') { await rename(c, i); return turn(); }
  if (a === 'price') { await changePrice(c, i, `Kaufpreis von ${name}?`); return turn(); }
  if (a === 'auction') return auction(i);
  if (!a) return table();
  if (player(game, c).balance < n) { toast('Dafür reicht dein Geld nicht', 2500); return turn(); }
  if (await askCard({ expect: c, title: 'Karte auflegen zum Kaufen', cost: n }) && B.buy(game, c, i, n)) { kaching(); done(`Nimm dir die Besitzkarte ${name}`); }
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
  if (game.fever && !game.fever.safe.includes(c)) { n *= 2; why += '. Mietfieber: alles doppelt!'; }
  const up = B.rentUp(game); if (up > 1) { n = Math.round((n * up) / 10) * 10; why += `. ${game.final ? 'Endspurt' : `Tempo ${B.tempoOf(game).name}`}: Mieten mal ${String(up).replace('.', ',')}`; }
  const a = await ask(c, [el('h2', {}, `Miete an ${o.name}`), tile(i), el('div', { className: 'big' }, money(n)), P(why), funds(c, n)], [['Bezahlen', 1, 'main'], list && ['Betrag ändern', 2, 'ghost'], ['Zum Tisch', 0, 'ghost']].filter(Boolean));
  if (a === 2) { const m = await amount(c, `Miete für ${nameOf(i)} ${FIELDS[i].street ? housesText(slot) : `bei ${slot + 1} ${slot ? 'Bahnhöfen' : 'Bahnhof'}`}?`, `Bisher: ${money(list[slot])}`); if (m) { list[slot] = m; saveBoard(); } return rent(c, i, owner); }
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
    const box = el('div', { className: 'seat', style: paint(p.color) }, el('div', {}, el('b', {}, p.name), el('span', {}, `Guthaben ${money(p.balance)}`), el('div', { className: 'pair' }, bs)));
    return { p, box, draw() { box.classList.toggle('now', p === lead); bs.forEach((b, k) => { b.disabled = p === lead || p.balance < bid + [100, 500][k]; }); } };
  });
  show(layout(all, (p) => seats.find((k) => k.p === p).box,
    el('div', { className: 'mid gavel' }, btn('Abbrechen', () => { clearInterval(timer); turn(); }), el('div', {}, big, sub))));
  draw();
  timer = setInterval(async () => {
    left--; draw(); if (left <= 3 && left > 0) beep(300);
    if (left > 0) return;
    clearInterval(timer);
    if (!lead) { done('Niemand hat geboten, das Feld bleibt frei'); return turn(); }
    beep(520, 660, 780);
    if (await askCard({ expect: lead.color, title: `${lead.name} bekommt ${nameOf(i)}`, cost: bid }) && B.buy(game, lead.color, i, bid, 'Versteigerung')) done(`${lead.name} bekommt die Besitzkarte ${nameOf(i)}`);
    turn();
  }, 1000);
}

// ---- Ereignisfelder ----
const EVENTS = {
  bonus: ['Emil hat etwas gefunden. Hilfst du ihm, teilt er mit dir.', 'Auf dem Markt gibt es einen Preis zu gewinnen.', 'Die Nachbarin braucht flinke Hände und zahlt gut.'],
  bill: ['Emil hat aus Versehen eine Scheibe zerbrochen. Gewinnst du, ist alles vergessen.', 'Der Eiswagen will sein Geld. Gewinnst du, geht es aufs Haus.', 'Dein Dach ist undicht. Gewinnst du, hilft die ganze Straße umsonst.'],
  koop: ['Hier kommt nur weiter, wer zusammenhält. Such dir jemanden aus, der mitmacht.', 'Emil braucht zwei Helfer auf einmal. Wer hilft dir?'],
  reise: ['Emil hat eine Fahrkarte gewonnen und schenkt sie dir.', 'Der Bus ist falsch abgebogen, und du sitzt drin.', 'Ein Windstoß packt deinen Regenschirm und trägt dich davon.', 'Emil will dir unbedingt etwas zeigen. Komm mit!'],
  duel: ['Such dir jemanden aus und spielt gegeneinander.', 'Das ganze Viertel schaut zu: Zeit für ein Duell!'],
};
const any = (l) => l[Math.floor(Math.random() * l.length)];
// Kürzlich gespielte Spiele kommen erst später wieder dran. Sitzt ein Kind bis 8 mit am Spiel,
// sind alle Spiele gleich wahrscheinlich, sonst kommen meistens die Arcade-Spiele.
// Welche Minispiele in dieser Partie schon dran waren. Kommt eins wieder, darf man es einmal gegen ein anderes tauschen.
const seen = (id) => !!game?.played?.includes(id);
// Merkt sich die Reihenfolge, das zuletzt gespielte Spiel steht hinten
const remember = (id) => { if (game) { game.played = [...(game.played || []).filter((x) => x !== id), id]; save(); } };
const recall = (id) => store.set('recent', [...store.get('recent', []).filter((x) => x !== id), id].slice(-30)); // auch über Partien hinweg
const draw1 = (...groups) => B.nextGame(game?.played, groups.map((l) => l.map((x) => x.id)), store.get('recent', []));
const instead = (g, pool) => { const rest = pool.filter((x) => x.id !== g.id), id = draw1(rest); return rest.find((x) => x.id === id); };
const eventPool = () => GAMES.filter((g) => !g.solo && (opt('stimme') || !STIMME.includes(g)));
const tiltTime = () => opt('neigung') && hasTilt() && !stiff && Math.random() < 0.3; // nur für Spiele, die jemand allein spielt
function freshGame(players) {
  const small = Math.min(...players.map((p) => levelOf(p.age))) < 2, open = players.length === 1 ? soloPool() : eventPool(), only = (l) => l.filter((x) => open.includes(x));
  const first = players.length === 1 && tiltTime() ? NEIGUNG : only(opt('stimme') && Math.random() < 0.15 ? STIMME : Math.random() < (small ? 0.6 : 0.8) ? (Math.random() < 0.65 ? [...MODERN, ...PHYSIK] : ARCADE) : CALM);
  const id = draw1(first, open); recall(id); return SOLO.find((x) => x.id === id);
}
const TEAM = 0.25; // so oft ist ein Ereignisfeld ein Koop-Spiel
// Wer in welche Hälfte kommt: jeder möglichst auf seine Seite
function pairOf(c, other) {
  const [a, b] = [turnOf(c), turnOf(other)], flip = wide() ? a === 1 || b === 3 || (a === 2 && b === 0) : a === 2 || (b === 0 && a !== 0);
  return [player(game, flip ? c : other), player(game, flip ? other : c)];
}
// ---- Olympia: allein gegen drei Computer. Zu gewinnen gibt es nichts, der Letzte zahlt richtig viel. ----
const GAMES3 = 0.15; // so oft ist ein Ereignisfeld Olympia
const olympiaEvent = () => { const id = draw1(OLYMPIA); recall(id); game.event = { kind: 'olympia', id, n: B.olympiaPot(game) }; save(); return game.event; };
const fines = (n) => el('ul', { className: 'ranks' }, B.FINES.map((_, i) => el('li', {}, el('b', {}, ['🥇 1. Platz', '🥈 2. Platz', '🥉 3. Platz', '😱 4. Platz'][i]), el('span', {}, i ? `−${money(B.fineOf(n, i + 1))}` : 'zahlt nichts'))));
async function olympics(c, e) {
  const p = player(game, c), g = OLYMPIA.find((x) => x.id === e.id) || OLYMPIA[0], clear = () => { game.event = null; B.settleField(game); };
  if (!e.place) {
    if (!(await ask(c, [el('h2', {}, 'Emils Olympiade!'), P(`${g.name}: Du trittst gegen drei Computer an. Zu gewinnen gibt es nichts, aber zu verlieren …`), fines(e.n)], [['Antreten', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
    e.place = (await runGame(g, [p], { pool: OLYMPIA, swapped: (id) => { e.id = id; save(); } })).place || 4; save();
  }
  const n = B.fineOf(e.n, e.place); if (!n) { clear(); note = 'Olympiasieg! Du zahlst nichts'; save(); beep(520, 660, 780, 1040); return turn(); }
  if (!(await ask(c, [el('h2', {}, `${e.place}. Platz${e.place === 4 ? ', leider Letzter' : ''}`), el('div', { className: 'big' }, `−${money(n)}`), funds(c, n)], [['Bezahlen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
  if (await must(c, BANK, n, () => B.transfer(game, c, BANK, n, 'Olympia', clear))) { note = `Du hast ${money(n)} für Olympia gezahlt`; turn(); }
}
async function event(c) {
  if (!game.event) {
    const t = B.tempoOf(game), x = Math.random(), tour = Math.random() < B.travelChance(game); if (!tour && opt('olympia') && opt('minis') && Math.random() < GAMES3) return olympics(c, olympiaEvent());
    const team = opt('minis') && opt('koop') && Math.random() < TEAM, kind = tour ? 'reise' : team ? 'koop' : opt('minis') ? (x < t.kinds[0] ? 'duel' : x < t.kinds[1] ? 'bonus' : 'bill') : x < t.luck ? 'bonus' : 'bill';
    game.event = { kind, text: any(EVENTS[kind]), n: kind === 'duel' ? PRIZE * (1 + (game.final || 0)) : kind === 'koop' ? B.scaled(any([500, 600, 800]), t.bonus) : kind === 'bonus' ? B.scaled(any([500, 800, 1000, 1500]), t.bonus) : B.scaled(any([300, 500, 800]), t.bill), loser: kind === 'duel' && !!t.duel }; if (tour) game.event.to = B.destination(game); save();
  }
  const e = game.event, p = player(game, c);
  if (e.kind === 'olympia') return olympics(c, e);
  if (e.kind === 'reise') {
    const i = e.to, o = game.props[i], past = i < p.pos && !game.final; aim = i;
    const yes = await ask(c, [el('h2', {}, 'Planänderung!'), P(e.text), tile(i), P(`Zieh vor bis ${nameOf(i)}.${o && o.owner !== c ? ` Die Straße gehört ${player(game, o.owner).name}${o.houses ? `, ${housesText(o.houses)}` : ''}.` : o ? ' Da bist du zu Hause.' : ' Das Feld ist noch frei.'}`), past && P(opt('los') ? 'Du kommst über „Los“ und darfst danach ins Casino.' : `Du kommst über „Los“ und bekommst ${money(game.go)}.`)], [['Los geht’s', true, 'main'], ['Zum Tisch', false, 'ghost']]); aim = null;
    if (!yes) return table();
    B.travel(game, i, () => { game.event = null; }); save(); beep(400, 500, 600); return turn();
  }
  const end = (text) => { game.event = null; done(text); turn(); };
  const win = (who, why) => { B.transfer(game, BANK, who, e.n, why, () => { game.event = null; B.settleField(game); }); note = `${player(game, who).name} gewinnt ${money(e.n)}`; save(); beep(520, 660, 780, 1040); turn(); };
  if (!e.lost && !opt('minis') && e.kind !== 'duel' && e.kind !== 'koop') {
    if (e.kind === 'bonus') { await tell(c, 'Glück gehabt!', P('Emil hat etwas gefunden und teilt mit dir.'), el('div', { className: 'big' }, `+${money(e.n)}`)); return win(c, 'Gewinn'); }
    e.lost = true; save();
  }
  if (!e.lost) {
    const title = { duel: 'Duell!', koop: 'Zusammen schafft ihr das!', bonus: 'Glück gehabt!', bill: 'Oh je, eine Rechnung!' }[e.kind];
    const prize = { duel: e.loser ? `Der Verlierer zahlt dem Sieger ${money(e.n)}.` : `Der Sieger bekommt ${money(e.n)}.`, koop: `Schafft ihr es, bekommt jeder von euch ${money(e.n)}.`, bonus: `Zu gewinnen: ${money(e.n)}`, bill: `Verlierst du, zahlst du ${money(e.n)}.` }[e.kind];
    if (!(await ask(c, [el('h2', {}, title), P(e.text), P(prize)], [['Spielen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
    if (e.kind === 'koop') {
      const other = await pickPlayer(c, 'Mit wem spielst du?', P(prize)); if (!other) return turn();
      const id = draw1(KOOP), pair = pairOf(c, other); recall(id);
      if (!(await runGame(KOOP.find((x) => x.id === id), pair, { pool: KOOP })).win) { beep(300, 220); return end('Diesmal hat es leider nicht geklappt'); }
      B.payments(game, pair.map((k) => ({ from: BANK, to: k.color, n: e.n })), 'Koop-Spiel', () => { game.event = null; B.settleField(game); });
      note = `${pair[0].name} und ${pair[1].name} bekommen je ${money(e.n)}`; save(); kaching(); beep(520, 660, 780, 1040); return turn();
    }
    if (e.kind === 'duel') {
      const other = await pickPlayer(c, 'Gegen wen spielst du?');
      if (!other) return turn();
      const pair = pairOf(c, other);
      const { winner } = await runGame(freshGame(pair), pair, { pool: eventPool() });
      if (winner >= 0 && e.loser) { // zahlt höchstens, was da ist
        const w = pair[winner], l = pair[1 - winner], n = Math.min(e.n, l.balance); B.payments(game, [{ from: l.color, to: w.color, n }], 'Duell', () => { game.event = null; B.settleField(game); });
        note = `${w.name} bekommt ${money(n)} von ${l.name}`; save(); beep(520, 660, 780, 1040); return turn();
      }
      return winner < 0 ? end('Gleichstand, niemand bekommt etwas') : win(pair[winner].color, 'Duell');
    }
    const r = await runGame(freshGame([p]), [p], { pool: soloPool() });
    if (e.kind === 'bonus') return r.win ? win(c, 'Gewinn') : end('Diesmal gibt es leider nichts');
    if (r.win) { beep(520, 660, 780); return end('Geschafft, die Rechnung ist erledigt'); }
    e.lost = true; save();
  }
  if (!(await ask(c, [el('h2', {}, 'Die Rechnung ist fällig'), el('div', { className: 'big' }, money(e.n))], [['Bezahlen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
  if (await must(c, BANK, e.n, () => B.transfer(game, c, BANK, e.n, 'Rechnung', () => { game.event = null; B.settleField(game); }))) { note = 'Die Rechnung ist bezahlt'; turn(); }
}

// ---- Sonderereignisse: alle spielen gleichzeitig ----
// Legt vor jeden Platz eine Tafel in seiner Richtung, in die Mitte die Überschrift. Auf kleinen Bildschirmen gibt es nur eine Tafel für alle.
function around4(players, seats, mid, text, label, everyone, { swap, probe, tested } = {}) { // swap und probe: Knöpfe in der Mitte, liefern 'tausch' und 'probe'
  return new Promise((ok) => {
    if (swap) mid = [...mid.filter((x) => !x.classList.contains('shot')), el('div', { className: 'again' }, P('War in eurer Partie schon dran.'), btn(swap, () => ok('tausch')))];
    const born = performance.now(); if (probe) mid = [...mid, btn('Erst testen', () => { if (performance.now() - born >= 700) ok('probe'); }, 'probe')];
    if (tested) mid = [...mid, P('Jetzt zählt es!')];
    const small = Math.min(innerWidth, innerHeight) < 600, ready = new Set();
    if (small) return show(el('section', { className: 'screen sheet party' }, el('div', {}, mid, label === 'Bereit' ? text(players[0]) : players.map((p) => el('div', { className: 'chipline', style: paint(p.color) }, el('b', {}, p.name), text(p))), btn(label, () => ok(), 'main'))));
    const u = Math.min(innerWidth, innerHeight) / 100, pads = padsFor(seats, innerWidth / u, innerHeight / u), from = performance.now();
    const cards = players.map((p, i) => {
      const { side, x, y, w } = pads[i], b = btn(label, () => { if (performance.now() - from < 700) return; ready.add(i); beep(520); b.disabled = true; b.textContent = 'Warte auf die anderen'; if (!everyone || ready.size === players.length) ok(); }, 'main');
      const d = 15 * u, [px, py] = [[x * u, innerHeight - d], [d, y * u], [x * u, d], [innerWidth - d, y * u]][side];
      return el('div', { className: 'place', style: `${paint(p.color)};left:${px}px;top:${py}px;width:${Math.max(w, 40) * u}px;height:${27 * u}px;transform:translate(-50%,-50%) rotate(${side * 90}deg)` }, el('b', {}, p.name), text(p), b);
    });
    show(el('section', { className: 'screen party' }, el('div', { className: 'heart' }, mid), cards));
  });
}
const partyGames = () => (opt('stimme') && !deaf && navigator.mediaDevices?.getUserMedia ? [...RUNDE, ...RUFE] : RUNDE);
let deaf = false; // Mikrofon nicht erlaubt: dann bis zum Neuladen nur Spiele ohne Stimme
async function special() {
  const e = game.party, g = [...RUNDE, ...RUFE].find((x) => x.id === e.id), s = B.SPECIALS[e.what], players = B.alive(game), n = players.length;
  if (!g || !s || n < 2) { game.party = null; save(); return turn(); }
  if (g.voice && !opt('stimme')) { e.id = instead(g, RUNDE).id; e.again = false; save(); return special(); } // inzwischen im Menü ausgeschaltet
  const at = players.map(seatOf), seats = at.every(Boolean) ? at : seatsFor(n), rule = s.text(money(e.n), money(e.n * 2), B.tempoOf(game));
  beep(392, 523, 659, 784);
  const act = await around4(players, seats, [el('small', {}, 'Sonderereignis'), el('h2', {}, s.name), preview(g, true), el('b', {}, g.name)], () => [el('strong', {}, rule), P(g.how), game.final >= B.koOf(game) && P('Wer Letzter wird und am wenigsten besitzt, ist raus!')], 'Bereit', true, { swap: e.again && !e.swapped && 'Anderes Spiel', probe: !tried(g), tested: tried(g) });
  if (act === 'tausch') { Object.assign(e, { id: instead(g, partyGames()).id, swapped: true }); save(); return special(); }
  const mic = g.voice ? await openMic().catch(() => null) : null;
  if (g.voice && !mic) { deaf = true; e.id = instead(g, RUNDE).id; save(); toast('Kein Mikrofon, darum ein anderes Spiel'); return special(); }
  if (act === 'probe') { store.set('probe', attempt(g)); show(); await playAll(app, g, players, { seats, tone: sound, mic, probe: true }).finally(() => mic?.stop()); return special(); }
  remember(g.id); show(); const { places } = await playAll(app, g, players, { seats, tone: sound, mic }).finally(() => mic?.stop()), rank = Object.fromEntries(players.map((p, i) => [p.color, places[i]])), low = Math.max(...places); let card = null;
  if (e.what === 'raub' && low > 1) {
    const to = any(players.filter((p) => rank[p.color] === 1)), from = any(players.filter((p) => rank[p.color] === low)), list = B.loose(game, from.color);
    if (list.length) card = { from: from.color, to: to.color, i: await pickCard(to.color, `Welche Karte nimmst du von ${from.name}?`, list, true) };
  }
  const said = B.settleParty(game, rank, card), best = players.find((p) => rank[p.color] === 1);
  if (game.final && low > 1) { const worth = Object.fromEntries(B.standing(game, current(game).color, board).list.map((k) => [k.color, k.total])); for (const p of B.outOf(game, rank, worth)) if (B.alive(game).length > 1) { B.bankrupt(game, p.color, best.color); said[p.color] += ` Du bist raus! Gib alles an ${best.name}.`; } }
  const over = B.alive(game).length < 2; if (!over && current(game).out) B.nextTurn(game); save(); if (low > 1) kaching();
  await around4(players, seats, [el('small', {}, g.name), el('h2', {}, s.name)], (p) => [el('strong', {}, low === 1 ? 'Unentschieden' : rank[p.color] === 1 ? 'Gewonnen!' : `${rank[p.color]}. Platz`), P(said[p.color])], 'Weiter', true);
  if (over) return finish(); table(); toast(`${current(game).name} ist dran`);
}

// ---- Glücksfeld Frei Parken ----
// Der Letzte sucht sich ein Angebot aus, der Führende muss um etwas spielen, dazwischen gibt es eine kleine Überraschung.
// Das Ereignis wird gespeichert, damit Neuladen nichts ändert. Karten mit Gebäuden in der Farbe sind immer geschützt.
const CHEST = 3000, HELP = 700, NEXT_STATION = 25;
function parkEvent(c) {
  const { level } = B.standing(game, c, board), others = B.alive(game).filter((p) => p.color !== c), free = B.freeFields(game), e = { kind: 'park', level };
  if (level === 'tief' || level === 'hinten') {
    const more = [free.length && 'bank', 'truhe', others.length > 1 && 'hilfe'].filter(Boolean);
    e.offers = [others.some((p) => B.loose(game, p.color).length) && 'wunsch', level === 'tief' ? 'geschenk' : any(more)].filter(Boolean);
    if (e.offers.length < 2) e.offers.push(any(more.filter((k) => !e.offers.includes(k))));
    e.gift = free.length ? any(free) : null;
  } else if (level === 'vorn') {
    const cards = B.loose(game, c), rich = player(game, c).balance >= 1000;
    e.what = any([cards.length && 'zurueck', cards.length && 'zurueck', cards.length && 'abgeben', rich && 'spende', 'razzia'].filter(Boolean));
    e.i = cards.length ? any(cards) : null; e.n = B.scaled(Math.min(3000, Math.max(500, Math.round(player(game, c).balance / 1000) * 100)), B.tempoOf(game).hard);
  } else e.what = any(['fund', 'runde', 'bahn', 'wette', 'nochmal']);
  return e;
}
// Alleine gegen die Aufgabe. Schwer heißt immer: schwer für das eigene Alter. Ohne Minispiele entscheiden die Würfel.
async function dare(c, hard) {
  const p = player(game, c), small = levelOf(p.age) < 2;
  if (!opt('minis')) {
    const need = hard ? 8 : 6, d = B.throwDice({}), won = d[0] + d[1] >= need;
    await tell(c, 'Die Würfel entscheiden', P(`Du brauchst mindestens ${need}.`)); await tell(c, won ? 'Geschafft!' : 'Leider nicht', el('div', { className: 'dice' }, d.map(makeDie)));
    return won;
  }
  const id = tiltTime() ? draw1(NEIGUNG, soloPool()) : tableGame();
  recall(id);
  return !!(await runGame(SOLO.find((g) => g.id === id), [p], { haste: hard && !small ? 0.9 : 1, pool: soloPool() })).win;
}
function pickCard(c, title, list, must) {
  return new Promise((ok) => sheet(c, el('h2', {}, title), el('div', { className: 'deeds' }, list.map((i) => btn([nameOf(i), el('small', {}, game.props[i] ? `von ${player(game, game.props[i].owner).name}` : money(priceNow(i)))], () => ok(i), 'deed', { style: `--c:${GROUPS[FIELDS[i].t][1]}` }))), !must && btn('Zurück', () => ok(null), 'ghost')));
}
async function parking(c) {
  if (game.event?.kind === 'olympia') return olympics(c, game.event);
  if (game.event?.kind !== 'park') { game.event = parkEvent(c); if (!game.event.offers && opt('olympia') && opt('minis') && Math.random() < 0.3) return olympics(c, olympiaEvent()); save(); } // wer hinten liegt, bekommt immer sein Angebot
  const e = game.event, p = player(game, c), { list, place } = B.standing(game, c, board), last = list[list.length - 1], lead = list[0];
  const clear = () => { game.event = null; B.settleField(game); }, leave = (text) => { clear(); note = text; save(); turn(); };
  const joy = (text) => { note = text; save(); kaching(); beep(520, 660, 780, 1040); turn(); };
  const ranks = el('ul', { className: 'ranks' }, list.map((k, i) => el('li', { className: k.color === c ? 'me' : '' }, el('i', { style: `--w:${Math.max(4, (k.total / Math.max(1, lead.total)) * 100)}%;--c:${COLORS[k.color].bg}` }), el('b', {}, `${i + 1}. ${k.name}`), el('span', {}, money(k.total)))));

  if (e.offers) {
    const names = { wunsch: 'Wunschkarte: sehr schwer', geschenk: 'Geschenk annehmen', bank: 'Freie Karte: mittel', truhe: 'Schatztruhe: mittel', hilfe: 'Nachbarn helfen: mittel' };
    const about = { wunsch: 'Such dir eine Karte von einem Mitspieler aus. Gewinnst du ein sehr schweres Spiel, gehört sie dir.', geschenk: e.gift !== null ? 'Die Bank schenkt dir eine Besitzkarte, ganz ohne Spiel.' : `Die Bank schenkt dir ${money(2000)}, ganz ohne Spiel.`, bank: 'Such dir eine freie Karte bei der Bank aus und spiel darum.', truhe: `Gewinnst du das Spiel, sind ${money(CHEST)} drin. Sonst bleiben dir ${money(300)}.`, hilfe: `Gewinnst du das Spiel, gibt dir jeder Mitspieler ${money(HELP)}.` };
    const a = await ask(c, [el('h2', {}, 'Glücksfeld: Jetzt holst du auf!'), ranks, e.offers.map((k) => P(about[k]))], [...e.offers.map((k) => [names[k], k, 'main']), ['Zum Tisch', '', 'ghost']]);
    if (!a) return table();
    if (a === 'geschenk') {
      const free = B.freeFields(game), i = free.includes(e.gift) ? e.gift : free.length ? any(free) : null;
      if (i === null) { B.transfer(game, BANK, c, 2000, 'Geschenk', clear); return joy(`Geschenkt: ${money(2000)}`); }
      B.handOver(game, i, c, clear); save(); kaching(); await tell(c, 'Geschenkt!', tile(i), P('Nimm dir die Besitzkarte von der Bank.')); return joy(`${nameOf(i)} gehört jetzt dir`);
    }
    if (a === 'truhe') { const won = await dare(c), n = won ? CHEST : 300; B.transfer(game, BANK, c, n, 'Schatztruhe', clear); return won ? joy(`In der Truhe waren ${money(n)}`) : (save(), note = `Trostpreis: ${money(n)}`, turn()); }
    if (a === 'hilfe') { if (!(await dare(c))) return leave('Diesmal hilft dir leider niemand'); B.payments(game, list.filter((k) => k.color !== c).map((k) => ({ from: k.color, to: c, n: HELP })), 'Nachbarschaftshilfe', clear); return joy('Alle haben dir geholfen'); }
    const pool = a === 'wunsch' ? list.filter((k) => k.color !== c).flatMap((k) => B.loose(game, k.color)) : B.freeFields(game);
    if (!pool.length) { e.offers = ['truhe']; save(); toast('Es ist keine Karte mehr da'); return parking(c); }
    const i = await pickCard(c, a === 'wunsch' ? 'Welche Karte möchtest du?' : 'Welche freie Karte möchtest du?', pool); if (i === null) return parking(c);
    if (!(await dare(c, a === 'wunsch'))) return leave(`${nameOf(i)} bekommst du diesmal nicht`);
    const from = game.props[i]?.owner; B.handOver(game, i, c, clear); save(); kaching();
    await tell(c, 'Gewonnen!', tile(i), P(from ? `${player(game, from).name} gibt dir die Besitzkarte.` : 'Nimm dir die Besitzkarte von der Bank.')); return joy(`${nameOf(i)} gehört jetzt dir`);
  }

  if (e.level === 'vorn') {
    // Wurde die Karte inzwischen verkauft oder bebaut, steht eine andere auf dem Spiel
    if ((e.what === 'zurueck' || e.what === 'abgeben') && !e.lost) { const cards = B.loose(game, c); if (!cards.includes(e.i)) { if (cards.length) e.i = any(cards); else e.what = 'razzia'; save(); } }
    const to = last.color === c ? BANK : last.color, who = to === BANK ? 'die Bank' : last.name, card = e.what === 'zurueck' || e.what === 'abgeben';
    const text = { zurueck: 'Verlierst du, geht diese Karte zurück an die Bank.', abgeben: `Verlierst du, bekommt ${who} diese Karte.`, spende: `Verlierst du, gibst du ${who} ${money(e.n)}.`, razzia: 'Emil hat eine Razzia ausgelöst. Verlierst du, musst du ins Gefängnis.' }[e.what];
    if (!e.lost) {
      if (!(await ask(c, [el('h2', {}, 'Glücksfeld: Du führst, wehr dich!'), ranks, card && tile(e.i), P(text), P('Das Spiel ist sehr schwer. Gewinnst du, behältst du alles.')], [['Spielen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
      if (await dare(c, true)) { beep(520, 660, 780); return leave('Verteidigt! Du behältst alles'); }
      e.lost = true; save();
    }
    if (card) { const i = e.i, name = nameOf(i); await tell(c, 'Verloren', tile(i), P(e.what === 'zurueck' || to === BANK ? 'Leg die Besitzkarte zurück zur Bank.' : `Gib die Besitzkarte an ${who}.`)); if (!B.handOver(game, i, e.what === 'zurueck' ? BANK : to, clear)) clear(); note = `${name} ist weg`; save(); beep(300, 220); return turn(); }
    if (e.what === 'razzia') { aim = B.JAIL; await tell(c, 'Erwischt!', P('Stell deine Figur ins Gefängnis.')); aim = null; game.event = null; B.goToJail(game); note = 'Du sitzt im Gefängnis'; save(); return turn(); }
    const n = Math.min(e.n, p.balance); if (!n) return leave('Du hast gerade nichts zu geben');
    if (!(await ask(c, [el('h2', {}, `Du gibst ${who} etwas ab`), el('div', { className: 'big' }, money(n))], [['Bezahlen', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
    if (await must(c, to, n, () => B.transfer(game, c, to, n, 'Glücksfeld', clear))) { note = `${who === 'die Bank' ? 'Die Bank' : who} hat ${money(n)} bekommen`; turn(); }
    return;
  }

  const small = { fund: ['Emil hat im Gebüsch eine Geldbörse gefunden und schenkt sie dir.', `+${money(500)}`], runde: ['Straßenfest! Alle bekommen etwas von der Bank.', `Je ${money(300)}`], bahn: [`Freifahrt: Du fährst kostenlos weiter zum ${nameOf(NEXT_STATION)}.`], wette: [`Emil wettet mit dir. Gewinnst du das Spiel, zahlt er ${money(800)}.`], nochmal: ['Rückenwind! Du darfst gleich noch einmal würfeln.'] }[e.what];
  if (!(await ask(c, [el('h2', {}, `Glücksfeld: Du bist auf Platz ${place}`), ranks, P(small[0]), small[1] && el('div', { className: 'big' }, small[1])], [[e.what === 'wette' ? 'Spielen' : 'Weiter', true, 'main'], ['Zum Tisch', false, 'ghost']]))) return table();
  if (e.what === 'fund') { B.transfer(game, BANK, c, 500, 'Fund', clear); return joy(`Gefunden: ${money(500)}`); }
  if (e.what === 'runde') { B.payments(game, list.map((k) => ({ from: BANK, to: k.color, n: 300 })), 'Straßenfest', clear); return joy(`Alle haben ${money(300)} bekommen`); }
  if (e.what === 'wette') { if (!(await dare(c))) return leave('Emil gewinnt die Wette, du zahlst nichts'); B.transfer(game, BANK, c, 800, 'Wette', clear); return joy(`Wette gewonnen: ${money(800)}`); }
  if (e.what === 'nochmal') { B.encore(game, () => { game.event = null; }); note = 'Rückenwind: Würfle noch einmal'; save(); return turn(); }
  B.ride(game, NEXT_STATION, () => { game.event = null; }); save(); beep(400, 500, 600);
  await tell(c, 'Freifahrt!', tile(NEXT_STATION), P(`Stell deine Figur auf ${nameOf(NEXT_STATION)}.`)); turn();
}

// ---- Minispiele starten: erst erklären, dann zählen, dann spielen ----
// Drehung der beiden Hälften. Im Querformat liegt die Trennlinie von oben nach unten, sonst quer.
function rotsFor(players, team) { // team: Koop, beide sitzen vor demselben Bild
  if (players.length === 1) return { rots: [turnOf(players[0].color)] };
  const at = game?.fixed ? players.map((p) => turnOf(p.color)) : wide() && game ? [0, 0] : [2, 0], start = team ? (game?.fixed ? at : [0, 0]) : at[0] === at[1] && (!wide() || at[0] % 2) ? (wide() ? [1, 3] : [2, 0]) : at, key = `${team ? 'team' : ''}${wide() ? 'quer' : 'hoch'}${start.join('')}`, saved = store.get('rots', {});
  return { rots: saved[key] || start, turn(i) { const n = [...this.rots]; n[i] = (n[i] + 1) % 4; store.set('rots', { ...saved, [key]: n }); } };
}
// Proberunde: vor jedem Spiel in der Partie einmal, halb so lang und ohne Wertung. Gemerkt je Zug und Spiel, damit Neuladen keine zweite schenkt.
const attempt = (g) => [game?.count || 0, game?.turn, game?.log.length, g.id].join();
const tried = (g) => store.get('probe', '') === attempt(g);
// Nur beim Üben: ein Knopf zum Abbrechen mit Rückfrage. Solange sie offen ist, steht das Spiel still.
let training = false; const QUIT = Symbol('abgebrochen');
const practise = async (run) => { const keep = game; game = null; training = true; try { return await run(); } catch (e) { if (e !== QUIT) throw e; return QUIT; } finally { game = keep; training = false; } };
async function escapable(start, options, corner) {
  if (!training) return start(options);
  const stop = { paused: false, gone: false }; let box;
  const x = btn('', () => {
    if (box) return; stop.paused = true; const close = (gone) => () => { box.remove(); box = null; stop.paused = false; stop.gone = gone; };
    box = el('div', { className: 'popup', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Spiel abbrechen' }, el('div', {}, el('h2', {}, 'Bist du sicher?'), P('Das Spiel wird abgebrochen und du kommst zurück zur Spieleauswahl.'), btn('Weiterspielen', close(false), 'main'), btn('Ja, abbrechen', close(true)))); document.body.append(box);
  }, `quit ${corner}`, { ariaLabel: 'Abbrechen' }); x.append('✕', el('span', {}, ' Abbrechen')); document.body.append(x);
  try { const r = await start({ ...options, stop }); if (!r) throw QUIT; return r; } finally { x.remove(); box?.remove(); }
}
const play = (root, g, players, options) => escapable((o) => startPlay(root, g, players, o), options, g.koop && players.length > 1 ? 'right' : '');
const playAll = (root, g, players, options) => escapable((o) => startAll(root, g, players, o), options, '');
async function runGame(g, players, more = {}) { // skip: ohne Erklärung, back: mit „Zurück“, liefert dann null
  const duel = players.length === 2, ready = new Set(), roles = more.roles || (Math.random() < 0.5 ? [0, 1] : [1, 0]); let draw, sensor, again = !!more.pool && seen(g.id);
  const born = performance.now(), early = () => performance.now() - born < 900, tested = !more.back && tried(g); // Ein Doppeltipp vom Bild davor darf die Anleitung nicht wegdrücken
  const swap = () => { if (early()) return; again = false; g = instead(g, more.pool); recall(g.id); more.swapped?.(g.id); ready.clear(); beep(440, 660); draw(); };
  const stay = more.skip || await new Promise((ok) => {
    draw = () => {
      const r = rotsFor(players, g.koop), side = duel && wide(), hw = side ? innerWidth / 2 : innerWidth, hh = side ? innerHeight : innerHeight / players.length;
      const card = (p, i) => {
        const l = levelOf(p.age), rule = g.koop ? (duel ? 'Ihr gewinnt oder verliert zusammen.' : `Emil hilft dir: ${g.roles[1 - roles[0]].name}.`) : PARTY.includes(g) ? 'Du spielst gegen Emil. Dein Knopf liegt vor dir.' : g.olympia ? 'Du spielst gegen drei Computer.' : g.shared ? (duel ? '' : 'Du spielst gegen Emil.') : !duel ? `Ziel: ${g.solo && !g.tilt ? 'das Tor' : `${Math.ceil(g.goal[l] * (more.ease ?? 1))} ${Math.ceil(g.goal[l] * (more.ease ?? 1)) === 1 ? 'Punkt' : 'Punkte'}`}` : g.most ? 'Wer am Ende mehr Punkte hat, gewinnt.' : 'Wer zuerst am Ziel ist, gewinnt.';
        const go = btn(ready.has(i) ? 'Gleich geht es los' : 'Bereit', () => { if (early()) return; if (g.tilt) sensor ??= openTilt(upright); ready.add(i); beep(520); if (ready.size === players.length) ok(true); else draw(); }, 'main', { disabled: ready.has(i) });
        return el('div', { className: 'intro', style: paint(p.color) }, el('div', { style: `width:${Math.min(560, (r.rots[i] % 2 ? hh : hw) * 0.88)}px;transform:rotate(${r.rots[i] * 90}deg)` }, el('h2', {}, g.name), l === 4 && el('p', { className: 'ultra' }, 'Stufe: Unmöglich'), P(g.how), g.koop && el('p', { className: 'role' }, el('b', {}, `Deine Aufgabe: ${g.roles[roles[i]].name}`), g.roles[roles[i]].how), g.voice && duel && P('Ihr spielt nacheinander.'), tested && P('Die Probe ist vorbei. Jetzt zählt es!'), el('small', {}, `${p.name}${l === 4 ? '' : `, ${LEVELS[l]}`}. ${rule}`), go, !more.back && !tried(g) && btn('Erst testen', () => { if (early()) return; if (g.tilt) sensor ??= openTilt(upright); beep(520); ok('probe'); }, 'probe'), again && el('div', { className: 'again' }, P('Dieses Spiel war in eurer Partie schon dran.'), btn('Anderes Spiel', swap)), (duel || g.koop) && el('div', { className: 'row' }, more.back && btn('Zurück', () => ok(false)), g.koop && btn('Aufgabe tauschen', () => { if (early()) return; roles.reverse(); ready.clear(); beep(440, 660); draw(); }), duel && btn('Text drehen', () => { r.turn(i); draw(); }))));
      };
      show(el('section', { className: 'screen versus' + (side ? ' side' : '') }, players.map(card)));
    };
    draw(); addEventListener('resize', draw);
  });
  removeEventListener('resize', draw); if (!stay) return null; show();
  if (stay === 'probe') {
    store.set('probe', attempt(g)); await perform(g, players, { ...more, roles, probe: true }, sensor);
    return runGame(g, players, { ...more, roles, pool: again ? more.pool : null }); // neue Anleitung, neue Zufallswerte
  }
  remember(g.id); return perform(g, players, { ...more, roles }, sensor);
}
// Ein Spiel für alle, allein gegen Emil. Er sitzt gegenüber und spielt so gut wie deine Stufe. Bei Gleichstand gewinnst du.
async function againstEmil(g, p, more) {
  const mic = g.voice ? await openMic().catch(() => null) : null;
  if (g.voice && !mic) { deaf = true; toast('Kein Mikrofon, darum ein anderes Spiel'); return runGame(instead(g, soloPool()), [p], { ...more, probe: false }); }
  const seat = seatOf(p) || seatsFor(2)[0], emil = { name: 'Emil', color: p.color === 'orange' ? 'blau' : 'orange', age: p.age };
  const { places } = await playAll(app, g, [p, emil], { seats: [seat, { side: (seat.side + 2) % 4, at: 0.5 }], tone: sound, bots: [1], mic, probe: more.probe }).finally(() => mic?.stop());
  return { win: places[0] === 1 };
}
function perform(g, players, more, sensor) {
  if (PARTY.includes(g)) return againstEmil(g, players[0], more);
  if (g.tilt) return tiltGame(g, players[0], more, sensor || openTilt(upright));
  if (g.voice) return voiceGame(g, players, more);
  const { rots } = rotsFor(players, g.koop); return play(app, g, players, { rots, face: g.koop && game?.fixed ? turnOf(B.current(game).color) : rots[0], tone: sound, ...more });
}
// Stimmspiele: Ein Mikrofon hört alle, darum spielt man zu zweit nacheinander. Töne bleiben aus, sonst hört die App sich selbst.
// Neigung: Gerät hochnehmen, kurz ausprobieren, spielen und wieder in die Brettmitte legen
let stiff = false; // kein Sensor oder nicht erlaubt: dann bis zum Neuladen keine Neigungsspiele in der Partie
async function tiltGame(g, p, more, opening) {
  const s = await opening, rot = turnOf(p.color); stiff = !s;
  try {
    if (s) { await holdIt(s, p, rot); } else await tell(p.color, 'Mit dem Finger', P('Der Neigungssensor ist nicht erlaubt oder nicht da.'), P(g.touch));
    show(); const r = await play(app, g, [p], { rots: [rot], tone: sound, ...more, tilt: s });
    if (s && lageNow() && game && !more.probe) await tell(p.color, r.win ? 'Geschafft!' : 'Diesmal nicht geschafft', P('Leg das Gerät wieder in die Brettmitte, so wie vorher. Der Pfeil muss auf deine Figur zeigen.'));
    return r;
  } finally { s?.stop(); }
}
// Beim ersten Mal lernt die App, wo rechts ist. Danach zeigt eine Kugel, wie das Gerät gekippt ist, und man stellt ein, wie stark es reagiert.
async function holdIt(s, p, rot) {
  const known = store.get('kipp', null), sheet3 = (...kids) => show(el('section', { className: `screen sheet ${face(p.color)}`, style: paint(p.color) }, el('div', {}, kids)));
  Object.assign(s, { turn: 0, force: 2 }, known);
  const keep = () => store.set('kipp', { turn: s.turn, force: s.force });
  const learnRight = async () => {
    await ask(p.color, [el('h2', {}, 'Nimm das Gerät in die Hand'), P('Halte es ruhig und so, wie es bequem ist. Das zählt dann als gerade.')], [['So halte ich es', true, 'main']]);
    s.zero(); let since = 0, want = null;
    await new Promise((ok) => {
      const bar = el('i');
      sheet3(el('h2', {}, 'Kipp die rechte Seite nach unten'), P('Einmal deutlich kippen und kurz halten. Damit lernt die App, wo bei dir rechts ist.'), el('div', { className: 'meter' }, bar), btn('Überspringen', () => { clearInterval(timer); ok(); }, 'ghost'));
      const timer = setInterval(() => {
        if (!bar.isConnected) { clearInterval(timer); return ok(); }
        const k = s.learn(rot); if (k === null || k !== want) { want = k; since = Date.now(); }
        const part = k === null ? 0 : (Date.now() - since) / 500; bar.style.width = `${Math.min(1, part) * 100}%`;
        if (part >= 1) { clearInterval(timer); s.turn = k; keep(); beep(520, 780); ok(); }
      }, 33);
    });
  };
  if (!known) await learnRight();
  for (;;) {
    const act = await new Promise((ok) => {
      const dot = el('i'), end = (v) => { clearInterval(timer); ok(v); }, now = el('b'), names = ['sehr ruhig', 'ruhig', 'mittel', 'flink', 'sehr flink'];
      const range = el('input', { type: 'range', min: 0, max: 4, step: 1, value: s.force, 'aria-label': 'Empfindlichkeit', oninput: () => { s.force = +range.value; now.textContent = names[s.force]; keep(); } }); now.textContent = names[s.force];
      sheet3(el('h2', {}, known ? 'Nimm das Gerät in die Hand' : 'Probier es aus'), P('Kipp es ein bisschen: Die Kugel rollt dorthin, wo es tiefer ist.'),
        el('div', { className: 'level', ariaHidden: 'true' }, dot), el('label', { className: 'force' }, el('span', {}, 'Reagiert ', now), range), P('Zum Start hältst du es ruhig, das zählt dann als gerade.'), btn('Los', () => end('los'), 'main'),
        el('div', { className: 'row' }, btn('Neu ausrichten', () => s.zero(), 'ghost'), btn('Rollt falsch herum', () => end('lernen'), 'ghost'), btn('Messwerte', () => end('werte'), 'ghost')));
      s.zero(); const timer = setInterval(() => { if (!dot.isConnected) return clearInterval(timer); const l = s.lean(rot); dot.style.transform = `translate(${l.x * 165}%,${l.y * 165}%)`; }, 33);
    });
    if (act === 'los') return;
    if (act === 'lernen') { await learnRight(); continue; }
    s.zero(); const values = el('p', { className: 'report' }), timer = setInterval(() => { values.textContent = s.report(rot); }, 250); values.textContent = s.report(rot);
    for (;;) {
      const a = await ask(p.color, [el('h2', {}, 'Messwerte'), P('Kipp die rechte Seite nach unten, halte das Gerät so und tippe auf „Kopieren“.'), values], [['Kopieren', true, 'main'], ['Zurück', false, 'ghost']]);
      if (!a) break; navigator.clipboard?.writeText(s.report(rot)).then(() => toast('Kopiert'), () => toast('Kopieren geht hier nicht'));
    }
    clearInterval(timer);
  }
}
async function voiceGame(g, players, more) {
  const duel = players.length === 2, points = [], heard = !!navigator.mediaDevices?.getUserMedia; let last;
  let mic = heard ? await openMic().catch(() => null) : null;
  if (!mic) await tell(players[0].color, 'Mit dem Finger', P('Das Mikrofon ist nicht erlaubt oder nicht da.'), P(g.touch));
  try {
    for (const [i, p] of players.entries()) {
      if (duel) await ask(p.color, [el('h2', {}, `${p.name} ist dran`), i > 0 && P(`${players[0].name} hat ${points[0]} Punkte.`), P(mic ? g.how : g.touch)], [['Los', true, 'main']]);
      if (mic && g.voice === 'pitch' && !(await learnRange(mic, p))) { mic.stop(); mic = null; }
      if (mic && g.voice === 'words' && !(await learnWords(mic, p))) { mic.stop(); mic = null; }
      show();
      last = await play(app, g, [p], { rots: [turnOf(p.color)], tone: mic ? () => {} : sound, ...more, mic, open: duel });
      if (mic) mic.onWord = null;
      points.push(last.score);
    }
  } finally { mic?.stop(); }
  return duel ? { winner: points[0] === points[1] ? -1 : points[0] > points[1] ? 0 : 1 } : last;
}
// Jede Stimme liegt woanders: Einmal ganz tief und einmal hoch singen, danach reicht die Leiter genau von unten bis oben.
function learnRange(mic, p) {
  const key = `umfang.${p.color}.${p.name}`, LEAST = 5; let known = store.get(key, null), low = null, held = [], deep = 0; // deep: wie lange nach dem tiefen Ton noch nichts Höheres kam
  return new Promise((ok) => {
    const head = el('h2', {}), info = el('p', { role: 'status' }), bar = el('i'), dot = el('i'), ladder = el('div', { className: 'ladder', ariaHidden: 'true' }), go = btn('Los', () => end(true), 'main'), again = btn('Neu einstellen', () => { known = low = null; held = []; deep = 0; draw(); }, 'ghost'), meter = el('div', { className: 'meter' }, bar);
    let timer = 0; const end = (v) => { clearInterval(timer); if (v) mic.range = known; ok(v); };
    const draw = (hint) => {
      go.hidden = again.hidden = ladder.hidden = !known; meter.hidden = !!known;
      head.textContent = known ? 'Sing die Leiter hoch und runter' : low === null ? 'Sing deinen tiefsten Ton' : 'Und jetzt deinen höchsten';
      info.textContent = hint || (known ? 'Der Punkt zeigt deinen Ton: tief ist unten, hoch ist oben.' : low === null ? 'So tief, wie es bequem geht, und kurz halten: Muuuuh!' : 'So hoch, wie es bequem geht, und kurz halten: Iiiiih!');
      if (known) ladder.replaceChildren(...ladderOf(known).map((k) => el('span', { style: `bottom:${((k.v - known.lo) / (known.hi - known.lo)) * 100}%` }, k.name)), dot);
    };
    const hear = () => {
      if (!head.isConnected) return clearInterval(timer);
      const v = mic.tone();
      if (known) { dot.hidden = v === null; if (v !== null) dot.style.bottom = `${Math.min(1, Math.max(0, (v - known.lo) / (known.hi - known.lo))) * 100}%`; return; }
      // Ein Ton zählt, wenn er eine knappe Sekunde ungefähr gleich bleibt
      if (v !== null && low !== null && v < low + LEAST) { held = []; if (++deep === 40) draw('Das ist noch nicht viel höher. Trau dich, noch höher!'); } else if (v === null) held = held.slice(1); else { held.push(v); if (Math.max(...held) - Math.min(...held) > 3) held = [v]; }
      bar.style.width = `${Math.min(1, held.length / 16) * 100}%`; if (held.length < 16) return; bar.style.width = '0';
      const tone = [...held].sort((a, b) => a - b)[8]; held = [];
      if (low === null) { low = tone; beep(330); return draw(); }
      known = { lo: low + 0.5, hi: tone - 0.5 }; store.set(key, known); beep(520, 780); draw(); // ein kleiner Rand, damit man unten und oben sicher ankommt
    };
    sheet(p.color, head, info, meter, ladder, go, again, btn('Lieber mit dem Finger', () => end(false), 'ghost')); draw(); timer = setInterval(hear, 50);
  });
}
// Jede Stimme klingt anders: Einmal „links“ und „rechts“ vorsagen, danach kennt die App sie auf diesem Gerät.
function learnWords(mic, p) {
  const key = `stimme.${p.color}.${p.name}`; let models = store.get(key, null);
  mic.guess = (w) => guess(w, models);
  return new Promise((ok) => {
    const word = el('div', { className: 'big' }), info = el('p', { role: 'status' }), bar = el('i'), marks = el('div', { className: 'steps' }), again = btn('Neu vorsagen', () => { models = null; fresh = { links: [], rechts: [] }; draw(); }, 'ghost'), go = btn('Los', () => end(true), 'main');
    let fresh = { links: [], rechts: [] }, timer = 0;
    const end = (v) => { clearInterval(timer); mic.onWord = null; ok(v); };
    const turnWord = () => (fresh.links.length <= fresh.rechts.length ? 'links' : 'rechts');
    const draw = (said) => {
      go.hidden = !models; again.hidden = !models;
      word.textContent = models ? (said ? `„${said}“` : 'Probier es aus') : `„${turnWord()}“`; info.textContent = models ? 'Ruf „links“ oder „rechts“ und schau, ob die App dich versteht.' : 'Ruf das Wort laut und kurz:';
      marks.replaceChildren(...[0, 1, 2, 3, 4, 5].map((k) => el('i', { className: models || k < fresh.links.length + fresh.rechts.length ? 'on' : '' }, '●')));
    };
    mic.onWord = (w) => {
      if (models) return draw(guess(w, models));
      fresh[turnWord()].push(w.map((f) => f.map((v) => Math.round(v * 100) / 100)));
      if (fresh.rechts.length === 3) { models = fresh; store.set(key, models); } draw();
    };
    sheet(p.color, el('h2', {}, `${p.name}, zeig deine Stimme`), info, word, marks, el('div', { className: 'loud' }, bar), go, again, btn('Lieber mit dem Finger', () => end(false), 'ghost'));
    timer = setInterval(() => { if (!bar.isConnected) return clearInterval(timer); bar.style.width = `${mic.level * 100}%`; }, 60); draw();
  });
}
const KINDS = [['Alle zusammen', RUNDE], ['Koop: zu zweit ein Ziel', KOOP], ['Physik: malen und staunen', PHYSIK], ['Modern', MODERN], ['Olympia: allein gegen drei', OLYMPIA], ['Arcade', ARCADE], ['Mit der Stimme', [...RUFE, ...STIMME]], ['Mit Neigung', NEIGUNG], ['Gefängnis', [AUSBRUCH]], ['Ruhige Spiele', CALM]], SHELF = KINDS.flatMap(([group, l]) => l.map((g) => ({ g, group })));
const shelf = () => store.get('practice', { a: 3, b: 3, duel: false });
// Jedes Vorschaubild ist ein Streifen aus vier Bildern. Mit „live“ laufen sie nacheinander ab.
const preview = (g, live) => { film(); return el('span', { className: 'shot' + (live ? ' live' : ''), style: `background-image:url(vorschau/${g.id}.webp)`, ariaHidden: 'true' }); };
// Vier Bilder in 2,8 Sekunden. Eine CSS-Animation würde dafür 60-mal pro Sekunde zeichnen. Ohne Vorschau auf dem Bild hört der Takt auf.
let reel = 0, shot = 0;
function film() {
  if (reel || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  reel = setInterval(() => {
    if (!document.querySelector('.shot')) { clearInterval(reel); reel = 0; return; }
    shot = (shot + 1) % 4; for (const n of document.querySelectorAll('.shot')) n.style.backgroundPositionX = n.classList.contains('live') ? `${(shot * 100) / 3}%` : '';
  }, 700);
}
function practice() {
  const s = shelf(), set = (k, v) => { s[k] = v; store.set('practice', s); practice(); };
  const either = (k, a, b) => el('div', { className: 'either' }, [[a, false], [b, true]].map(([t, v]) => btn(t, () => set(k, v), !!s[k] === v ? 'dark' : '', { ariaPressed: String(!!s[k] === v) })));
  const open = (g) => { s.last = g.id; s.top = document.querySelector('.page')?.scrollTop || 0; store.set('practice', s); detail(g); };
  show(el('section', { className: 'screen page shelf' }, el('div', {},
    el('header', {}, btn('Zurück', start, 'ghost'), el('h2', {}, 'Minispiele'), either('duel', 'Allein', 'Zu zweit'), either('list', 'Karussell', 'Liste')),
    s.list ? KINDS.map(([t, l]) => [el('h3', {}, t), el('div', { className: 'gamelist' }, l.map((g) => { const b = btn(g.name, () => open(g)); b.prepend(preview(g)); return b; }))]) : carousel(s, open))));
  if (s.list) document.querySelector('.page').scrollTop = s.top || 0;
}
// Karussell: wischen, Pfeile oder ein Spiel antippen. Bis zur ersten Berührung dreht es sich langsam von selbst.
function carousel(s, open) {
  const N = SHELF.length, ring = el('div', { className: 'wheel' }), name = el('h2', {}), group = el('p', {}), wrap = (v) => ((v % N) + N) % N;
  let pos = Math.max(0, SHELF.findIndex((x) => x.g.id === s.last)), grab = null, dragged = false, idle = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cards = SHELF.map(({ g }) => { const b = btn('', () => { if (!dragged) open(g); }, 'card3d', { ariaLabel: g.name }); b.replaceChildren(preview(g)); return b; });
  const place = () => {
    const mid = wrap(Math.round(pos));
    cards.forEach((b, i) => {
      let o = wrap(i - pos); if (o > N / 2) o -= N; const d = Math.abs(o), near = d < 3.6;
      if (!near) return b.remove();
      if (!b.isConnected || b.parentNode !== ring) ring.append(b);
      const side = Math.max(-1, Math.min(1, o)); b.style.transform = `translateX(${side * 62 + (o - side) * 34}%) translateZ(${-Math.min(d, 1) * 120 - d * 60}px) rotateY(${-side * 48}deg)`; b.style.zIndex = String(50 - Math.round(d * 10)); b.style.opacity = String(Math.min(1, 3.6 - d));
      b.firstChild.classList.toggle('live', i === mid); b.tabIndex = i === mid ? 0 : -1;
    });
    name.textContent = SHELF[mid].g.name; group.textContent = SHELF[mid].group;
  };
  const go = (to) => { ring.classList.remove('drag'); pos = to; place(); }, step = (n) => { idle = false; go(Math.round(pos) + n); };
  ring.addEventListener('pointerdown', (e) => { idle = false; dragged = false; if (!grab) grab = { id: e.pointerId, x: e.clientX, from: Math.round(pos), at: performance.now() }; });
  ring.addEventListener('pointermove', (e) => { if (grab?.id !== e.pointerId) return; const dx = e.clientX - grab.x; if (!dragged && Math.abs(dx) < 10) return; if (!dragged) { dragged = true; ring.classList.add('drag'); ring.setPointerCapture(e.pointerId); } pos = grab.from - dx / (ring.clientHeight * 0.62); place(); });
  const drop = (e) => { if (grab?.id !== e.pointerId) return; const dx = e.clientX - grab.x, quick = performance.now() - grab.at < 260 && Math.abs(dx) > 24, one = grab.from - Math.sign(dx), to = Math.round(pos); if (dragged) go(quick && to === grab.from ? one : to); grab = null; };
  ring.addEventListener('pointerup', drop); ring.addEventListener('pointercancel', drop);
  place();
  const timer = setInterval(() => { if (!ring.isConnected || !idle) return clearInterval(timer); go(pos + 1); }, 2600);
  const box = el('div', { className: 'carousel' }, ring, el('div', { className: 'under' }, btn('‹', () => step(-1), 'arrow', { ariaLabel: 'Voriges Spiel' }), el('div', {}, name, group), btn('›', () => step(1), 'arrow', { ariaLabel: 'Nächstes Spiel' })));
  box.addEventListener('keydown', (e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n) { e.preventDefault(); step(n); } });
  return box;
}
// „Unmöglich“ ist eine eigene fünfte Stufe über „knifflig“, für jedes Alter gleich. In der Partie gibt es sie nur im Casino bei den höchsten Einsätzen
const ultraSwitch = (s, again) => btn('unmöglich', () => { s.ultra = !s.ultra; store.set('practice', s); if (s.ultra) beep(1040, 1320, 1560); again(); }, `ultra pick${s.ultra ? ' on' : ''}`, { ariaPressed: String(!!s.ultra) });
// Große Vorschau mit Erklärung. Erst „Starten“ beginnt das Spiel, danach landet man wieder hier.
function detail(g) {
  if (RUNDE.includes(g) || RUFE.includes(g)) return partyDetail(g);
  const s = shelf(), ages = [4, 7, 11, ADULT], duel = s.duel && !g.solo, set = (k, v) => { s[k] = v; s.ultra = false; store.set('practice', s); detail(g); };
  const levels = (k, label) => el('div', {}, P(label), el('div', { className: 'row levels' }, LEVELS.slice(0, 4).map((n, i) => btn(n, () => set(k, i), !s.ultra && s[k] === i ? 'dark' : '', { ariaPressed: String(!s.ultra && s[k] === i) }))));
  const ultra = ultraSwitch(s, () => detail(g));
  const run = async () => {
    const ps = [{ name: 'Lila', color: 'lila', age: s.ultra ? IMPOSSIBLE : ages[s.b] }, { name: 'Orange', color: 'orange', age: s.ultra ? IMPOSSIBLE : ages[s.a] }], r = await practise(() => runGame(g, duel ? ps : [ps[1]], { skip: !duel && !g.koop, back: true }));
    if (r && r !== QUIT) detail(g); else practice();
  };
  show(el('section', { className: 'screen page' }, el('div', { className: 'detail' }, preview(g, true), el('div', {},
    el('h2', {}, g.name), P(g.how), g.koop && [...g.roles.map((k) => P([el('b', {}, `${k.name}: `), k.how])), P(duel ? 'Ihr gewinnt oder verliert zusammen.' : 'Allein übernimmt Emil die andere Aufgabe.')], g.voice && P('Dieses Spiel hört dir über das Mikrofon zu. Ohne Mikrofon geht es mit dem Finger.'), g.tilt && P('Du lenkst, indem du das Gerät kippst. Ohne Neigungssensor geht es mit dem Finger.'), s.duel && g.solo && P('Dieses Spiel spielst du allein.'),
    levels('a', duel ? 'Stufe unten' : 'Stufe'), duel && levels('b', 'Stufe oben'), ultra,
    el('div', { className: 'row' }, btn('Zurück', practice, 'ghost'), btn('Starten', run, 'main'))))));
}

// Die Spiele für alle: zwei bis vier Leute, jeder mit eigener Stufe, oder allein gegen Emil
function partyDetail(g) {
  const s = shelf(), ages = [4, 7, 11, ADULT], many = s.many ?? 1, lv = s.lv ??= [3, 3, 3, 3], put = () => { store.set('practice', s); partyDetail(g); }, C = ['orange', 'lila', 'gruen', 'blau'];
  const run = async () => {
    const mic = g.voice ? await openMic().catch(() => null) : null; if (g.voice && !mic) return toast('Dieses Spiel braucht das Mikrofon');
    const ps = Array.from({ length: Math.max(2, many) }, (_, i) => ({ name: many === 1 && i ? 'Emil' : COLORS[C[i]].name, color: C[i], age: s.ultra ? IMPOSSIBLE : ages[lv[many === 1 ? 0 : i]] })); show();
    const r = await practise(() => playAll(app, g, ps, { tone: sound, bots: many === 1 ? [1] : [], mic }).finally(() => mic?.stop()));
    if (r === QUIT) practice(); else detail(g);
  };
  show(el('section', { className: 'screen page' }, el('div', { className: 'detail' }, preview(g, true), el('div', {},
    el('h2', {}, g.name), P(g.how), P(g.voice ? 'Ein Mikrofon hört alle, darum ist immer nur einer dran. Die anderen sind leise.' : 'Jeder drückt nur den Knopf in seiner Farbe am Rand.'),
    el('div', { className: 'row levels' }, ['Gegen Emil', 'Zu zweit', 'Zu dritt', 'Zu viert'].map((t, i) => btn(t, () => { s.many = i + 1; put(); }, many === i + 1 ? 'dark' : '', { ariaPressed: String(many === i + 1) }))),
    Array.from({ length: many }, (_, i) => el('div', { className: 'row levels who', style: `--c:${COLORS[C[i]].bg}` }, LEVELS.slice(0, 4).map((n, k) => btn(n, () => { lv[i] = k; s.ultra = false; put(); }, !s.ultra && lv[i] === k ? 'dark' : '', { ariaPressed: String(!s.ultra && lv[i] === k), ariaLabel: `${COLORS[C[i]].name}: ${n}` })))), ultraSwitch(s, () => partyDetail(g)),
    el('div', { className: 'row' }, btn('Zurück', practice, 'ghost'), btn('Starten', run, 'main'))))));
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
  sheet(color, el('h2', {}, 'Besitz'), funds(color), !list.length && P('Noch keine Besitzkarten.'), myGroups(color).length > 0 && btn('Häuser bauen oder verkaufen', () => builder(color, () => holdings(color, back)), 'main'),
    el('div', { className: 'deeds' }, list.map((i) => { const o = game.props[i]; return btn([nameOf(i), el('small', {}, o.mort ? 'Hypothek' : o.houses ? housesText(o.houses).slice(4) : B.ownsGroup(game, color, i) && FIELDS[i].street ? 'Farbe komplett' : '')], () => deed(color, i, back), 'deed', { style: `--c:${GROUPS[FIELDS[i].t][1]}` }); })),
    btn('Zurück', back, 'ghost'));
}
// Alle gemerkten Beträge zum Nachsehen und Korrigieren
function allValues(color, back) {
  const list = FIELDS.filter((f) => f.price);
  sheet(color, el('h2', {}, 'Preise und Mieten'), P('Tippe auf ein Feld, um einen Betrag zu ändern.'),
    el('div', { className: 'deeds' }, list.map((f) => btn([nameOf(f.i), el('small', {}, money(priceNow(f.i)))], () => values(color, f.i, () => allValues(color, back)), 'deed', { style: `--c:${f.own ? GROUPS[f.t][1] : '#1b1420'}` }))),
    btn('Zurück', back, 'ghost'));
}
function values(color, i, back) {
  const f = FIELDS[i], rents = f.street ? (info(i).rent ??= []) : board.station, again = () => values(color, i, back);
  const row = (name, now, set) => btn([el('span', {}, name), el('b', {}, now ? money(now) : 'noch offen')], async () => { const n = await amount(color, `${nameOf(i)}: ${name}`, now ? `Bisher: ${money(now)}` : ''); if (n) { set(n); saveBoard(); } again(); }, 'value');
  sheet(color, tile(i), el('div', { className: 'values' },
    row(f.own ? 'Kaufpreis' : 'Betrag', priceNow(i), (n) => { board.price[i] = n; }),
    f.street && [0, 1, 2, 3, 4, 5].map((k) => row(`Miete ${housesText(k)}`, rents[k], (n) => { rents[k] = n; })),
    f.t === 'S' && [0, 1, 2, 3].map((k) => row(`Miete bei ${k + 1} ${k ? 'Bahnhöfen' : 'Bahnhof'}`, rents[k], (n) => { rents[k] = n; })),
    f.street && row('Ein Haus kostet', board.house[f.t], (n) => { board.house[f.t] = n; }),
    f.own && [row('Hypothek', info(i).mort, (n) => { info(i).mort = n; }), row('Hypothek auslösen', info(i).unmort, (n) => { info(i).unmort = n; })]),
  f.t === 'U' && P('Die Miete hängt hier von den Würfeln ab.'), btn('Zurück', back, 'ghost'));
}
// Häuser für eine ganze Farbe: erst alles auswählen, dann einmal bezahlen
const myGroups = (color) => [...new Set(B.propsOf(game, color).filter((i) => FIELDS[i].street && B.ownsGroup(game, color, i)).map((i) => FIELDS[i].t))];
const WHY = { gleich: 'Baut gleichmäßig: Die Straßen einer Farbe dürfen sich nur um ein Haus unterscheiden.', hypothek: 'Auf einer Straße dieser Farbe liegt eine Hypothek. Löst sie zuerst aus.', vorrat: 'So viele Häuser oder Hotels hat die Bank nicht mehr.' };
const moveText = (from, to) => {
  const n = (k) => `${k} ${k === 1 ? 'Haus' : 'Häuser'}`;
  return to === 5 ? `Hotel hinstellen${from ? `, ${n(from)} wegnehmen` : ''}` : from === 5 ? `Hotel wegnehmen${to ? `, ${n(to)} hinstellen` : ''}` : to > from ? `${n(to - from)} dazustellen` : `${n(from - to)} wegnehmen`;
};
async function builder(color, back, only) {
  const groups = myGroups(color), t = only ?? (groups.length === 1 ? groups[0] : await ask(color, [el('h2', {}, 'Welche Farbe?'), funds(color)], [...groups.map((k) => [GROUPS[k][0], k, 'swatch', { style: `--c:${GROUPS[k][1]}` }]), ['Zurück', '', 'ghost']]));
  if (!t) return back();
  const ids = FIELDS.filter((f) => f.t === t).map((f) => f.i), cost = await houseCost(color, ids[0]); if (!cost) return back();
  const now = Object.fromEntries(ids.map((i) => [i, game.props[i].houses])), want = { ...now }; let hint = '';
  const act = await new Promise((ok) => {
    const draw = () => {
      const plan = B.buildPlan(game, color, want), n = plan.why ? 0 : B.planCost(plan, cost), short = n > player(game, color).balance, any = ids.some((i) => want[i] !== now[i]);
      const set = (next) => { const p = B.buildPlan(game, color, next); if (p.why) { hint = WHY[p.why] || ''; beep(180); } else { Object.assign(want, next); hint = ''; beep(520); } draw(); };
      const step = (i, d) => btn(d > 0 ? '+' : '−', () => set({ ...want, [i]: want[i] + d }), 'step', { disabled: want[i] + d < 0 || want[i] + d > 5, 'aria-label': `${nameOf(i)}: ein Haus ${d > 0 ? 'mehr' : 'weniger'}` });
      sheet(color, el('h2', {}, `Häuser bei ${GROUPS[t][0]}`), funds(color, n), el('div', { className: 'lots' }, ids.map((i) => el('div', { className: 'lot' + (want[i] !== now[i] ? ' new' : ''), style: `--c:${GROUPS[t][1]}` },
        el('b', {}, nameOf(i)), el('div', { className: 'homes', role: 'img', 'aria-label': want[i] === 5 ? 'Hotel' : `${want[i]} Häuser` }, want[i] === 5 ? el('i', { className: 'hotel' }) : [0, 1, 2, 3].map((k) => el('i', { className: k < want[i] ? 'on' : '' }))),
        el('div', { className: 'steps2' }, step(i, -1), el('span', {}, want[i] === 5 ? 'Hotel' : String(want[i])), step(i, 1))))),
      el('p', { className: 'why', role: 'status' }, short ? 'Dafür reicht dein Geld nicht.' : hint || `Ein Haus kostet ${money(cost)}, beim Verkauf gibt es die Hälfte.`),
      btn(!any ? 'Wähl deine Häuser' : n > 0 ? `Bezahlen: ${money(n)}` : n < 0 ? `Verkaufen: du bekommst ${money(-n)}` : 'Fertig', () => ok(n > 0 ? 'zahlen' : 'fertig'), 'main', { disabled: !any || short }),
      el('div', { className: 'pair' }, btn('Überall ein Haus mehr', () => set(Object.fromEntries(ids.map((i) => [i, Math.min(5, want[i] + 1)]))), 'ghost', { disabled: ids.every((i) => want[i] === 5) }), btn('Zurück', () => ok(''), 'ghost')));
    };
    draw();
  });
  if (!act) return back();
  const n = B.planCost(B.buildPlan(game, color, want), cost);
  if ((act === 'fertig' || await askCard({ expect: color, title: 'Karte auflegen zum Bezahlen', cost: n })) && B.buildAll(game, color, want, cost)) {
    save(); kaching();
    await tell(color, 'So sieht es auf dem Brett aus', el('ul', { className: 'list' }, ids.filter((i) => want[i] !== now[i]).map((i) => el('li', {}, el('b', {}, nameOf(i)), el('span', {}, moveText(now[i], want[i]))))));
  }
  back();
}
async function deed(color, i, back) {
  const o = game.props[i], f = FIELDS[i], full = B.ownsGroup(game, color, i), p = player(game, color);
  const again = () => deed(color, i, back);
  const price = o.mort ? info(i).unmort : 0;
  const a = await ask(color, [tile(i), funds(color, price), P(o.mort ? 'Auf diesem Feld liegt eine Hypothek.' : f.street ? `Das Feld steht ${housesText(o.houses)} da.${full ? '' : ' Bauen geht erst, wenn dir die ganze Farbe gehört.'}` : 'Hier kann man nicht bauen.')],
    [full && f.street && !o.mort && ['Häuser bauen oder verkaufen', 'build', 'main'],
      !o.mort && !B.groupBuilt(game, i) && ['Hypothek aufnehmen', 'mort'], o.mort && [`Hypothek auslösen${price ? ` für ${money(price)}` : ''}`, 'redeem'], ['Feld benennen', 'name', 'ghost'], ['Preis und Mieten ändern', 'values', 'ghost'], ['Zurück', '', 'ghost']].filter(Boolean));
  if (!a) return holdings(color, back);
  if (a === 'name') await rename(color, i);
  if (a === 'values') return values(color, i, again);
  const paid = async (n, run, text) => {
    if (!n) return;
    if (p.balance < n) return toast('Dafür reicht dein Geld nicht', 2500);
    if (await askCard({ expect: color, title: 'Karte auflegen zum Bezahlen', cost: n }) && run()) { save(); kaching(); if (text) await tell(color, text); }
  };
  if (a === 'build') return builder(color, again, f.t);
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
    const r = await ask(a, [el('h2', {}, `Handel mit ${Z.name}`), side(A), funds(a, Math.max(0, cash)), side(Z), funds(b, Math.max(0, -cash)), P(text())], [[`${A.name} zahlt etwas dazu`, 'a'], [`${Z.name} zahlt etwas dazu`, 'b'], ['Vorschlag zeigen', 'ok', 'main'], ['Abbrechen', '', 'ghost']]);
    if (!r) return back();
    if (r !== 'ok') { cash = ((await amount(a, 'Wie viel kommt dazu?')) || 0) * (r === 'a' ? 1 : -1); continue; }
    const [x, y] = [[...give[a]], [...give[b]]], names = (l) => l.map(nameOf).join(', ') || 'nichts';
    if (!x.length && !y.length && !cash) { toast('Wählt erst etwas aus'); continue; }
    if ((cash > 0 ? A : Z).balance < Math.abs(cash)) { toast('Dafür reicht das Geld nicht'); continue; }
    if (await ask(b, [el('h2', {}, `${Z.name}, bist du einverstanden?`), P(`Du bekommst: ${names(x)}`), P(`Du gibst: ${names(y)}`), P(text()), funds(b, Math.max(0, -cash))], [['Einverstanden', true, 'main'], ['Nein', false, 'ghost']])) {
      if (B.trade(game, a, b, x, y, cash)) { save(); kaching(); await tell(a, 'Abgemacht!', P('Tauscht jetzt die Besitzkarten.')); }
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
  document.body.append(box); box.querySelector('button')?.focus();
}
const reload = () => (frame ? window.parent : window).location.reload();
// Zwischen zwei Zügen steht alles im Spielstand. Mitten in einem Ereignis, einer Wette oder beim Bezahlen wird nicht gewechselt.
const calm = () => !game || (!game.party && !game.bet && !game.los && ['roll', 'end'].includes(game.phase));
const fits = () => !game || fresh.ab <= VERSION;
let older = 0; // vorige Version, die noch auf dem Gerät liegt
// Wechselt die Version: Sicherung anlegen, umschalten, neu laden. Ob alles stimmt, prüft arrive() danach, und wache.js holt sonst alles zurück.
async function change(to, go, seat) {
  if (!calm()) return toast('Bitte erst den Zug zu Ende spielen', 2500);
  if (game) save();
  popup('Einen Moment', 'Euer Spielstand wird gesichert, dann startet die App neu.');
  try {
    const data = JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('zapbank.') && k !== 'zapbank.wechsel').map((k) => [k, localStorage.getItem(k)])));
    const box = await caches.open('zap-sicherung'); await box.put('stand', new Response(data));
    if (await (await box.match('stand')).text() !== data) throw new Error('Sicherung');
    store.set('wechsel', { back: `zapbank-${VERSION}`, from: VERSION, to, game: !!game, seat: !!(game && seat) });
    if (!store.get('wechsel', null)) throw new Error('Speicher');
    await go(box);
  } catch (e) {
    console.error(e); localStorage.removeItem('zapbank.wechsel');
    popup('Das hat nicht geklappt', `Es wurde nichts verändert. Ihr spielt mit Version ${VERSION} weiter.`, ['Weiter', null, 'dark']);
  }
}
const viaWorker = (w) => () => new Promise((_, no) => {
  const sw = navigator.serviceWorker, late = setTimeout(() => { sw.removeEventListener('controllerchange', reload); no(new Error('Zeit')); }, 10_000);
  sw.addEventListener('controllerchange', () => clearTimeout(late), { once: true }); sw.addEventListener('controllerchange', reload, { once: true });
  w.postMessage('jetzt');
});
const update = (seat) => change(fresh.version, fresh.go, seat);
const goBack = (seat) => { const to = older; store.set('gesperrt', { to: VERSION }); return change(to, async (box) => { await box.put('wahl', new Response(`zapbank-${to}`)); reload(); }, seat); };
function offerUpdate() {
  if (!fresh) return;
  const born = performance.now(), go = (seat) => () => update(seat), what = fresh.neu ? ` Neu: ${fresh.neu}` : '';
  const guard = () => document.querySelector('.popup').addEventListener('click', (e) => { if (performance.now() - born < 900) e.stopPropagation(); }, true); // Wer gerade spielt, tippt das nicht aus Versehen weg
  if (document.querySelector('.start')) {
    if (asked) return;
    asked = true;
    if (!fits()) return popup('Neue Version', `Version ${fresh.version} passt nicht zu eurer laufenden Partie. Spielt sie erst zu Ende, danach könnt ihr sie laden.`, ['Alles klar', null, 'dark']);
    popup('Neue Version', `Version ${fresh.version} ist da.${what} Dafür startet die App kurz neu.${game ? ' Euer Spielstand bleibt erhalten.' : ''}`, ['Jetzt neu starten', go(false), 'dark'], ['Später']);
  } else if (document.querySelector('#mitte') && !told && calm()) {
    told = true;
    if (!fits()) popup('Neue Version', `Version ${fresh.version} ist da, passt aber nicht zu eurer laufenden Partie. Spielt ruhig zu Ende, danach könnt ihr sie laden.`, ['Alles klar', null, 'dark']);
    else popup('Neue Version', `Version ${fresh.version} ist da.${what} Ihr könnt sie jetzt laden und spielt nach ein paar Sekunden genau hier weiter.`, ['Jetzt laden', go(true), 'dark'], ['Später, über das Menü']);
    guard();
  }
}
// Abschnitt im Menü der laufenden Partie
const versionPart = () => (fresh || older) && [el('h2', {}, `Version ${VERSION}`),
  fresh && (fits() ? btn(`Version ${fresh.version} laden und weiterspielen`, () => update(true), 'dark', { disabled: !calm() }) : P(`Version ${fresh.version} könnt ihr nach dieser Partie laden.`)),
  older && btn(`Zurück zu Version ${older}`, () => goBack(true), '', { disabled: !calm() }),
  !calm() && P('Das geht zwischen zwei Zügen. Spielt den Zug erst zu Ende.')];
// Nach dem Wechsel: Stimmt der Spielstand mit der Sicherung überein, und lassen sich Zug, Menü und Tisch zeichnen? Sonst geht es zurück.
async function arrive(w) {
  try {
    if (w.to !== VERSION) throw new Error(`Geladen ist Version ${VERSION} statt ${w.to}`);
    if (w.game) {
      const data = await (await (await caches.open('zap-sicherung')).match('stand')).json(), wrong = B.check(game) || B.differs(JSON.parse(data['zapbank.game']), game);
      if (wrong) throw new Error(`Spielstand: ${wrong}`);
      turn(); menu(); table();
      if (document.querySelectorAll('.seat').length !== game.players.length) throw new Error('Tisch');
    }
    if (!w.seat) start();
    localStorage.removeItem('zapbank.wechsel');
    toast(w.seat ? `Version ${VERSION} läuft. Weiter geht’s!` : `ZapBank ist jetzt auf Version ${VERSION}`, 3500);
  } catch (e) { console.error(e); await window.wache.back(e.message); }
}
let search = null; // sucht auf Knopfdruck nach einer neuen Version
async function watchUpdates() {
  const sw = navigator.serviceWorker, reg = await sw.register('sw.js', { updateViaCache: 'none' });
  const info = (w) => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data); setTimeout(ok, 3000, null); w.postMessage('info', [c.port2]); });
  const offer = (i, go) => {
    fresh = { ...i, go }; asked = told = store.get('gesperrt', {}).to === i.version; // Was schon einmal nicht ging oder zurückgenommen wurde, drängt sich nicht auf
    if (document.querySelector('.start')) { start(); offerUpdate(); } else offerUpdate();
  };
  const ready = async (w) => { if (!w || !sw.controller) return; const i = await info(w); if (i) offer(i, viaWorker(w)); };
  // Die neueste Fassung kann schon bereitliegen, während noch die vorige läuft.
  if (sw.controller) { const i = await info(sw.controller); if (i?.version > VERSION) offer(i, async (box) => { await box.delete('wahl'); reload(); }); }
  older = Math.max(0, ...(await caches.keys()).map((k) => +(/^zapbank-(\d+)$/.exec(k)?.[1] || 0)).filter((n) => n >= 25 && n < VERSION));
  const follow = (w) => w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); });
  search = async () => {
    toast('Ich schaue nach …', 8000);
    try { await reg.update(); } catch { return toast('Keine Verbindung. Versuch es später noch einmal.', 2500); }
    if (!reg.installing && !reg.waiting) toast(`Version ${VERSION} ist die neueste`, 2500);
  };
  if (document.querySelector('.start')) start();
  await ready(reg.waiting); follow(reg.installing);
  reg.addEventListener('updatefound', () => follow(reg.installing));
  let last = Date.now();
  const check = () => { if (!document.hidden && navigator.onLine && Date.now() - last > 60_000) { last = Date.now(); reg.update().catch(() => {}); } };
  document.addEventListener('visibilitychange', check); addEventListener('online', check); setInterval(check, 15 * 60_000);
}

// Dreht das Gerät die Anzeige, wird der Tisch neu gelegt. Andere Blätter richten sich beim nächsten Schritt aus.
addEventListener('resize', () => { if (document.querySelector('#mitte')) table(); });
localStorage.removeItem('zapbank.photo'); // Rest der früheren Fotofunktion
// Auftakt nur beim echten Öffnen: nicht nach einem Neuladen oder Update und nicht, wenn man gerade eben noch mitten in der Partie war.
const overture = () => opening(app, () => wakeSound(20_000)).then(() => { if (audio) wakeSound(1000); start(); });
const again = (() => { try { const v = sessionStorage.getItem('zapbank.auftakt'); sessionStorage.setItem('zapbank.auftakt', '1'); return !!v; } catch { return false; } })();
addEventListener('visibilitychange', () => { if (document.hidden) store.set('zuletzt', app.querySelector('.start,canvas[role=button]') ? 0 : Date.now()); });
const swapped = store.get('wechsel', null), stay = store.get('weiter', false); localStorage.removeItem('zapbank.weiter');
if (swapped) await arrive(swapped);
else if (stay) {
  if (game) table(); else start();
  popup('Das Update hat nicht geklappt', `Ihr spielt mit Version ${VERSION} weiter.${game ? ' Euer Spielstand ist unverändert.' : ''}`, ['Weiter', null, 'dark']);
} else if (again || (game && Date.now() - store.get('zuletzt', 0) < 20 * 60_000)) start(); else await overture();
if (!swapped && store.get('version', VERSION) < VERSION) toast(`ZapBank ist jetzt auf Version ${VERSION}`, 3000);
store.set('version', VERSION);
if ('serviceWorker' in navigator && (frame || window.top === window)) watchUpdates().catch(() => {});
