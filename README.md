# ZapBank

Inoffizielle Begleit-App für die Monopoly Zapped Edition, deren iOS-App auf neueren Geräten nicht mehr läuft. ZapBank führt die Konten, liest die Bankkarten aus dem Spiel auf dem Touchscreen und bringt eigene Minispiele mit. Reines HTML, CSS und JavaScript ohne Build-Schritt.

Fanprojekt mit eigenem Code, eigener Grafik und eigenen Minispielen. Nicht mit Hasbro verbunden, von Hasbro weder geprüft noch unterstützt. MONOPOLY ist eine Marke von Hasbro.

- `card.js`: Kartenerkennung (zwei leitfähige Punkte, von allen vier Seiten)
- `bank.js`: Spielstand, Buchungen, Rückgängig
- `games.js`: Minispiele Nachtwache und Glühwürmchen
- `app.js`: Oberfläche
- `sw.js`: Offline-Betrieb. Bei jeder Änderung `CACHE` hochzählen.

Lokal starten: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen.
## Veröffentlichen mit GitHub Pages

Im Repository unter Settings > Pages als Quelle „Deploy from a branch“, Branch `main`, Ordner `/ (root)` wählen. Alle Pfade sind relativ, die App läuft daher unter jedem Unterpfad.

## Installieren

- iPad und iPhone: Adresse in Safari öffnen, Teilen, „Zum Home-Bildschirm“.
- Android: Adresse in Chrome öffnen, Menü, „App installieren“.

Die Schrift Rubik steht unter der SIL Open Font License (`fonts/LICENSE.txt`).
