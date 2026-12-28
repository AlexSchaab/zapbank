// Hält das Bild auf Tablets im Querformat fest. Safari kennt weder screen.orientation.lock noch „orientation“ im Manifest.
// Darum läuft die installierte App in einem Rahmen, der sich gegen die Anzeige dreht: Das Bild bleibt am Gerät, wo es war.
const inside = window.top !== window;
const installed = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const tablet = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) >= 600;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('zapbank.' + k)) ?? d; } catch { return d; } };

if (inside || !installed || !tablet || read('quer', true) === false) import('./app.js');
else {
  const f = document.createElement('iframe'), angle = () => screen.orientation?.angle ?? ((window.orientation ?? 0) + 360) % 360, wide = () => innerWidth > innerHeight;
  const running = read('wechsel', null) || read('weiter', null); // Wechsel mitten in der Partie: Das Bild bleibt genau so liegen
  let base = wide() && !running ? angle() : read('winkel', (angle() + 90) % 360);
  // Dieselbe Drehung, aber ab Hochformat gezählt wie window.orientation. Das braucht der Neigungssensor.
  const turned = () => ((window.orientation ?? angle()) + base - angle() + 720) % 360;
  let upright = running ? read('hochwinkel', turned()) : turned();
  const fit = () => {
    const d = (angle() - base + 360) % 360, side = d % 180 !== 0;
    f.style.width = `${side ? innerHeight : innerWidth}px`; f.style.height = `${side ? innerWidth : innerHeight}px`;
    f.style.transform = `translate(-50%,-50%) rotate(${-d}deg)`;
  };
  // Auf der Startseite darf man das Gerät noch andersherum hinlegen, danach bleibt das Bild fest.
  const settle = () => { if (wide()) { base = angle(); upright = turned(); try { localStorage.setItem('zapbank.winkel', JSON.stringify(base)); localStorage.setItem('zapbank.hochwinkel', JSON.stringify(upright)); } catch { /* privater Modus */ } } fit(); };
  const changed = () => { if (f.contentDocument?.querySelector('.start')) settle(); else fit(); };
  window.rahmen = { angle: () => base, upright: () => upright, settle };
  f.title = 'ZapBank'; f.allow = 'microphone; accelerometer; gyroscope; screen-wake-lock; autoplay; fullscreen'; f.src = 'index.html#spiel';
  document.body.className = 'rahmen'; document.body.replaceChildren(f); if (running) fit(); else settle();
  addEventListener('resize', changed); screen.orientation?.addEventListener?.('change', () => { changed(); setTimeout(changed, 350); });
  screen.orientation?.lock?.('landscape').catch(() => {}); // Android kann es selbst
}
