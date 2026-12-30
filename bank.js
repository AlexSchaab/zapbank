// Spielstand und Regeln, ohne Oberfläche. Alle Beträge in Tausend.
export const COLORS = {
  blau: { name: 'Blau', bg: '#1d5fbf', ink: '#ffffff' },
  lila: { name: 'Lila', bg: '#8e2c86', ink: '#ffffff' },
  gruen: { name: 'Grün', bg: '#1f7a3a', ink: '#ffffff' },
  orange: { name: 'Orange', bg: '#f08a24', ink: '#1b1420' },
  rot: { name: 'Rot', bg: '#c81e35', ink: '#ffffff' },
  tuerkis: { name: 'Türkis', bg: '#27c4cc', ink: '#1b1420' },
};
// Nur zu den ersten vier Farben gibt es Bankkarten. Rot und Türkis gehören zum 6-Spieler-Modus und zahlen mit Schecks.
export const CARDS = Object.keys(COLORS).slice(0, 4), EXTRA = Object.keys(COLORS).slice(4), CROWD = 5;
export const BANK = 'bank';
export const JAIL = 10, MAX_TRIES = 3, HOUSES = 32, HOTELS = 12;

// Farbgruppen, wie sie auf den Besitzkarten zu sehen sind.
export const GROUPS = {
  b: ['Braun', '#8a5a3c'], h: ['Hellblau', '#8fd0ee'], p: ['Pink', '#e0559b'], o: ['Orange', '#f08a24'],
  r: ['Rot', '#d8322f'], y: ['Gelb', '#f5d327'], g: ['Grün', '#2f9a4c'], d: ['Dunkelblau', '#27449c'],
  S: ['Bahnhof', '#55505c'], U: ['Werk', '#b9b3c2'],
};
// Reihenfolge der 40 Felder: L Los, E Ereignis, T Steuer, S Bahnhof, J Gefängnis, U Werk, F frei, X ins Gefängnis
const TRACK = 'LbEbTShEhhJpUppSoEooFrErrSyyUyXggEgSEdTd';
// Namen, wie sie auf dem Spielbrett stehen, ab „Los“ in Zugrichtung.
const NAMES = [
  'Los', 'Badstraße', 'Gemeinschaftsfeld', 'Turmstraße', 'Einkommensteuer', 'Südbahnhof', 'Chausseestraße', 'Ereignisfeld', 'Elisenstraße', 'Poststraße',
  'Gefängnis', 'Seestraße', 'Solaranlage', 'Hafenstraße', 'Neue Straße', 'Westbahnhof', 'Münchener Straße', 'Gemeinschaftsfeld', 'Wiener Straße', 'Berliner Straße',
  'Frei Parken', 'Theaterstraße', 'Ereignisfeld', 'Museumstraße', 'Opernplatz', 'Nordbahnhof', 'Lessingstraße', 'Schillerstraße', 'Telekommunikation', 'Goethestraße',
  'Gehen Sie in das Gefängnis', 'Rathausplatz', 'Hauptstraße', 'Gemeinschaftsfeld', 'Bahnhofstraße', 'Hauptbahnhof', 'Ereignisfeld', 'Parkstraße', 'Zusatzsteuer', 'Schlossallee',
];
// Kaufpreise und Steuern in Tausend, wie sie auf dem Spielbrett stehen. 0: Hier steht kein Betrag.
const PRICES = [
  0, 600, 0, 600, 2000, 2000, 1000, 0, 1000, 1200,
  0, 1400, 1500, 1400, 1600, 2000, 1800, 0, 1800, 2000,
  0, 2200, 0, 2200, 2400, 2000, 2600, 2600, 1500, 2800,
  0, 3000, 3000, 0, 3200, 2000, 0, 3500, 1000, 4000,
];
export const FIELDS = [...TRACK].map((t, i) => {
  const own = t in GROUPS;
  return { i, t, own, street: own && t !== 'S' && t !== 'U', name: NAMES[i], price: PRICES[i] };
});
export const groupOf = (i) => FIELDS.filter((f) => f.t === FIELDS[i].t);

export function money(n) {
  const a = Math.abs(n), s = n < 0 ? '−' : '';
  return a >= 1000 ? s + (a / 1000).toLocaleString('de-DE', { maximumFractionDigits: 3 }) + ' Mio' : s + a + ' Tsd';
}
// '2,6' in Millionen wird 2600. Ungültige oder zu kleine Eingaben ergeben null.
export function parseAmount(text, unit) {
  if (!/^\d+(,\d+)?$/.test(text)) return null;
  const n = Number(text.replace(',', '.')) * (unit === 'M' ? 1000 : 1);
  const r = Math.round(n);
  return r > 0 && Math.abs(r - n) < 1e-6 && r <= 10_000_000 ? r : null;
}

export function newGame(players, { start = 15000, go = 2000, fixed = false, angle = 0, first = 0, options = {}, tempo = 0 } = {}) {
  return {
    v: 2, tempo, go, fixed, angle, options, visited: false, bet: null, turn: first, phase: 'roll', dice: null, doubles: 0, again: false, passed: false, from: 0, event: null,
    players: players.map((p) => ({ color: p.color, name: p.name, age: p.age || 30, seat: p.seat, ...(p.sig && { sig: p.sig }), balance: start, pos: 0, jail: false, tries: 0, out: false })),
    props: {}, log: [], undo: [],
  };
}
// ---- Tempo: Wie schnell die Partie vorbei sein soll ----
// party: Chance auf ein Sonderereignis nach einem Zug, früh und später. gap: Mindestabstand in Runden. hard, tax, bill, bonus: Faktoren auf Beträge.
// kinds: Grenzen für Duell und Glück auf Ereignisfeldern, der Rest sind Rechnungen. duel: Der Verlierer zahlt statt der Bank.
// luck: Anteil Glück, wenn Minispiele aus sind. mins: mittlere Dauer in Minuten je Spielerzahl, aus je 200 simulierten Partien.
// krach: Verlust in Prozent, sonst und für den Letzten. fever: Runden. land: Felder für Sieger, Mitte, Letzten. up: Mieten steigen ab Runde, alle so viele Runden, höchstens auf.
// Stufe 0 ist das Spiel, wie es immer war. Partien ohne Angabe laufen damit weiter.
export const TEMPO = [
  { name: 'Normal', text: 'So wie bisher.', mins: { 2: 160, 3: 170, 4: 195, 5: 150, 6: 150 }, luck: 0.5, party: [0.2, 0.3], gap: 1.5, hard: 1, tax: 1, bill: 1, bonus: 1, kinds: [0.5, 0.82], krach: [10, 20], fever: 2, land: [2, 1, 0] },
  { name: 'Flott', text: 'Mehr Sonderereignisse, höhere Rechnungen und Steuern. Ab Runde 6 steigen die Mieten.', mins: { 2: 110, 3: 105, 4: 120, 5: 105, 6: 105 }, luck: 0.35, party: [0.3, 0.4], gap: 1, hard: 1.6, tax: 1.5, bill: 2, bonus: 0.8, kinds: [0.45, 0.68], duel: true, krach: [15, 30], fever: 3, land: [3, 2, 1], up: [6, 3, 3] },
  { name: 'Blitz', text: 'Harte Ereignisse, doppelte Steuern. Die Mieten steigen ab Runde 3.', mins: { 2: 75, 3: 90, 4: 100, 5: 85, 6: 85 }, luck: 0.25, party: [0.4, 0.5], gap: 1, hard: 2.5, tax: 2, bill: 3, bonus: 0.6, kinds: [0.4, 0.55], duel: true, krach: [25, 45], fever: 3, land: [4, 2, 1], up: [3, 2, 5] },
  { name: 'Turbo', text: 'Gnadenlos: ständig Sonderereignisse, dreifache Steuern. Die Mieten steigen ab Runde 2 jede Runde.', mins: { 2: 55, 3: 75, 4: 90, 5: 75, 6: 75 }, luck: 0.2, party: [0.5, 0.6], gap: 0.7, hard: 4, tax: 3, bill: 5, bonus: 0.5, kinds: [0.35, 0.45], duel: true, krach: [35, 60], fever: 3, land: [4, 3, 2], up: [2, 1, 8] },
];
// Dasselbe zu fünft und zu sechst: mehr und härtere Sonderereignisse, und die Mieten steigen in jedem Tempo, bei Normal ab Runde 7
const BUSY = TEMPO.map((t) => ({ ...t, party: t.party.map((x) => Math.min(0.7, x * 1.4)), gap: t.gap * 0.7, hard: t.hard * 1.4, krach: t.krach.map((k) => k + 5), up: t.up ? [Math.max(2, t.up[0] - 1), Math.max(1, t.up[1] - 1), t.up[2] + 1] : [7, 3, 3] }));
// Endspurt: Ist die geschätzte Spielzeit um, steigt g.final alle paar Minuten um eins. Es geht um immer mehr, und die Verlierer zahlen an den Sieger.
export const isCrowd = (g) => g.players.length >= CROWD; // 6-Spieler-Modus: Zu fünft und zu sechst würde eine Partie sonst viel länger dauern
export const STEP = 6, TOP = 6, limitOf = (g) => (TEMPO[g.tempo] || TEMPO[0]).mins[Math.max(2, g.players.length)] * 60000;
export const stageOf = (g) => ((g.clock || 0) < limitOf(g) ? 0 : Math.min(TOP, 1 + Math.floor((g.clock - limitOf(g)) / (STEP * (isCrowd(g) ? 0.6 : 1) * 60000))));
export function tempoOf(g) {
  const t = isCrowd(g) ? BUSY[g.tempo] || BUSY[0] : TEMPO[g.tempo] || TEMPO[0], s = g.final; if (!s) return t;
  return { ...t, final: s, party: [0.7, 0.7], gap: 0.5, hard: t.hard * (1 + s * 0.5), tax: t.tax * (1 + s * 0.5), bill: t.bill * (1 + s), kinds: [0.7, 0.8], duel: true, krach: t.krach.map((k, i) => Math.min(90, k + s * (i ? 15 : 10))) };
}
export const scaled = (n, k) => (k === 1 ? n : Math.max(100, Math.round((n * k) / 100) * 100));
// Mietfaktor: steigt in halben Schritten, je länger die Partie dauert
export function rentUp(g) {
  const { up } = tempoOf(g), more = 1 + (g.final || 0) * 0.5; if (!up) return more; const round = Math.floor((g.count || 0) / g.players.length) + 1;
  return more * Math.min(up[2], 1 + 0.5 * Math.max(0, Math.floor((round - up[0]) / up[1]) + 1));
}
export const player = (g, color) => g.players.find((p) => p.color === color);
export const current = (g) => g.players[g.turn];
export const propsOf = (g, color) => Object.keys(g.props).map(Number).filter((i) => g.props[i].owner === color).sort((a, b) => a - b);

// ---- Prüfung nach einem Versionswechsel ----
// Gibt zurück, was am Spielstand nicht stimmt, sonst ''.
export function check(g) {
  const int = Number.isInteger, bad = (p) => !COLORS[p.color] || typeof p.name !== 'string' || !int(p.balance) || p.balance < 0 || !FIELDS[p.pos];
  if (g?.v !== 2 || !Array.isArray(g.players) || g.players.length < 2 || g.players.length > 6) return 'Mitspieler';
  if (new Set(g.players.map((p) => p.color)).size !== g.players.length || g.players.some(bad)) return 'Konten';
  if (!g.players[g.turn] || !['roll', 'land', 'bail', 'end'].includes(g.phase) || !Array.isArray(g.log) || !Array.isArray(g.undo)) return 'Spielzug';
  if (Object.entries(g.props).some(([i, p]) => !FIELDS[i]?.own || !player(g, p.owner) || !int(p.houses ?? 0))) return 'Besitz';
  return '';
}
// Vergleicht, was auf keinen Fall verloren gehen darf.
export function differs(a, b) {
  const core = (g) => JSON.stringify([g.turn, g.phase, g.dice, g.doubles, g.again, g.go, g.tempo ?? 0, g.fever ?? null, g.players.map((p) => [p.color, p.name, p.age, p.seat, p.balance, p.pos, p.jail, p.tries, p.out, p.casino ?? null]), g.props, g.log.length, g.undo.length]);
  return core(a) === core(b) ? '' : 'Vergleich mit der Sicherung';
}

function change(g, fn, dice) {
  const { undo: stack, forced, ...rest } = g;
  stack.push({ s: JSON.stringify(rest), dice });
  if (stack.length > 60) stack.shift();
  return fn();
}
// Ein zurückgenommener Wurf fällt beim nächsten Mal gleich aus. So lässt sich nicht neu würfeln.
export function undo(g) {
  const u = g.undo.pop();
  if (!u) return false;
  Object.assign(g, JSON.parse(u.s));
  if (u.dice) g.forced = [...u.dice, ...(g.forced || [])];
  return true;
}
function book(g, from, to, amount, why) {
  const a = player(g, from), b = player(g, to);
  if (a) a.balance -= amount;
  if (b) b.balance += amount;
  g.log.push({ from, to, amount, why });
  if (g.log.length > 200) g.log.shift();
}
export function transfer(g, from, to, amount, why, extra) {
  const a = player(g, from), b = player(g, to);
  if (!(amount > 0) || from === to || (!a && !b) || (a && a.balance < amount)) return false;
  change(g, () => { book(g, from, to, amount, why); extra?.(); });
  return true;
}

// ---- Zug ----
const arrest = (p) => Object.assign(p, { pos: JAIL, jail: true, tries: 0 });
export function throwDice(g) {
  const f = g.forced?.splice(0, 2);
  if (f?.length === 2) return f;
  const one = () => { const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] >= 252); return (b[0] % 6) + 1; };
  return [one(), one()];
}
// Ergebnis: 'move', 'stay' (weiter im Gefängnis), 'bail' (jetzt Kaution) oder 'arrest' (dritter Pasch)
export function roll(g, dice) {
  return change(g, () => {
    const p = current(g), pasch = dice[0] === dice[1];
    g.dice = dice; g.passed = false; g.again = false; g.from = p.pos;
    if (p.jail) {
      if (!pasch) { p.tries++; g.phase = p.tries >= MAX_TRIES ? 'bail' : 'end'; return p.tries >= MAX_TRIES ? 'bail' : 'stay'; }
      p.jail = false; p.tries = 0;
    } else if (pasch) {
      if (++g.doubles === 3) { arrest(p); g.phase = 'end'; return 'arrest'; }
      g.again = true;
    }
    advance(g, p, dice[0] + dice[1]);
    return 'move';
  }, dice);
}
function advance(g, p, steps) {
  g.passed = p.pos + steps >= 40;
  p.pos = (p.pos + steps) % 40;
  if (g.passed && g.options?.los) g.los = true; // Casino bei Los: erst wählen, dann gibt es Geld oder ein Spiel
  else if (g.passed && !g.final) book(g, BANK, p.color, g.go, 'Los'); // im Endspurt gibt es für „Los“ kein Geld mehr
  g.phase = 'land';
}
// Nach dem Ausbruchsspiel. Frei heißt: normal würfeln. Sonst ist der Zug vorbei.
export function escape(g, won) {
  change(g, () => {
    const p = current(g);
    if (won) { p.jail = false; p.tries = 0; g.phase = 'roll'; } else { p.tries++; g.phase = p.tries >= MAX_TRIES ? 'bail' : 'end'; }
  });
}
export function payBail(g, amount) {
  const p = current(g), forced = g.phase === 'bail';
  return transfer(g, p.color, BANK, amount, 'Kaution', () => {
    p.jail = false; p.tries = 0;
    if (forced && g.dice) advance(g, p, g.dice[0] + g.dice[1]); else g.phase = 'roll';
  });
}
export function landing(g) {
  const p = current(g), f = FIELDS[p.pos];
  if (f.own) {
    const o = g.props[f.i];
    if (!o) return { kind: 'free', f };
    if (o.owner === p.color) return { kind: 'mine', f };
    if (o.mort) return { kind: 'mortgaged', f, owner: o.owner };
    return { kind: 'rent', f, owner: o.owner };
  }
  return { kind: { E: 'event', T: 'tax', X: 'arrest' }[f.t] || 'rest', f };
}
export function goToJail(g) { change(g, () => { arrest(current(g)); g.again = false; g.phase = 'end'; }); }
// Feld ist erledigt. Bei einem Pasch darf derselbe Spieler noch einmal.
export function settleField(g) { g.phase = g.again && !current(g).jail && !current(g).out ? 'roll' : 'end'; }
// games: Kennungen der Spiele für alle. Mit ihnen kann nach dem Zug ein Sonderereignis kommen, frühestens nach einer Runde und einem Zug.
export function nextTurn(g, games, final = 0) {
  change(g, () => {
    if (final > (g.final || 0)) g.final = final;
    g.count = (g.count || 0) + 1; g.since = (g.since || 0) + 1; if (g.fever && --g.fever.left <= 0) g.fever = null;
    do g.turn = (g.turn + 1) % g.players.length; while (current(g).out);
    g.phase = 'roll'; g.doubles = 0; g.again = false; g.dice = null; g.visited = false; g.bet = null; g.los = null;
    const n = alive(g).length, { party, gap } = tempoOf(g); if (games?.length && n > 1 && g.since > n * gap && Math.random() < party[g.count > n * 8 ? 1 : 0]) { g.since = 0; g.party = plan(g, games); }
  });
}

// ---- Besitz ----
export const ownsGroup = (g, color, i) => groupOf(i).every((f) => g.props[f.i]?.owner === color);
export function buy(g, color, i, price, why = 'Kauf') {
  if (g.props[i]) return false;
  return transfer(g, color, BANK, price, why, () => { g.props[i] = { owner: color, houses: 0, mort: false, paid: price }; });
}
// Welcher Mietwert gilt? { slot, factor } für Straßen und Bahnhöfe, { dice } für Werke
export function rentRule(g, i) {
  const o = g.props[i], f = FIELDS[i], n = groupOf(i).filter((x) => g.props[x.i]?.owner === o.owner).length;
  if (f.t === 'U') return { dice: n === 2 ? 2 : 1 };
  if (f.t === 'S') return { slot: n - 1, factor: 1 };
  return { slot: o.houses, factor: o.houses === 0 && ownsGroup(g, o.owner, i) ? 2 : 1 };
}
export function stock(g) {
  const h = Object.values(g.props).map((p) => p.houses);
  return { houses: HOUSES - h.filter((n) => n < 5).reduce((a, b) => a + b, 0), hotels: HOTELS - h.filter((n) => n === 5).length };
}
export function canBuild(g, i) {
  const o = g.props[i];
  if (!o || !FIELDS[i].street || o.houses >= 5 || !ownsGroup(g, o.owner, i)) return false;
  const all = groupOf(i).map((f) => g.props[f.i]), s = stock(g);
  return all.every((x) => !x.mort && x.houses >= o.houses) && (o.houses === 4 ? s.hotels > 0 : s.houses > 0);
}
export function canSell(g, i) {
  const o = g.props[i];
  return !!o?.houses && groupOf(i).every((f) => g.props[f.i].houses <= o.houses) && (o.houses < 5 || stock(g).houses >= 4);
}
export const groupBuilt = (g, i) => FIELDS[i].street && groupOf(i).some((f) => g.props[f.i]?.houses > 0);
export const build = (g, i, cost) => canBuild(g, i) && transfer(g, g.props[i].owner, BANK, cost, 'Bauen', () => { g.props[i].houses++; });
export const sell = (g, i, cost) => canSell(g, i) && transfer(g, BANK, g.props[i].owner, Math.floor(cost / 2), 'Hausverkauf', () => { g.props[i].houses--; });
// Mehrere Häuser einer Farbe auf einmal. want: { Feld: Häuser, 5 heißt Hotel }. Spielt die Einzelschritte durch und liefert den Grund, wenn etwas nicht geht.
export function buildPlan(g, color, want) {
  const ids = Object.keys(want).map(Number), now = ids.map((i) => g.props[i].houses), then = ids.map((i) => want[i]), sim = { ...g, props: structuredClone(g.props) }; let plus = 0, minus = 0;
  if (!ownsGroup(g, color, ids[0]) || ids.length !== groupOf(ids[0]).length) return { why: 'farbe' };
  if (ids.some((i) => g.props[i].mort) && then.some((n, k) => n > now[k])) return { why: 'hypothek' };
  if (then.some((n) => n < 0 || n > 5)) return { why: 'grenze' };
  if (Math.max(...then) - Math.min(...then) > 1) return { why: 'gleich' };
  for (let moved = true; moved;) {
    moved = false;
    for (const i of ids) {
      if (sim.props[i].houses > want[i] && canSell(sim, i)) { sim.props[i].houses--; minus++; moved = true; }
      else if (sim.props[i].houses < want[i] && canBuild(sim, i)) { sim.props[i].houses++; plus++; moved = true; }
    }
  }
  return ids.some((i) => sim.props[i].houses !== want[i]) ? { why: 'vorrat' } : { plus, minus };
}
export const planCost = (p, cost) => p.plus * cost - p.minus * Math.floor(cost / 2);
export function buildAll(g, color, want, cost) {
  const p = buildPlan(g, color, want), n = p.why ? 0 : planCost(p, cost);
  if (p.why || !(p.plus + p.minus) || player(g, color).balance < n) return false;
  change(g, () => {
    if (p.minus) book(g, BANK, color, p.minus * Math.floor(cost / 2), 'Hausverkauf');
    if (p.plus) book(g, color, BANK, p.plus * cost, 'Bauen');
    for (const i of Object.keys(want)) g.props[i].houses = want[i];
  });
  return true;
}
export const mortgage = (g, i, value) => !g.props[i].mort && !groupBuilt(g, i) && transfer(g, BANK, g.props[i].owner, value, 'Hypothek', () => { g.props[i].mort = true; });
export const redeem = (g, i, value) => g.props[i].mort && transfer(g, g.props[i].owner, BANK, value, 'Hypothek ausgelöst', () => { g.props[i].mort = false; });
// cash > 0: a zahlt an b. cash < 0: b zahlt an a.
export function trade(g, a, b, giveA, giveB, cash) {
  const payer = player(g, cash >= 0 ? a : b), n = Math.abs(cash);
  if (payer.balance < n || (!n && !giveA.length && !giveB.length)) return false;
  if ([...giveA, ...giveB].some((i) => groupBuilt(g, i))) return false;
  if (giveA.some((i) => g.props[i]?.owner !== a) || giveB.some((i) => g.props[i]?.owner !== b)) return false;
  change(g, () => {
    if (n) book(g, payer.color, payer.color === a ? b : a, n, 'Handel');
    for (const i of giveA) g.props[i].owner = b;
    for (const i of giveB) g.props[i].owner = a;
  });
  return true;
}
// Pleite: alles geht an den Gläubiger, bei der Bank wird der Besitz wieder frei.
export function bankrupt(g, color, to) {
  change(g, () => {
    const p = player(g, color);
    if (p.balance > 0) book(g, color, to, p.balance, 'Pleite');
    for (const i of propsOf(g, color)) { if (to === BANK) delete g.props[i]; else { g.props[i].owner = to; g.props[i].houses = 0; } }
    p.out = true; p.jail = false;
    if (current(g) === p) { g.again = false; g.phase = 'end'; }
  });
}
// ---- Casino ----
// Sechs Tische. Zwei Siege am höchsten freien Tisch öffnen den nächsten. Ein Sieg verdoppelt den Einsatz.
export const STAKES = [100, 200, 500, 1000, 2000, 5000], WINS = 2;
export const casinoOf = (p) => (p.casino ??= { level: 1, wins: 0 });
export function placeBet(g, table, id) {
  const p = current(g), n = STAKES[table];
  if (g.phase !== 'roll' || g.visited || g.bet || p.jail || table >= casinoOf(p).level) return false;
  return transfer(g, p.color, BANK, n, 'Casino-Einsatz', () => { g.visited = true; g.bet = { table, id, n }; });
}
// Casino bei Los: freier Einsatz, das Geld für „Los“ verfällt dafür. Der Einsatz bestimmt den Tisch und damit die Schwierigkeit.
export const tableFor = (n) => STAKES.findIndex((s, i) => n <= s || (i === 4 && n < STAKES[5]) || i === 5);
export const takeLos = (g) => { if (g.los) change(g, () => { g.los = null; if (!g.final) book(g, BANK, current(g).color, g.go, 'Los'); }); };
export function betLos(g, n, id) {
  if (!g.los || g.bet || !(n >= STAKES[0]) || n > STAKES[5]) return false;
  return transfer(g, current(g).color, BANK, n, 'Casino-Einsatz', () => { g.los = null; g.bet = { table: tableFor(n), id, n, los: true }; });
}
// Ergebnis: true, wenn ein neuer Tisch aufgeht
export function settleBet(g, won) {
  return change(g, () => {
    const p = current(g), k = casinoOf(p), { table, n, los } = g.bet; let up = false; g.bet = null;
    if (won) { book(g, BANK, p.color, n * 2, 'Casino-Gewinn'); if (!los && table === k.level - 1 && k.level < STAKES.length && ++k.wins >= WINS) { k.level++; k.wins = 0; up = true; } }
    return up;
  });
}

export const alive = (g) => g.players.filter((p) => !p.out);
// Vermögen: Geld, Kaufpreise (mit Hypothek die Hälfte) und Baukosten
export function ranking(g, board = {}) {
  return g.players.map((p) => {
    let total = p.balance;
    for (const i of propsOf(g, p.color)) {
      const o = g.props[i], price = board.fields?.[i]?.price ?? o.paid;
      total += (o.mort ? Math.floor(price / 2) : price) + o.houses * (board.house?.[FIELDS[i].t] || 0);
    }
    return { ...p, total };
  }).sort((a, b) => a.out - b.out || b.total - a.total);
}

// ---- Frei Parken als Glücksfeld: hilft dem Letzten, fordert den Führenden ----
// tief: weit abgeschlagen, hinten: Letzter, vorn: Führender, mitte: alle anderen oder alle dicht beieinander
export function standing(g, color, board) {
  const list = ranking(g, board).filter((p) => !p.out), mean = list.reduce((s, p) => s + p.total, 0) / list.length, place = list.findIndex((p) => p.color === color), share = mean ? list[place].total / mean : 1;
  const last = place === list.length - 1, level = last && share < 0.55 ? 'tief' : last && share < 0.88 ? 'hinten' : !place && share > 1.12 ? 'vorn' : 'mitte';
  return { list, place: place + 1, level };
}
export const freeFields = (g) => FIELDS.filter((f) => f.own && !g.props[f.i]).map((f) => f.i);
// Karten mit Gebäuden in der Farbgruppe sind geschützt
export const loose = (g, color) => propsOf(g, color).filter((i) => !groupBuilt(g, i));
// Eine Besitzkarte wechselt ohne Geld den Platz. to: Farbe oder BANK
export function handOver(g, i, to, extra) {
  if (g.props[i] ? groupBuilt(g, i) || g.props[i].owner === to : to === BANK) return false;
  change(g, () => { if (to === BANK) delete g.props[i]; else if (g.props[i]) g.props[i].owner = to; else g.props[i] = { owner: to, houses: 0, mort: false, paid: FIELDS[i].price }; extra?.(); });
  return true;
}
// Mehrere Zahlungen auf einmal. Niemand zahlt mehr, als er hat.
export function payments(g, list, why, extra) {
  change(g, () => { for (const { from, to, n } of list) { const a = player(g, from), m = a ? Math.min(n, a.balance) : n; if (m > 0) book(g, from, to, m, why); } extra?.(); });
}
// Olympia: Wer gewinnt, zahlt nichts. Danach wird es immer teurer, der Letzte zahlt richtig viel. n ist der Betrag für den Letzten.
export const FINES = [0, 0.1, 0.35, 1], fineOf = (n, place) => Math.round((n * FINES[place - 1]) / 100) * 100;
export const olympiaPot = (g) => scaled(3000, Math.min(3, 1 + (tempoOf(g).bill - 1) * 0.35));
// Reisekarte: Ein Ereignis schickt einen zu einer Straße. Am Anfang meist zu freien Feldern, mit der Spielzeit immer öfter zu fremden Häusern und Hotels.
export const lateness = (g) => (g.final ? 1 : Math.max(0, Math.min(1, (g.clock || 0) / limitOf(g))));
export const travelChance = (g) => 0.2 + 0.2 * lateness(g) + (g.final ? 0.15 : 0);
export function destination(g) {
  const p = current(g), late = lateness(g), streets = FIELDS.filter((f) => f.street && f.i !== p.pos), theirs = streets.filter((f) => { const o = g.props[f.i]; return o && o.owner !== p.color && !o.mort; });
  const built = theirs.filter((f) => g.props[f.i].houses > 0), free = streets.filter((f) => !g.props[f.i]);
  if (built.length && Math.random() < 0.15 + 0.75 * late) return some(built.flatMap((f) => Array(g.props[f.i].houses).fill(f.i))); // je mehr Häuser, desto wahrscheinlicher
  if (theirs.length && Math.random() < 0.6 * late) return some(theirs).i;
  return some(free.length && Math.random() < 0.7 ? free : streets).i;
}
// Vorwärts bis zum Ziel. Wer dabei über „Los“ kommt, bekommt sein Geld wie immer.
export const travel = (g, pos, extra) => change(g, () => { const p = current(g); g.from = p.pos; extra?.(); advance(g, p, (pos - p.pos + 40) % 40); });
export const ride = (g, pos, extra) => change(g, () => { current(g).pos = pos; g.phase = 'land'; extra?.(); });
export const encore = (g, extra) => change(g, () => { g.phase = 'roll'; extra?.(); });

// ---- Sonderereignisse: alle spielen gleichzeitig ----
// Die meisten nehmen Geld oder Karten aus dem Spiel oder verteilen freie Felder schneller, damit die Partie vorankommt.
// n: Betrag, er wächst mit der Spieldauer
export const SPECIALS = {
  steuer: { name: 'Steuerprüfung', text: (m) => `Alle zahlen ${m} an die Bank. Nur der Sieger nicht.` },
  topf: { name: 'Alles im Topf', text: (m, m2, t) => t.final ? `Jeder zahlt ${m} ein. Der Sieger bekommt alles.` : `Jeder zahlt ${m} ein. Der Sieger bekommt die Hälfte vom Topf, den Rest behält die Bank.` },
  zeche: { name: 'Die Zeche bitte', text: (m, m2, t) => `Wer Letzter wird, zahlt ${m2} an ${t.final ? 'den Sieger' : 'die Bank'}.` },
  krach: { name: 'Börsenkrach', text: (m, m2, t) => t.final ? `Alle geben dem Sieger ${t.krach[0]} Prozent ihres Geldes, der Letzte sogar ${t.krach[1]}.` : `Alle verlieren ${t.krach[0]} Prozent ihres Geldes, der Letzte sogar ${t.krach[1]}. Nur der Sieger verliert nichts.` },
  fieber: { name: 'Mietfieber', text: (m, m2, t) => `${LAPS[t.fever]} lang zahlen alle doppelte Miete. Nur der Sieger zahlt normal.` },
  raub: { name: 'Kartenraub', text: () => 'Der Sieger sucht sich eine Karte vom Letzten aus.' },
  pfand: { name: 'Pfändung', text: () => 'Der Letzte gibt eine Besitzkarte an die Bank zurück.' },
  razzia: { name: 'Großrazzia', text: () => 'Der Letzte muss ins Gefängnis.' },
  land: { name: 'Landverteilung', text: (m, m2, t) => `Die Bank verschenkt freie Felder: Der Sieger bekommt ${COUNT[t.land[0]]}, der Letzte ${COUNT[t.land[2]]}, alle anderen ${COUNT[t.land[1]]}.` },
};
const LAPS = ['', 'Eine Runde', 'Zwei Runden', 'Drei Runden'], COUNT = ['keins', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
const some = (l) => l[Math.floor(Math.random() * l.length)];
// Wie ein gemischter Stapel: erst alles, was noch nicht dran war, dann das, was am längsten her ist. played ist nach dem letzten Mal sortiert.
// groups: Töpfe nach Vorliebe. Der nächste kommt dran, sobald im vorigen nichts Neues mehr ist. avoid: möglichst nicht, etwa aus der letzten Partie
export function nextGame(played = [], groups, avoid = []) {
  for (const ids of groups) {
    const left = ids.filter((id) => !played.includes(id)), best = left.filter((id) => !avoid.includes(id));
    if (left.length) return some(best.length ? best : left);
  }
  const all = groups.flat(); return played.find((id) => all.includes(id)) ?? some(all);
}
export function plan(g, games) {
  const all = alive(g), free = freeFields(g).length, cards = all.every((p) => loose(g, p.color).length), rounds = (g.count || 0) / all.length;
  const pool = ['steuer', 'topf', 'zeche', 'krach', 'razzia', Object.keys(g.props).length > 4 && 'fieber', cards && 'raub', cards && 'pfand', ...(free > all.length ? Array(free > 14 ? 5 : 2).fill('land') : [])].filter(Boolean).filter((k) => (!g.final || ['topf', 'zeche', 'krach', 'raub'].includes(k)) && k !== g.lastParty);
  const what = some(pool), used = g.played || [], id = nextGame(used, [games]);
  g.lastParty = what; // again: war schon dran, dann darf man einmal tauschen
  return { what, id, again: used.includes(id), n: scaled(Math.min(3000, Math.round(5 + rounds * 1.5) * 100), tempoOf(g).hard) };
}
// places: Platz je Farbe, card: Wahl des Siegers beim Kartenraub
// Ergebnis: ein Satz je Farbe, dazu die Karten, die auf dem Tisch den Besitzer wechseln
export function settleParty(g, places, card) {
  return change(g, () => {
    const { what, n } = g.party, all = alive(g), low = Math.max(...all.map((p) => places[p.color])), said = Object.fromEntries(all.map((p) => [p.color, 'Für dich ändert sich nichts.'])); g.party = null;
    if (low === 1) { for (const p of all) said[p.color] = 'Gleichstand! Nichts passiert.'; return said; }
    const top = all.filter((p) => places[p.color] === 1), rest = all.filter((p) => places[p.color] > 1), lost = rest.filter((p) => places[p.color] === low), last = some(lost), title = SPECIALS[what].name, T = tempoOf(g); let sum = 0;
    const pay = (p, m) => { const v = Math.min(m, p.balance); if (v > 0) book(g, p.color, BANK, v, title); said[p.color] = `Du zahlst ${money(v)}.`; sum += v;
      if (g.final && v < m) { const i = some(loose(g, p.color)), to = some(top); if (i !== undefined) { g.props[i].owner = to.color; said[p.color] += ` Dazu geht ${FIELDS[i].name} an ${to.name}.`; } } return v; };
    if (what === 'steuer') rest.forEach((p) => pay(p, n));
    if (what === 'zeche') lost.forEach((p) => pay(p, n * 2));
    if (what === 'krach') rest.forEach((p) => pay(p, Math.round((p.balance * (T.krach[lost.includes(p) ? 1 : 0] / 100)) / 100) * 100));
    if (what === 'topf') { const pot = (g.final ? rest : all).reduce((s, p) => s + pay(p, n), 0), win = g.final ? 0 : Math.floor(pot / 2 / top.length / 10) * 10; for (const p of top) if (win > 0) { book(g, BANK, p.color, win, title); said[p.color] = `Du bekommst ${money(win)} aus dem Topf.`; } }
    if (g.final && sum) for (const p of top) { const win = Math.floor(sum / top.length / 10) * 10; if (win > 0) { book(g, BANK, p.color, win, title); said[p.color] = `Du bekommst ${money(win)} von den anderen.`; } }
    if (what === 'fieber') { g.fever = { safe: top.map((p) => p.color), left: all.length * T.fever }; for (const p of all) said[p.color] = top.includes(p) ? 'Du zahlst weiter normale Miete.' : `Du zahlst ${['', 'eine Runde', 'zwei Runden', 'drei Runden'][T.fever]} lang doppelte Miete.`; }
    if (what === 'razzia') { if (!last.jail) Object.assign(last, { pos: JAIL, jail: true, tries: 0 }); said[last.color] = 'Stell deine Figur ins Gefängnis.'; }
    if (what === 'pfand') { const i = some(loose(g, last.color)); if (i !== undefined) { delete g.props[i]; said[last.color] = `Gib die Karte ${FIELDS[i].name} an die Bank.`; } }
    if (what === 'raub') { const i = card?.i, o = g.props[i]; if (o && o.owner === card.from && !groupBuilt(g, i)) { o.owner = card.to; said[card.from] = `Gib die Karte ${FIELDS[i].name} an ${player(g, card.to).name}.`; said[card.to] = `${FIELDS[i].name} gehört jetzt dir.`; } }
    if (what === 'land') { const free = freeFields(g).sort(() => Math.random() - 0.5); for (const p of [...all].sort((a, b) => places[a.color] - places[b.color])) { const got = free.splice(0, T.land[top.includes(p) ? 0 : lost.includes(p) ? 2 : 1]); for (const i of got) g.props[i] = { owner: p.color, houses: 0, mort: false, paid: FIELDS[i].price }; said[p.color] = got.length ? `Nimm dir: ${got.map((i) => FIELDS[i].name).join(', ')}.` : 'Du bekommst diesmal nichts.'; } }
    return said;
  });
}

// Im Endspurt ist raus, wer weder Geld noch Karten hat. Ab Stufe KO auch, wer Letzter wird und am wenigsten besitzt. worth: Besitz je Farbe
export const KO = 3, koOf = (g) => (isCrowd(g) ? 2 : KO);
export function outOf(g, places, worth) {
  if (!g.final) return []; const all = alive(g), low = Math.max(...all.map((p) => places[p.color])), least = Math.min(...all.map((p) => worth[p.color]));
  return all.filter((p) => places[p.color] > 1 && ((p.balance <= 0 && !propsOf(g, p.color).length) || (g.final >= koOf(g) && places[p.color] === low && worth[p.color] === least)));
}
