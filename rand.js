// Das Gerät liegt in der Mitte des echten Bretts. Hier wird berechnet, wo die 40 Felder neben dem Bildschirm liegen,
// und am Bildschirmrand gezeichnet, wohin die Figur gehört.
// lage: { size: Kante des Bretts in cm, rot: Vierteldrehungen im Uhrzeigersinn, dx, dy: Versatz in mm, angle: Drehung der Anzeige beim Einstellen }
import { FIELDS, GROUPS } from './bank.js';

const INK = '#1b1420', GOLD = '#ffd23e';
const PLAIN = { L: '#ff9d8a', E: '#fff', T: '#cfc6d6', J: '#f4b27a', F: '#8fd0a5', X: '#f4b27a' };
export const colorOf = (i) => (FIELDS[i].own ? GROUPS[FIELDS[i].t][1] : PLAIN[FIELDS[i].t]);

// Dreht das Gerät die Anzeige weiter, dreht sich das Brett auf dem Bildschirm entgegengesetzt mit.
export function turned(lage, angle) {
  const l = { ...lage };
  for (let k = (((angle - l.angle) / 90) % 4 + 4) % 4; k > 0; k--) { l.rot = (l.rot + 3) % 4; [l.dx, l.dy] = [l.dy, -l.dx]; }
  return l;
}
// Rechnet zwischen Brett und Bildschirm. W und H in CSS-Pixeln, scale in Pixeln pro Millimeter.
export function geometry(lage, W, H, scale) {
  const unit = (lage.size * 10 * scale) / 12, cx = W / 2 + lage.dx * scale, cy = H / 2 + lage.dy * scale;
  // Brettpunkt in Zwölfteln der Kante, von oben links gezählt, „Los“ unten rechts
  const spot = (u, v) => { let x = u - 6, y = v - 6; for (let k = 0; k < lage.rot; k++) [x, y] = [-y, x]; return [cx + x * unit, cy + y * unit]; };
  // Punkt auf der Brettseite side: t von 0 bis 12 im Uhrzeigersinn, tief im Feld (0 innen, 1.5 außen)
  const onSide = (side, t, deep = 0.75) => spot(...[[12 - t, 10.5 + deep], [1.5 - deep, 12 - t], [t, 1.5 - deep], [10.5 + deep, t]][side]);
  // Das Brett ist breiter als der Bildschirm: Jede Seite wird gleichmäßig zusammengeschoben, die Trennlinien fächern sich zu den echten Feldern auf.
  const squeeze = (v, L, mid) => {
    const half = L / 2, d = v - half, far = Math.abs(mid + Math.sign(d) * 6 * unit - half);
    return Math.min(L, Math.max(0, far <= half ? v : half + (d * half) / far));
  };
  // Stelle am Bildschirmrand, die zu diesem Punkt gehört, mit der Richtung dorthin
  const anchor = (side, t) => {
    const s = (side + lage.rot) % 4, [x, y] = onSide(side, t), a = s % 2 ? [s === 1 ? 0 : W, squeeze(y, H, cy)] : [squeeze(x, W, cx), s === 0 ? H : 0];
    const d = Math.hypot(x - a[0], y - a[1]) || 1;
    return { x: a[0], y: a[1], dx: (x - a[0]) / d, dy: (y - a[1]) / d, side: s };
  };
  const middle = (n) => (n === 0 ? 0.75 : n === 10 ? 11.25 : n + 1);
  const field = (i) => {
    const side = Math.floor(i / 10), n = i % 10;
    if (n) return anchor(side, middle(n));
    const [x, y] = onSide(side, 0.75), a = [x < W / 2 ? 0 : W, y < H / 2 ? 0 : H], d = Math.hypot(x - a[0], y - a[1]) || 1; // Eckfeld: aus der Ecke des Bildschirms
    return { x: a[0], y: a[1], dx: (x - a[0]) / d, dy: (y - a[1]) / d, side: (side + lage.rot) % 4 };
  };
  return { W, H, rot: lage.rot, unit, spot, onSide, anchor, field, middle };
}
// Felder an einer Bildschirmseite: Nummer und echte Stelle entlang der Kante in Pixeln
export function along(g, lage, screenSide) {
  const side = (screenSide - lage.rot + 4) % 4;
  return Array.from({ length: 11 }, (_, n) => ({ i: (side * 10 + n) % 40, at: g.onSide(side, g.middle(n))[screenSide % 2] }));
}

// Streckennamen in kurze Zeilen teilen: „Chaussee-“, „straße“
const lines = (name) => name.replace(/([a-zäöüß])(straße|platz|allee|feld|bahnhof|werk|steuer|parken|gefängnis|anlage|schafts|munikation)/g, '$1- $2').split(' ')
  .reduce((l, t) => { if (l.length && !/-$/.test(l.at(-1)) && (l.at(-1) + t).length < 9) l[l.length - 1] += ' ' + t; else l.push(t); return l; }, []);
export const DEEP = 78; // so breit ist der Streifen mit den Feldern
const BAR = 20, GAP = 2;

// Zeichnet das Brett rund um den Bildschirmrand, auf eine Fläche über dem ganzen Bildschirm.
// name: Feldname; props: Besitz; owner: Farbe eines Spielers; walk: { from, n, at }; arrow: { i, color, back, size }; tokens: [{ i, color }]
export function drawEdge(cv, g, { name, props = {}, owner, walk, arrow, tokens = [] }) {
  const q = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d');
  if (cv.width !== Math.round(g.W * q) || cv.height !== Math.round(g.H * q)) { cv.width = Math.round(g.W * q); cv.height = Math.round(g.H * q); }
  c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, g.W, g.H); c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // Punkt in der Tiefe k, schräg nach innen, damit jede Grenze zu ihrem echten Feld zeigt
  const inner = (p, k) => { const flat = p.side % 2 === 0, slope = Math.max(-0.4, Math.min(0.4, flat ? p.dx / Math.abs(p.dy) : p.dy / Math.abs(p.dx))) * k; return [[p.x - slope, g.H - k], [k, p.y - slope], [p.x - slope, k], [g.W - k, p.y - slope]][p.side]; };
  const shape = (pts) => { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); };
  const write = (i, x, y, side, w) => {
    const l = lines(name(i)); let f = 17; c.save(); c.translate(x, y); c.rotate((side * Math.PI) / 2); c.fillStyle = INK;
    do { c.font = `800 ${f}px Rubik,sans-serif`; f -= 0.5; } while (f > 8 && (Math.max(...l.map((t) => c.measureText(t).width)) > w || l.length * f * 1.1 > DEEP - BAR - 12));
    l.forEach((t, k) => c.fillText(t, 0, (k - (l.length - 1) / 2) * (f + 0.5) * 1.1)); c.restore();
  };
  const spots = []; // Mitte jedes Felds am inneren Rand, für Pfeil und Figuren
  for (let i = 0; i < 40; i++) {
    const side = Math.floor(i / 10), n = i % 10, s = (side + g.rot) % 4, step = walk ? (i - walk.from + 40) % 40 : 0, on = step > 0 && step <= walk?.n, here = arrow?.i === i;
    const paper = here ? GOLD : on ? (step <= walk.at ? GOLD : '#fff0b8') : '#fff';
    c.strokeStyle = INK; c.lineWidth = GAP;
    if (!n) { // Eckfeld
      const a = g.anchor(side, 1.5), b = g.anchor((side + 3) % 4, 10.5), X = a.side % 2 ? b : a, Y = a.side % 2 ? a : b, x = X.x < g.W / 2 ? 0 : g.W, y = Y.y < g.H / 2 ? 0 : g.H, kx = x ? g.W - DEEP : DEEP, ky = y ? g.H - DEEP : DEEP;
      shape([[X.x, X.y], [x, y], [Y.x, Y.y], inner(Y, DEEP), [kx, ky], inner(X, DEEP)]); c.fillStyle = here || on ? paper : PLAIN[FIELDS[i].t]; c.fill(); c.stroke();
      const wide = Math.max(DEEP, Math.abs((s % 2 ? Y.y - y : X.x - x))) * 0.88, mid = wide / 1.76; // Text liest, wer an dieser Seite sitzt
      write(i, ...(s % 2 ? [x ? g.W - DEEP / 2 : DEEP / 2, y ? g.H - mid : mid] : [x ? g.W - mid : mid, y ? g.H - DEEP / 2 : DEEP / 2]), s, wide * 0.9);
      spots[i] = { x: kx, y: ky, a: Math.atan2(y - ky, x - kx) }; continue;
    }
    const a = g.anchor(side, n + 0.5), b = g.anchor(side, n + 1.5), m = g.field(i), o = props[i];
    shape([[a.x, a.y], [b.x, b.y], inner(b, DEEP), inner(a, DEEP)]); c.fillStyle = paper; c.fill();
    if (FIELDS[i].own) { shape([[a.x, a.y], [b.x, b.y], inner(b, BAR), inner(a, BAR)]); c.fillStyle = colorOf(i); c.fill(); }
    if (o) { shape([inner(a, DEEP), inner(b, DEEP), inner(b, DEEP - 9), inner(a, DEEP - 9)]); c.fillStyle = owner(o.owner); c.fill(); }
    shape([[a.x, a.y], [b.x, b.y], inner(b, DEEP), inner(a, DEEP)]); c.stroke();
    const w = Math.abs(s % 2 ? b.y - a.y : b.x - a.x), center = inner(m, (DEEP + BAR) / 2 - 2);
    write(i, ...center, s, w - 16 - 28 * Math.min(0.4, Math.abs(s % 2 ? m.dy / m.dx : m.dx / m.dy)));
    if (o?.houses) { const hotel = o.houses === 5, k = hotel ? 1 : o.houses; for (let h = 0; h < k; h++) { const [x, y] = inner(m, BAR / 2), d = (h - (k - 1) / 2) * 13, r = hotel ? 8 : 5; c.fillStyle = hotel ? '#ff5a4a' : '#5ee08a'; c.beginPath(); c.rect(x + (s % 2 ? 0 : d) - r, y + (s % 2 ? d : 0) - r, r * 2, r * 2); c.fill(); c.stroke(); } }
    const [x, y] = inner(m, DEEP), [ox, oy] = inner(m, 0); spots[i] = { x, y, a: Math.atan2(oy - y, ox - x) };
  }
  tokens.forEach((t) => {
    const same = tokens.filter((k) => k.i === t.i), d = (same.indexOf(t) - (same.length - 1) / 2) * 32, p = spots[t.i];
    c.beginPath(); c.arc(p.x - Math.sin(p.a) * d, p.y + Math.cos(p.a) * d, 15, 0, 7); c.fillStyle = t.color; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
  });
  if (arrow) {
    const p = spots[arrow.i]; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.translate(-4 - (arrow.back ?? 0), 0); c.scale(arrow.size ?? 0.85, arrow.size ?? 0.85);
    shape([[0, 0], [-40, -36], [-40, -15], [-84, -15], [-84, 15], [-40, 15], [-40, 36]]);
    c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = GOLD; c.stroke(); c.fillStyle = arrow.color; c.fill(); c.restore();
  }
}
