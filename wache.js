// Wacht über den Wechsel auf eine andere Version. Startet die neue Fassung nicht oder passt der Spielstand nicht,
// kommt die Sicherung zurück und die vorige Fassung läuft weiter. Absichtlich klein, ohne Module und unabhängig vom Rest der App.
(() => {
  const PRE = 'zapbank.', KEY = PRE + 'wechsel', get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, put = (k, v) => localStorage.setItem(PRE + k, JSON.stringify(v));
  const swap = get(); if (!swap) return;
  let going = false;
  const back = async (why) => {
    const w = get(); if (!w || going) return; going = true;
    try {
      put('wechsel', { ...w, zurueck: why }); // Wird die App jetzt geschlossen, geht es beim nächsten Öffnen hier weiter
      const box = await caches.open('zap-sicherung'), data = await (await box.match('stand'))?.json();
      if (data) { for (const k of Object.keys(localStorage)) if (k.startsWith(PRE) && k !== KEY) localStorage.removeItem(k); for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v); }
      await box.put('wahl', new Response(w.back));
      put('gesperrt', { to: w.to, why }); put('weiter', true); localStorage.removeItem(KEY);
    } catch (e) { console.error(e); localStorage.removeItem(KEY); }
    (window.top === window ? window : window.parent).location.reload();
  };
  window.wache = { back };
  if (swap.zurueck) return back(swap.zurueck);
  if (window.top === window) { put('wechsel', { ...swap, n: (swap.n || 0) + 1 }); if (swap.n >= 2) return back('Die neue Fassung ist mehrmals nicht gestartet'); }
  addEventListener('error', (e) => { if (e.error || e.message || e.target?.tagName === 'SCRIPT') back(e.message || 'Eine Datei fehlt'); }, true);
  addEventListener('unhandledrejection', (e) => back(String(e.reason?.message || e.reason)));
  let secs = 0; const timer = setInterval(() => { if (!get()) clearInterval(timer); else if (!document.hidden && ++secs >= 12) back('Die neue Fassung hat nicht geantwortet'); }, 1000);
})();
