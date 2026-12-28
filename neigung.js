// Neigungssensor. Liefert die Kippung gegenüber der Haltung, die zuletzt mit zero() als gerade gemerkt wurde.
// Gerechnet wird mit der Richtung der Schwerkraft statt mit den Winkeln selbst, sonst springen die Werte bei steiler Haltung.
const { sin, cos, asin, max, min, PI } = Math, RAD = PI / 180, FULL = 17 * RAD; // so weit kippen heißt volle Kraft
export const hasTilt = () => 'DeviceOrientationEvent' in window && navigator.maxTouchPoints > 0;
const clamp = (v) => max(-1, min(1, v));

// Muss direkt in einem Tipp aufgerufen werden, weil Safari dabei um Erlaubnis fragt. Ohne Sensor kommt null.
// angle: Drehung der Anzeige gegenüber dem Gerät in Grad, wie screen.orientation.angle
export function openTilt(angle) {
  const Ev = window.DeviceOrientationEvent; if (!Ev) return Promise.resolve(null);
  let right = 0, down = 0, r0 = 0, d0 = 0, seen = 0, wake;
  const hear = (e) => {
    if (e.beta === null || e.gamma === null) return;
    const b = e.beta * RAD, c = e.gamma * RAD, gx = cos(b) * sin(c), gy = -sin(b), q = (angle() + sensor.turn * 90) * RAD, f = seen++ ? 0.35 : 1; // Schwerkraft im Gerät, dann in der Anzeige
    right += (asin(clamp(gx * cos(q) - gy * sin(q))) - right) * f; down += (asin(clamp(-gy * cos(q) - gx * sin(q))) - down) * f; wake?.();
  };
  const sensor = {
    turn: 0, zero() { r0 = right; d0 = down; }, stop() { removeEventListener('deviceorientation', hear); },
    // rot: Vierteldrehungen, in denen das Bild zum Spieler zeigt
    lean(rot = 0) { const x = clamp((right - r0) / FULL), y = clamp((down - d0) / FULL); const [u, v] = [[x, y], [y, -x], [-x, -y], [-y, x]][rot % 4]; return { x: u, y: v }; },
  };
  const ask = Ev.requestPermission ? Ev.requestPermission().catch(() => 'denied') : Promise.resolve('granted');
  return ask.then((ok) => {
    if (ok !== 'granted') return null; addEventListener('deviceorientation', hear);
    return new Promise((done) => { const late = setTimeout(() => { wake = null; sensor.stop(); done(null); }, 1500); wake = () => { clearTimeout(late); wake = null; done(sensor); }; });
  });
}
