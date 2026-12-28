// Neigungssensor. Liefert die Kippung gegenüber der Haltung, die zuletzt mit zero() als gerade gemerkt wurde.
// Gerechnet wird mit der Richtung der Schwerkraft statt mit den Winkeln selbst, sonst springen die Werte bei steiler Haltung.
const { sin, cos, asin, atan2, hypot, max, min, exp, round, PI } = Math, RAD = PI / 180;
export const hasTilt = () => 'DeviceOrientationEvent' in window && navigator.maxTouchPoints > 0;
const clamp = (v) => max(-1, min(1, v));
// So viel Grad heißt volle Kraft. Ein großes Gerät mit zwei Händen lässt sich nicht fein kippen, darum zählen kleine Bewegungen wenig.
export const FORCE = [38, 31, 25, 20, 15], DEAD = 1.5;
export function shape(x, y, full) {
  const m = hypot(x, y); if (m <= DEAD) return { x: 0, y: 0 };
  const v = min(1, (m - DEAD) / (full - DEAD)) ** 1.3 / m; return { x: x * v, y: y * v };
}
// Muss direkt in einem Tipp aufgerufen werden, weil Safari dabei um Erlaubnis fragt. Ohne Sensor kommt null.
// angle: Drehung des Bildes gegenüber dem Hochformat des Geräts in Grad, denn ab Hochformat rechnet der Sensor. Das ist window.orientation.
// screen.orientation.angle taugt dafür nicht: Safari zählt es auf dem iPad ab Querformat (WebKit, naturalScreenOrientationType).
export function openTilt(angle) {
  const Ev = window.DeviceOrientationEvent; if (!Ev) return Promise.resolve(null);
  let right = 0, down = 0, r0 = 0, d0 = 0, last = 0, wake, raw = [0, 0], past = [];
  const hear = (e) => {
    if (e.beta === null || e.gamma === null) return;
    const now = performance.now(), b = e.beta * RAD, c = e.gamma * RAD, gx = cos(b) * sin(c), gy = -sin(b), q = angle() * RAD, f = last ? 1 - exp((last - now) / 70) : 1; // Schwerkraft im Gerät, dann in der Anzeige
    last = now; raw = [e.beta, e.gamma]; right += (asin(clamp(gx * cos(q) - gy * sin(q))) / RAD - right) * f; down += (asin(clamp(-gy * cos(q) - gx * sin(q))) / RAD - down) * f;
    past.push([now, right, down]); while (now - past[0][0] > 500) past.shift(); wake?.();
  };
  const mean = (k) => past.reduce((s, p) => s + p[k], 0) / (past.length || 1);
  const sensor = {
    turn: 0, force: 2, // turn: gelernte Korrektur in Vierteldrehungen, force: Stufe der Empfindlichkeit
    zero() { r0 = mean(1); d0 = mean(2); }, stop() { removeEventListener('deviceorientation', hear); },
    // Kippung in Grad aus Sicht des Spielers. rot: Vierteldrehungen, in denen das Bild zu ihm zeigt
    degrees(rot = 0, turn = sensor.turn) { const x = right - r0, y = down - d0, [u, v] = [[x, y], [y, -x], [-x, -y], [-y, x]][(rot + turn) % 4]; return { x: u, y: v }; },
    lean(rot = 0) { const { x, y } = sensor.degrees(rot); return shape(x, y, FORCE[sensor.force]); },
    // Welche Korrektur macht aus der jetzigen Kippung „nach rechts“? Nur wenn deutlich gekippt ist, sonst null.
    learn(rot) { const { x, y } = sensor.degrees(rot, 0); return hypot(x, y) < 11 ? null : ((round(atan2(y, x) / (PI / 2)) % 4) + 4) % 4; },
    report(rot) { const g = sensor.degrees(rot), n = (v) => v.toFixed(1), w = window.top === window ? window : window.parent, sway = past.length ? max(...[1, 2].map((k) => max(...past.map((p) => p[k])) - min(...past.map((p) => p[k])))) : 0;
      return `Neigung: beta ${n(raw[0])} gamma ${n(raw[1])}, Anzeige ${w.screen.orientation?.angle ?? '-'} Fenster ${w.orientation ?? '-'} Bild ${angle()}, Platz ${rot} Korrektur ${sensor.turn}, rechts ${n(g.x)} zu mir ${n(g.y)} Grad, Stufe ${sensor.force + 1}, ${past.length * 2} Werte/s, Zittern ${n(sway)} Grad`; },
  };
  const ask = Ev.requestPermission ? Ev.requestPermission().catch(() => 'denied') : Promise.resolve('granted');
  return ask.then((ok) => {
    if (ok !== 'granted') return null; addEventListener('deviceorientation', hear);
    return new Promise((done) => { const late = setTimeout(() => { wake = null; sensor.stop(); done(null); }, 1500); wake = () => { clearTimeout(late); wake = null; done(sensor); }; });
  });
}
