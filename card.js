// Erkennt die vier Bankkarten an ihren zwei leitfähigen Punkten.
// Gemessen auf einem iPad: Vektor zwischen den Punkten in Millimetern,
// wenn die Karte von rechts oder links aufliegt (x nach rechts, y nach unten).
export const CODES = {
  blau: [13.8, 11.8],
  orange: [-13.8, 12.5],
  gruen: [12.8, 24.1],
  lila: [-13.5, 23.9],
};
const FULL = 4; // mm Abweichung, bis zu der beide Punkte sicher getroffen sind
// Oft meldet der Bildschirm statt eines Punktes eine Stelle auf der Leiterbahn dazwischen.
// Der Abstand wird dann kürzer, die Richtung bleibt. Darum entscheidet die Richtung.
const LONG_ONLY = 23.5; // mm, länger ist nur das Muster von Grün und Lila
const HOLD_FULL = 60, HOLD_PART = 250, LIFT_PART = 80; // ms

export function defaultScale(scr = screen, ua = navigator.userAgent) {
  const short = Math.min(scr.width, scr.height);
  const ppi = /Android/.test(ua) ? 160 : short >= 760 ? 132 : short >= 700 ? 163 : 155;
  return ppi / 25.4; // CSS-Pixel pro Millimeter
}

// Ein Vektor und sein Gegenteil sind gleich, weil die Punkte nicht unterscheidbar sind.
const gap = (a, b) => Math.min(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] + b[0], a[1] + b[1]));

// Von welcher Seite kommt die Karte? 'h' = links/rechts, 'v' = oben/unten, null = Ecke, unklar.
export function entry(mx, my, w, h) {
  if (w < 110) return 'v';
  if (h < 110) return 'h';
  const side = Math.min(mx, w - mx);
  const vert = Math.min(my, h - my);
  if (side < vert * 0.88) return 'h';
  if (vert < side * 0.88) return 'v';
  return null;
}

// Ordnet einen Vektor aus Sicht der Karte (von der Seite aufgelegt) einer Karte zu.
function classify(x, y) {
  if (y < 0) { x = -x; y = -y; }
  const len = Math.hypot(x, y), angle = (Math.atan2(y, Math.abs(x)) * 180) / Math.PI;
  let long;
  if (len > LONG_ONLY && len < 31 && angle > 48 && angle < 74) long = true;
  else if (len >= 12 && len <= LONG_ONLY && angle > 53.5 && angle < 72) long = true;
  else if (len >= 10 && len <= 22.5 && angle > 27 && angle < 50.5) long = false;
  else return null;
  const card = long ? (x > 0 ? 'gruen' : 'lila') : x > 0 ? 'blau' : 'orange';
  return { card, full: gap([x, y], CODES[card]) <= FULL };
}

// points: [{x, y}] in CSS-Pixeln, size: {w, h} des Bildschirms.
// Ergebnis: {card, full}, {hint: 'corner'} oder {}
// home: feste Seite des Spielers (0 unten, 1 links, 2 oben, 3 rechts). Nah an dieser Kante gilt sie immer.
export function match(points, size, scale, home) {
  const hits = [];
  let corner = false;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i], b = points[j];
      const x = (b.x - a.x) / scale, y = (b.y - a.y) / scale;
      const mx = (a.x + b.x) / 2 / scale, my = (a.y + b.y) / 2 / scale, w = size.w / scale, ht = size.h / scale;
      const side = home >= 0 && [ht - my, mx, my, w - mx][home] < 55 ? (home % 2 ? 'h' : 'v') : entry(mx, my, w, ht);
      // Von oben oder unten ist die Karte um 90 Grad gedreht.
      const h = side !== 'v' && classify(x, y), v = side !== 'h' && classify(y, -x);
      // In einer Ecke ist die Seite unklar. Dann zählt nur ein Ergebnis, das für beide Seiten passt.
      if (!side && h && v && h.card !== v.card) corner = true;
      else if (h || v) hits.push(h && v ? h : h || v);
    }
  }
  const full = hits.filter((r) => r.full), use = full.length ? full : hits;
  if (use.length && use.every((r) => r.card === use[0].card)) return use[0];
  return corner ? { hint: 'corner' } : {};
}

// Hört auf dem ganzen Bildschirm zu und misst, solange die Karte liegt.
export class CardReader {
  constructor({ scale, home, onCard, onHint, onPoints }) {
    Object.assign(this, { scale, home, onCard, onHint, onPoints });
    this.points = [];
    this.lastMulti = -1e9;
    this.handler = (e) => this.touch(e);
    this.blockClick = (e) => {
      // Ein Kartenpunkt darf keinen Knopf auslösen.
      if (performance.now() - this.lastMulti < 600) { e.preventDefault(); e.stopPropagation(); }
    };
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, this.handler, { passive: false, capture: true });
    addEventListener('click', this.blockClick, true);
    this.timer = setInterval(() => this.check(), 40);
  }
  touch(e) {
    if (e.touches.length > 1 || !e.target.closest?.('button')) e.preventDefault();
    if (e.touches.length > 1) this.lastMulti = performance.now();
    this.check(); // Zeit des bisherigen Stands noch gutschreiben
    this.points = [...e.touches].map((t) => ({ x: t.clientX, y: t.clientY }));
    this.onPoints?.(this.points);
    if (this.points.length > 1 && !this.pressed) { this.pressed = true; this.votes = {}; this.last = 0; }
    this.check();
    if (!this.points.length) {
      if (this.pressed && !this.fired) this.lift();
      this.pressed = this.fired = false;
      this.now = null;
    }
  }
  // Sammelt über die ganze Auflage, wie lange welche Karte zu sehen war. Kurze Aussetzer schaden so nicht.
  check() {
    if (this.fired || this.stopped || !this.pressed) return;
    const t = performance.now();
    if (this.now) this.votes[this.now] += t - this.last;
    this.last = t;
    const r = match(this.points, { w: innerWidth, h: innerHeight }, this.scale, this.home);
    this.now = r.card ? r.card + (r.full ? ':full' : ':part') : null;
    if (this.now) this.votes[this.now] ??= 0;
    if (r.hint) this.onHint?.(r.hint);
    for (const [k, ms] of Object.entries(this.votes)) {
      if (ms >= (k.endsWith('full') ? HOLD_FULL : HOLD_PART)) return this.fire(k);
    }
  }
  // Beim Abheben reicht auch ein kurzer, eindeutiger Kontakt.
  lift() {
    const seen = Object.keys(this.votes), full = seen.filter((k) => k.endsWith('full'));
    if (full.length === 1) return this.fire(full[0]);
    if (!full.length && seen.length === 1 && this.votes[seen[0]] >= LIFT_PART) return this.fire(seen[0]);
    this.onHint?.('again');
  }
  fire(key) {
    this.fired = true;
    this.onCard(key.split(':')[0]);
  }
  stop() {
    this.stopped = true;
    clearInterval(this.timer);
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) removeEventListener(t, this.handler, { capture: true });
    // Der letzte Klick nach dem Abheben soll noch abgefangen werden.
    setTimeout(() => removeEventListener('click', this.blockClick, true), 700);
  }
}
