// Kleine Zeichen- und Zufallshelfer für alle Minispiele
export const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, floor, random } = Math;
export const circle = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.fill(); };
export const oval = (c, x, y, a, b, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), rot, 0, TAU); c.fill(); };
export const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const poly = (c, pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
export const line = (c, x1, y1, x2, y2, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
export const rnd = (a, b) => a + random() * (b - a), int = (a, b) => floor(rnd(a, b + 1));
export const pick = (l) => l[floor(random() * l.length)];
export const mix = (l) => { const a = [...l]; for (let i = a.length; i-- > 1;) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const NEON = { blau: '#4aa3ff', lila: '#e05cff', gruen: '#4be07a', orange: '#ffa23e', rot: '#ff5468', tuerkis: '#4ff0f5' };
// Höchstens 60 Bilder pro Sekunde und rund 2,3 Millionen Bildpunkte: Auf einem Tablet sieht man kaum einen Unterschied, der Akku schon.
export const sharpness = (w, h) => Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.3e6 / Math.max(1, w * h))));
export const tooSoon = (now, last) => last && now - last < 11;
