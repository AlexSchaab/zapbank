// Schecks für die Spieler ohne Bankkarte: Unterschrift aufnehmen, grob vergleichen und den Scheck davonfliegen lassen.
// Eine Unterschrift ist eine Liste von Strichen, jeder Strich eine Liste von Punkten [x, y] in Tausendsteln der Feldbreite.
const { hypot, min, max, round, abs, floor } = Math, N = 40, KEEP = 72;

const lengthOf = (s) => s.reduce((sum, p, i) => sum + (i ? hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0);
export const inkOf = (sig) => sig.reduce((n, s) => n + lengthOf(s), 0);
const sizeOf = (sig) => { const p = sig.flat(), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [max(...xs) - min(...xs), max(...ys) - min(...ys)]; };
// Verteilt n Punkte gleichmäßig über alle Striche. Tipper zählen als ein Punkt.
function resample(sig, n) {
  const total = inkOf(sig); if (!total) return sig.flat().slice(0, 1);
  const gap = total / (n - 1), out = [[...sig[0][0]]]; let rest = gap;
  for (const s of sig) for (let i = 1; i < s.length; i++) {
    let [x, y] = s[i - 1]; const [a, b] = s[i]; let d = hypot(a - x, b - y);
    while (d >= rest && d > 0) { x += ((a - x) * rest) / d; y += ((b - y) * rest) / d; d -= rest; rest = gap; out.push([x, y]); }
    rest -= d;
  }
  while (out.length < n) out.push([...sig.at(-1).at(-1)]);
  return out.slice(0, n);
}
// Kleiner machen zum Speichern: höchstens etwa 72 Punkte, gerundet
export function compact(sig) {
  const total = inkOf(sig) || 1;
  return sig.slice(0, 16).map((s) => { const n = max(2, round((lengthOf(s) / total) * KEEP)); return (s.length <= n ? s : resample([s], n)).map(([x, y]) => [round(x), round(y)]); });
}
export const valid = (sig) => Array.isArray(sig) && sig.length > 0 && sig.length < 40 && sig.every((s) => Array.isArray(s) && s.length && s.every((p) => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1])));
// Reicht das als Unterschrift? Ein Punkt oder ein winziger Strich nicht.
export const enough = (sig) => valid(sig) && inkOf(sig) > 180 && max(...sizeOf(sig)) > 90;
// Lage und Größe spielen keine Rolle. Breite und Höhe werden nur zum Teil angeglichen, damit die Form noch zählt.
function normal(sig) {
  const p = resample(sig, N), [w, h] = sizeOf(sig), big = max(w, h, 1), kx = 1 / max(w, big * 0.35), ky = 1 / max(h, big * 0.35), mx = p.reduce((s, q) => s + q[0], 0) / N, my = p.reduce((s, q) => s + q[1], 0) / N;
  return p.map(([x, y]) => [(x - mx) * kx, (y - my) * ky]);
}
// Beide Linien nacheinander ablaufen, dabei darf eine kurz warten
function warp(a, b) {
  const n = a.length, d = Array.from({ length: n + 1 }, () => Array(n + 1).fill(Infinity)); d[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = max(1, i - 10); j <= min(n, i + 10); j++) d[i][j] = hypot(a[i - 1][0] - b[j - 1][0], a[i - 1][1] - b[j - 1][1]) + min(d[i - 1][j - 1], d[i - 1][j], d[i][j - 1]);
  return d[n][n] / n;
}
// Wie weit jeder Punkt vom nächsten der anderen Unterschrift weg ist, in beide Richtungen
const cloud = (a, b) => { const one = (p, q) => p.reduce((s, u) => s + min(...q.map((v) => hypot(u[0] - v[0], u[1] - v[1]))), 0) / p.length; return max(one(a, b), one(b, a)); };
// 0 heißt gleich. Die Reihenfolge der Striche darf auch einmal anders sein.
export function distance(a, b) {
  const p = normal(a), q = normal(b), [w, h] = sizeOf(a), [u, v] = sizeOf(b), ratio = abs(Math.log(((w + 40) / (h + 40)) / ((u + 40) / (v + 40)))), ink = (s) => inkOf(s) / max(...sizeOf(s), 1);
  const more = abs(Math.log(ink(a) / ink(b))); // viel mehr oder viel weniger Gekritzel
  return min(warp(p, q), cloud(p, q) * 2.4 + 0.05) + max(0, ratio - 0.5) * 0.1 + max(0, more - 0.35) * 0.18;
}
export const LIMIT = 0.2, matches = (stored, now, slack = 1) => valid(stored) && valid(now) && distance(stored, now) < LIMIT * slack;

export function drawSig(c, sig, w, color, width = 3, upto = 1) {
  const k = w / 1000; let left = inkOf(sig) * upto; c.strokeStyle = c.fillStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round';
  for (const s of sig) {
    if (left <= 0) return; c.beginPath(); c.moveTo(s[0][0] * k, s[0][1] * k); if (s.length < 3) c.lineTo(s.at(-1)[0] * k + 0.1, s.at(-1)[1] * k);
    else for (let i = 1; i < s.length && left > 0; i++) { left -= hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); const n = s[i + 1] || s[i]; c.quadraticCurveTo(s[i][0] * k, s[i][1] * k, ((s[i][0] + n[0]) / 2) * k, ((s[i][1] + n[1]) / 2) * k); }
    c.stroke();
  }
}
// Feld zum Unterschreiben, dreimal so breit wie hoch. turn: Vierteldrehungen des Blatts, damit der Strich unter dem Finger bleibt.
export function signPad({ turn = 0, onChange = () => {} } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'signature'; cv.setAttribute('aria-label', 'Feld für die Unterschrift');
  let sig = [], id = null, hint = null, raf = 0;
  const draw = () => {
    const w = cv.clientWidth, h = cv.clientHeight, q = min(devicePixelRatio || 1, 2); if (!w) return; if (cv.width !== round(w * q)) { cv.width = round(w * q); cv.height = round(h * q); }
    const c = cv.getContext('2d'); c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, w, h); if (hint) drawSig(c, hint.sig, w, 'rgba(27,42,107,.28)', 7, hint.k); if (sig.length) drawSig(c, sig, w, '#1b2a6b', max(3, w / 130));
  };
  const at = (e) => { const r = cv.getBoundingClientRect(), dx = e.clientX - (r.left + r.right) / 2, dy = e.clientY - (r.top + r.bottom) / 2, [x, y] = [[dx, dy], [dy, -dx], [-dx, -dy], [-dy, dx]][turn], w = cv.clientWidth; return [((x + w / 2) / w) * 1000, ((y + cv.clientHeight / 2) / w) * 1000]; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null || cv.dataset.off) return; id = e.pointerId; cv.setPointerCapture(id); sig.push([at(e)]); draw(); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const s = sig.at(-1); for (const k of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(k), l = s.at(-1); if (hypot(p[0] - l[0], p[1] - l[1]) > 4) s.push(p); } draw(); });
  const up = (e) => { if (e.pointerId === id) { id = null; onChange(sig); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); requestAnimationFrame(draw);
  return {
    cv, get sig() { return compact(sig); }, clear() { sig = []; draw(); onChange(sig); }, lock() { cv.dataset.off = 1; },
    // Zeigt kurz, wie die hinterlegte Unterschrift geschrieben wird
    show(stored) { cancelAnimationFrame(raf); const from = performance.now(), step = (t) => { const k = (t - from) / 1400; hint = k < 1.7 ? { sig: stored, k: min(1, k) } : null; draw(); if (hint && cv.isConnected) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); },
  };
}
// Scheck mit Stempel und Flügeln: hebt ab und flattert vom Bildschirm
export function flyAway(cheque) {
  const wing = (k) => { const w = document.createElement('i'); w.className = `wing ${k}`; w.innerHTML = '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M118 74C96 82 66 84 44 78C58 76 66 72 70 68C48 72 26 66 14 54C30 58 44 56 52 52C30 48 12 34 4 12C34 30 78 22 104 44C114 53 118 63 118 74Z" fill="#fff" stroke="#1b1420" stroke-width="3" stroke-linejoin="round"/></svg>'; return w; };
  const stamp = document.createElement('b'); stamp.className = 'stamp'; stamp.textContent = 'Geprüft';
  cheque.append(wing('l'), wing('r'), stamp); cheque.classList.add('off');
  return new Promise((ok) => setTimeout(ok, 2650));
}
