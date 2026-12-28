// Spielstand und Buchungen. Alle Beträge in Tausend.
export const COLORS = {
  blau: { name: 'Blau', bg: '#1d5fbf', ink: '#ffffff' },
  lila: { name: 'Lila', bg: '#8e2c86', ink: '#ffffff' },
  gruen: { name: 'Grün', bg: '#1f7a3a', ink: '#ffffff' },
  orange: { name: 'Orange', bg: '#f08a24', ink: '#1b1420' },
};
export const BANK = 'bank';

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

export function newGame(players, { start = 15000, go = 2000, facing = true } = {}) {
  return {
    go, facing,
    players: players.map((p) => ({ color: p.color, name: p.name, balance: start, jail: false, tries: 0 })),
    log: [], undo: [],
  };
}
const snap = (g) => JSON.stringify({ players: g.players, log: g.log });
export const player = (g, color) => g.players.find((p) => p.color === color);

function change(g, fn) {
  g.undo.push(snap(g));
  if (g.undo.length > 40) g.undo.shift();
  fn();
}

export function transfer(g, from, to, amount, why) {
  const a = player(g, from), b = player(g, to);
  if (!(amount > 0) || from === to || (!a && !b)) return false;
  if (a && a.balance < amount) return false;
  change(g, () => {
    if (a) a.balance -= amount;
    if (b) b.balance += amount;
    g.log.push({ from, to, amount, why });
    if (g.log.length > 200) g.log.shift();
  });
  return true;
}
export function setJail(g, color, jail, tries = 0) {
  change(g, () => Object.assign(player(g, color), { jail, tries }));
}
// Freikaufen ist eine einzige Buchung, damit ein Schritt zurück beides zurücknimmt.
export function payBail(g, color, amount) {
  if (!transfer(g, color, BANK, amount, 'Kaution')) return false;
  Object.assign(player(g, color), { jail: false, tries: 0 });
  return true;
}
export function undo(g) {
  const s = g.undo.pop();
  if (!s) return false;
  Object.assign(g, JSON.parse(s));
  return true;
}
export function ranking(g, assets = {}) {
  return g.players
    .map((p) => ({ ...p, total: p.balance + (assets[p.color] || 0) }))
    .sort((a, b) => b.total - a.total);
}
