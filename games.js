// Zwei eigene Minispiele auf einer Zeichenfläche. Jedes Spiel gibt ein Promise zurück.
import { COLORS } from './bank.js';
const TAU = Math.PI * 2;
const circle = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };

function stage(root) {
  const cv = document.createElement('canvas');
  cv.className = 'stage';
  root.append(cv);
  const c = cv.getContext('2d');
  const s = { cv, c, w: 0, h: 0 };
  s.fit = () => {
    const q = Math.min(devicePixelRatio || 1, 2);
    s.w = cv.clientWidth; s.h = cv.clientHeight;
    cv.width = s.w * q; cv.height = s.h * q;
    c.setTransform(q, 0, 0, q, 0, 0);
  };
  s.fit();
  s.text = (t, x, y, size, color = '#fff', weight = 800) => {
    c.font = `${weight} ${size}px Rubik, system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color;
    c.fillText(t, x, y, s.w * 0.92);
  };
  return s;
}

// Emil, der Dachs. x, y ist der Boden unter seinen Füßen, k die Größe.
export function drawEmil(c, x, y, k, step = 0, scared = false) {
  c.save(); c.translate(x, y); c.scale(k, k);
  const leg = Math.sin(step) * 7;
  c.strokeStyle = '#2b2630'; c.lineWidth = 9; c.lineCap = 'round';
  for (const [lx, d] of [[-14, leg], [12, -leg]]) { c.beginPath(); c.moveTo(lx, -16); c.lineTo(lx + d, -4); c.stroke(); }
  oval(c, -30, -34, 12, 6, '#8c8794', -0.5); // Schwanz
  oval(c, -2, -36, 28, 24, '#77717f');
  oval(c, 6, -30, 16, 16, '#d9d3c7');
  c.fillStyle = '#e0533d'; c.beginPath(); c.roundRect(6, -58, 28, 9, 4); c.fill(); // Schal
  c.beginPath(); c.moveTo(8, -52); c.lineTo(-10, -44 + Math.sin(step) * 3); c.lineTo(-6, -54); c.fill();
  oval(c, 24, -72, 25, 19, '#f6f1e6');
  c.fillStyle = '#2b2630'; // zwei dunkle Streifen durchs Gesicht
  c.beginPath(); c.ellipse(27, -78, 23, 6, 0.12, 0, TAU); c.fill();
  circle(c, 8, -89, 7, '#2b2630'); circle(c, 8, -89, 3.5, '#e8b5a6');
  oval(c, 49, -68, 5, 4, '#2b2630');
  circle(c, 31, -78, scared ? 5.5 : 4, '#fff'); circle(c, 32, -78, 2, '#111');
  c.strokeStyle = '#2b2630'; c.lineWidth = 2; c.beginPath();
  if (scared) c.arc(38, -58, 3, 0, TAU); else c.arc(37, -64, 6, 0.3, 2.2);
  c.stroke();
  c.restore();
}

function drawOwl(c, x, y, k, open, t) {
  c.save(); c.translate(x, y); c.scale(k, k);
  oval(c, 0, 0, 34, 44, '#7a4b2a'); oval(c, 0, 12, 22, 28, '#d9a066');
  c.fillStyle = '#7a4b2a';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 10, -36); c.lineTo(s * 32, -56); c.lineTo(s * 32, -24); c.fill(); }
  for (const s of [-1, 1]) {
    circle(c, s * 14, -18, 14, '#f3dcb4');
    const o = Math.max(0.08, open);
    oval(c, s * 14, -18, 10, 10 * o, '#ffd23e');
    if (open > 0.3) oval(c, s * 14, -18, 4.5, 6 * o, '#1b1420');
  }
  c.fillStyle = '#e8791a'; c.beginPath(); c.moveTo(-6, -10); c.lineTo(6, -10); c.lineTo(0, 2); c.fill();
  c.fillStyle = '#2f5d8a'; c.beginPath(); c.roundRect(-24, -52, 48, 12, 4); c.fill(); // Wärtermütze
  c.fillRect(-18, -64, 36, 14); circle(c, 0, -57, 4, '#ffd23e');
  if (open <= 0) { c.fillStyle = '#fff'; c.font = '800 18px Rubik, sans-serif'; const f = (t / 900) % 1; c.globalAlpha = 1 - f; c.fillText('z', 34 + f * 14, -50 - f * 26); }
  c.restore();
}

// Nachtwache: Halten zum Schleichen, loslassen, wenn die Eule guckt.
export function breakout(root) {
  return new Promise((resolve) => {
    const s = stage(root), { c, cv } = s;
    let x = 0, hold = new Set(), phase = 'sleep', until = 1500, t = 0, last = 0, step = 0, end = null, left = 25000, raf;
    const down = (e) => { e.preventDefault(); if (!end) hold.add(e.pointerId); };
    const up = (e) => hold.delete(e.pointerId);
    cv.addEventListener('pointerdown', down);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
    const resize = () => s.fit(); addEventListener('resize', resize);
    const finish = (won) => { end = { won, at: t }; hold.clear(); };
    const frame = (now) => {
      const dt = Math.min(50, last ? now - last : 16); last = now; t += dt;
      const { w, h } = s, moving = hold.size > 0 && !end;
      if (!end) {
        left -= dt;
        if (t > until) {
          if (phase === 'sleep') { phase = 'twitch'; until = t + 650; }
          else if (phase === 'twitch') { phase = 'watch'; until = t + 900 + Math.random() * 1100; }
          else { phase = 'sleep'; until = t + 900 + Math.random() * 1900; }
        }
        if (moving) { x += dt / 8500; step += dt / 70; }
        if (moving && phase === 'watch') finish(false);
        else if (x >= 1) finish(true);
        else if (left <= 0) finish(false);
      }
      const g = h * 0.78, k = Math.min(w / 620, h / 520), x0 = w * 0.1, x1 = w * 0.86;
      const sky = c.createLinearGradient(0, 0, 0, g); sky.addColorStop(0, '#2a1b4a'); sky.addColorStop(1, '#8a4a6f');
      c.fillStyle = sky; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) circle(c, (i * 97.3) % w, (i * 53.7) % (h * 0.45), 1 + (i % 3) * 0.5, '#ffe9c9');
      circle(c, w * 0.16, h * 0.16, 30 * k, '#ffe2a8'); circle(c, w * 0.16 + 12 * k, h * 0.16 - 6 * k, 25 * k, '#3a2555');
      for (let i = 0; i < 7; i++) oval(c, (w / 6) * i, g, w / 8, h * (0.12 + (i % 3) * 0.04), '#4a2f63');
      c.fillStyle = '#5a3a3f'; c.fillRect(0, g - 70 * k, x1 - 20 * k, 70 * k); // Mauer
      c.fillStyle = '#6d484c'; for (let r = 0; r < 3; r++) for (let i = 0; i * 44 * k < x1; i++) c.fillRect(i * 44 * k + (r % 2) * 20 * k, g - 68 * k + r * 23 * k, Math.min(40 * k, Math.max(0, x1 - 22 * k - i * 44 * k - (r % 2) * 20 * k)), 19 * k);
      c.fillStyle = '#2f5a3c'; c.fillRect(0, g, w, h - g);
      c.fillStyle = '#d8b98a'; c.fillRect(0, g + 8 * k, w, 26 * k); // Weg
      c.fillStyle = '#ffd98a'; c.fillRect(x1 - 14 * k, g - 104 * k, 70 * k, 112 * k); // Tor mit Licht dahinter
      c.strokeStyle = '#3b2a30'; c.lineWidth = 9 * k; c.strokeRect(x1 - 14 * k, g - 104 * k, 70 * k, 114 * k);
      c.fillStyle = '#5b3b22'; c.fillRect(w * 0.5 - 9 * k, g - 230 * k, 18 * k, 230 * k); c.fillRect(w * 0.5 - 60 * k, g - 196 * k, 120 * k, 12 * k);
      const watching = phase === 'watch' && !(end && end.won);
      if (watching) { const b = c.createLinearGradient(0, g - 250 * k, 0, g + 30 * k); b.addColorStop(0, 'rgba(255,226,110,.75)'); b.addColorStop(1, 'rgba(255,226,110,.12)'); c.fillStyle = b; c.beginPath(); c.moveTo(w * 0.5 - 20 * k, g - 256 * k); c.lineTo(w * 0.5 + 20 * k, g - 256 * k); c.lineTo(w, g + 34 * k); c.lineTo(0, g + 34 * k); c.fill(); }
      drawOwl(c, w * 0.5, g - 240 * k, k, watching ? 1 : phase === 'twitch' ? 0.35 : 0, t);
      drawEmil(c, x0 + (x1 - x0) * x, g + 26 * k, 0.95 * k, step, watching || (end && !end.won));
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, h - 12, w, 12); c.fillStyle = '#ffd23e'; c.fillRect(0, h - 12, w * Math.max(0, left / 25000), 12);
      const big = Math.min(44, w / 13);
      if (end) s.text(end.won ? 'Emil ist frei!' : left <= 0 ? 'Zu langsam!' : 'Erwischt!', w / 2, h * 0.1, big);
      else s.text(watching ? 'Stillhalten!' : t < 4000 ? 'Halten zum Schleichen' : '', w / 2, h * 0.1, big * 0.8);
      if (end && t - end.at > 1600) {
        for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, up);
        removeEventListener('resize', resize); cancelAnimationFrame(raf); cv.remove(); return resolve(end.won);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}

// Glühwürmchen: Jeder fängt leuchtende Glühwürmchen auf seiner Hälfte. Wespen kosten einen Punkt.
export function fireflies(root, players) {
  return new Promise((resolve) => {
    const s = stage(root), { c, cv } = s, TIME = 20000;
    const bugs = [], pops = [], score = [0, 0];
    let t = -3000, last = 0, end = 0, raf;
    // Lokale Koordinaten 0..1 pro Hälfte. Spieler 0 sitzt oben, seine Hälfte ist gedreht.
    const spawn = (side) => bugs.push({ side, x: 0.1 + Math.random() * 0.8, y: 0.2 + Math.random() * 0.6, a: Math.random() * TAU, born: t, life: 1300 + Math.random() * 900, wasp: Math.random() < 0.25 });
    const next = [0, 0];
    const down = (e) => {
      e.preventDefault(); if (t < 0 || end) return;
      const r = cv.getBoundingClientRect(); let px = e.clientX - r.left, py = e.clientY - r.top;
      const side = py < s.h / 2 ? 0 : 1;
      if (side === 0) { px = s.w - px; py = s.h - py; }
      const hh = s.h / 2, lx = px, ly = py - hh, reach = Math.max(38, Math.min(s.w, hh) * 0.13);
      let hit = null, d0 = reach;
      for (const b of bugs) if (b.side === side) { const d = Math.hypot(b.x * s.w - lx, b.y * hh - ly); if (d < d0) { d0 = d; hit = b; } }
      if (!hit) return;
      bugs.splice(bugs.indexOf(hit), 1);
      const v = hit.wasp ? -1 : 1; score[side] = Math.max(0, score[side] + v);
      pops.push({ side, x: hit.x, y: hit.y, at: t, v });
    };
    cv.addEventListener('pointerdown', down);
    const resize = () => s.fit(); addEventListener('resize', resize);
    const half = (side) => {
      const { w, h } = s, hh = h / 2, col = COLORS[players[side].color], k = Math.max(0.8, Math.min(w, hh) / 330);
      c.save();
      if (side === 0) { c.translate(w, h); c.rotate(Math.PI); }
      c.translate(0, hh); c.beginPath(); c.rect(0, 0, w, hh); c.clip();
      c.fillStyle = col.bg; c.fillRect(0, 0, w, hh);
      c.fillStyle = 'rgba(20,10,30,.62)'; c.fillRect(0, 0, w, hh);
      for (let i = 0; i < 26; i++) { const gx = ((i + 0.5) * w) / 26; c.strokeStyle = i % 2 ? '#3f7d4a' : '#2c5c3b'; c.lineWidth = 7 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx, hh); c.quadraticCurveTo(gx + Math.sin(t / 700 + i) * 8, hh - 26 * k, gx + Math.sin(t / 700 + i) * 16, hh - (36 + (i % 4) * 14) * k); c.stroke(); }
      for (const b of bugs) if (b.side === side) {
        const bx = b.x * w, by = b.y * hh, f = Math.sin(t / 40) * 0.5;
        if (b.wasp) {
          oval(c, bx - 4 * k, by - 13 * k, 7 * k, 13 * k, 'rgba(255,255,255,.75)', -0.5 + f); oval(c, bx + 6 * k, by - 13 * k, 7 * k, 13 * k, 'rgba(255,255,255,.75)', 0.5 - f);
          oval(c, bx, by, 20 * k, 11 * k, '#f2b233'); c.fillStyle = '#1b1420'; for (const o of [-8, 0, 8]) c.fillRect(bx + (o - 2) * k, by - 10 * k, 4 * k, 20 * k);
          circle(c, bx + 19 * k, by - 1 * k, 7 * k, '#1b1420'); c.beginPath(); c.moveTo(bx - 19 * k, by - 4 * k); c.lineTo(bx - 30 * k, by); c.lineTo(bx - 19 * k, by + 4 * k); c.fill();
        } else {
          const gl = c.createRadialGradient(bx, by, 2, bx, by, 44 * k); gl.addColorStop(0, 'rgba(240,255,130,.95)'); gl.addColorStop(1, 'rgba(240,255,130,0)'); c.fillStyle = gl; c.fillRect(bx - 44 * k, by - 44 * k, 88 * k, 88 * k);
          oval(c, bx - 6 * k, by - 11 * k, 6 * k, 12 * k, 'rgba(255,255,255,.8)', -0.6 + f); oval(c, bx + 6 * k, by - 11 * k, 6 * k, 12 * k, 'rgba(255,255,255,.8)', 0.6 - f);
          oval(c, bx, by + 6 * k, 8 * k, 12 * k, '#f4ff7a'); circle(c, bx, by - 8 * k, 7 * k, '#4b2f27');
        }
      }
      for (const p of pops) if (p.side === side) { const f = (t - p.at) / 600; c.globalAlpha = 1 - f; s.text(p.v > 0 ? '+1' : '−1', p.x * w, p.y * hh - f * 50, 30 * k, p.v > 0 ? '#f4ff7a' : '#ff9d8a'); c.globalAlpha = 1; }
      s.text(`${players[side].name}: ${score[side]}`, w / 2, 26 * k, 22 * k);
      const mid = hh * 0.5;
      if (t < 0) { s.text(String(Math.ceil(-t / 1000)), w / 2, mid, 72 * k); s.text('Fang die Glühwürmchen, nicht die Wespen', w / 2, mid + 58 * k, 17 * k, '#fff', 500); }
      if (end) s.text(score[0] === score[1] ? 'Gleichstand!' : score[side] > score[1 - side] ? 'Gewonnen!' : 'Verloren', w / 2, mid, 44 * k);
      c.restore();
    };
    const frame = (now) => {
      const dt = Math.min(50, last ? now - last : 16); last = now; t += dt;
      if (t > 0 && !end) {
        for (const i of [0, 1]) if (t > next[i]) { spawn(i); next[i] = t + 380 + Math.random() * 420; }
        for (const b of bugs) { b.a += (Math.random() - 0.5) * 0.4; b.x = Math.min(0.94, Math.max(0.06, b.x + Math.cos(b.a) * dt * 0.00012)); b.y = Math.min(0.85, Math.max(0.2, b.y + Math.sin(b.a) * dt * 0.00016)); }
        if (t > TIME) { end = t; bugs.length = 0; }
      }
      for (let i = bugs.length; i--;) if (t - bugs[i].born > bugs[i].life) bugs.splice(i, 1);
      for (let i = pops.length; i--;) if (t - pops[i].at > 600) pops.splice(i, 1);
      half(0); half(1);
      c.fillStyle = '#fff'; c.fillRect(0, s.h / 2 - 4, s.w, 8);
      if (t > 0) { const f = Math.max(0, 1 - t / TIME); c.fillStyle = '#ffd23e'; c.fillRect((s.w * (1 - f)) / 2, s.h / 2 - 4, s.w * f, 8); }
      if (end && t - end > 2200) { removeEventListener('resize', resize); cancelAnimationFrame(raf); cv.remove(); return resolve(score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}
